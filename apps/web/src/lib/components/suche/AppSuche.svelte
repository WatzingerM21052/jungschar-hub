<script lang="ts">
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { ueberlagerung } from '#lib/shell/ueberlagerung.svelte.ts';
	import {
		appSuche,
		oftGebraucht,
		sucheVollstaendig,
		suchtKinderAmServer
	} from '#lib/suche/alles.ts';
	import { trefferOeffnen } from '#lib/suche/oeffnen.svelte.ts';
	import type { SuchTreffer } from '#lib/suche/treffer.ts';
	import { kinderHolen, type Bestand } from '#lib/testraum/kinder.ts';
	import SuchListe from './SuchListe.svelte';

	/*
	 * Suche im Kopf jeder Seite (Entscheidung 0030). Ab 960 px ein Feld, die
	 * Treffer klappen darunter auf; am Handy eine Lupe, die Suche füllt den
	 * Bildschirm. Combobox mit Listbox: Der Fokus bleibt im Feld, Pfeile
	 * wandern, Enter öffnet, Escape schließt. Wie Glocke und Profilmenü rendert
	 * und rechnet nur die Instanz der passenden Breite (`fuer`).
	 */
	let { fuer }: { fuer: 'pc' | 'handy' } = $props();

	const uid = $props.id();
	const listeId = `${uid}-liste`;
	const taste = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform ?? '') ? '⌘ K' : 'Strg K';

	let offen = $state(false);
	let wert = $state('');
	let aktiv = $state(0);
	let feld = $state<HTMLInputElement>();
	let liste = $state<HTMLElement>();
	let bereich = $state<HTMLElement>();
	let blatt = $state<HTMLDialogElement>();

	// Gleiche Grenze wie Seitenleiste und untere Leiste (AppRahmen).
	let pc = $state(true);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 960px)');
		pc = breit.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => {
				schliessen();
				pc = e.matches;
			};
			breit.addEventListener('change', folgen);
			return () => breit.removeEventListener('change', folgen);
		});
	}
	const zustaendig = $derived((fuer === 'pc') === pc);

	/*
	 * Kinder im echten Konto: Die Leitung holt sie beim Öffnen, beim Schließen
	 * sind sie wieder weg. Namen kommen nie in den Speicher des Geräts.
	 */
	let bestand = $state.raw<Bestand | null>(null);
	let laedt = $state(false);
	let kinderFehlen = $state(false);
	let abruf = 0;
	async function kinderLaden() {
		const nr = ++abruf;
		laedt = true;
		kinderFehlen = false;
		const r = await kinderHolen();
		if (nr !== abruf) return;
		laedt = false;
		if (r.art === 'ok') bestand = r.daten;
		else kinderFehlen = true;
	}

	const gesucht = $derived(wert.trim() !== '');
	const bloecke = $derived(!offen ? [] : gesucht ? appSuche(wert, bestand) : oftGebraucht());
	const treffer = $derived(bloecke.flatMap((b) => b.treffer));
	const nichts = $derived(offen && gesucht && treffer.length === 0);
	const lueckenhaft = $derived(offen && (kinderFehlen || !sucheVollstaendig()));

	function oeffnen() {
		if (offen) return;
		offen = true;
		ueberlagerung.offen = 'suche';
		if (suchtKinderAmServer()) void kinderLaden();
		// Beides noch im Klick: Sonst öffnet iOS die Tastatur nicht.
		if (fuer === 'handy') blatt?.showModal();
		feld?.focus();
	}
	function schliessen() {
		if (!offen) return;
		offen = false;
		wert = '';
		aktiv = 0;
		abruf += 1;
		bestand = null;
		laedt = false;
		if (blatt?.open) blatt.close();
		if (ueberlagerung.offen === 'suche') ueberlagerung.offen = null;
	}
	function waehlen(t: SuchTreffer) {
		schliessen();
		feld?.blur();
		void trefferOeffnen(t.pfad);
	}

	async function bewegen(schritt: number) {
		if (treffer.length === 0) return;
		aktiv = (aktiv + schritt + treffer.length) % treffer.length;
		await tick();
		const el = liste?.querySelector<HTMLElement>(`[data-nr="${aktiv}"]`);
		if (!el || !liste) return;
		// Nur die Liste scrollen, nie die Seite.
		if (el.offsetTop < liste.scrollTop) liste.scrollTop = Math.max(0, el.offsetTop - 36);
		else if (el.offsetTop + el.offsetHeight > liste.scrollTop + liste.clientHeight)
			liste.scrollTop = el.offsetTop + el.offsetHeight - liste.clientHeight + 6;
	}
	function tippen(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (offen) void bewegen(e.key === 'ArrowDown' ? 1 : -1);
			else oeffnen();
		} else if (e.key === 'Enter' && offen && treffer[aktiv]) {
			e.preventDefault();
			waehlen(treffer[aktiv]);
		} else if (e.key === 'Tab' && fuer === 'pc') schliessen();
	}

	// Strg + K von überall, außer ein anderer Dialog wartet gerade auf eine Antwort.
	$effect(() => {
		if (!zustaendig) return;
		const kuerzel = (e: KeyboardEvent) => {
			if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey)
				return;
			if (!offen && document.querySelector('dialog:modal')) return;
			e.preventDefault();
			oeffnen();
			feld?.focus();
			feld?.select();
		};
		addEventListener('keydown', kuerzel);
		return () => removeEventListener('keydown', kuerzel);
	});

	// Am PC: Klick daneben schließt, Esc am Dokument (wie bei der Glocke).
	$effect(() => {
		if (!offen || fuer !== 'pc') return;
		const daneben = (e: PointerEvent) => {
			if (!bereich?.contains(e.target as Node)) schliessen();
		};
		const esc = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			e.preventDefault();
			schliessen();
		};
		document.addEventListener('pointerdown', daneben);
		document.addEventListener('keydown', esc);
		return () => {
			document.removeEventListener('pointerdown', daneben);
			document.removeEventListener('keydown', esc);
		};
	});

	// Öffnet sich Glocke oder Profilmenü, geht die Suche zu.
	$effect(() => {
		if (ueberlagerung.offen !== 'suche' && untrack(() => offen)) untrack(schliessen);
	});

	// Routenwechsel schließt, z. B. die Zurück-Geste.
	let letzterPfad = page.url.pathname;
	$effect(() => {
		const pfad = page.url.pathname;
		untrack(() => {
			if (pfad === letzterPfad) return;
			letzterPfad = pfad;
			schliessen();
		});
	});
</script>

{#snippet eingabe()}
	<span class="lupe" aria-hidden="true"><Icon name="search" groesse={20} /></span>
	<input
		bind:this={feld}
		type="search"
		role="combobox"
		autocomplete="off"
		autocapitalize="off"
		spellcheck="false"
		enterkeyhint="go"
		aria-label="Suchen"
		placeholder={fuer === 'pc' ? 'Suchen' : 'Was suchst du?'}
		aria-autocomplete="list"
		aria-expanded={offen}
		aria-controls={listeId}
		aria-activedescendant={offen && treffer.length ? `${uid}-o${aktiv}` : undefined}
		maxlength="60"
		bind:value={wert}
		oninput={() => {
			aktiv = 0;
			oeffnen();
		}}
		onclick={oeffnen}
		onkeydown={tippen}
	/>
	{#if wert}
		<button
			type="button"
			class="leeren"
			aria-label="Eingabe löschen"
			onclick={() => {
				wert = '';
				aktiv = 0;
				feld?.focus();
			}}><Icon name="x" groesse={18} /></button
		>
	{/if}
{/snippet}

{#snippet ergebnis()}
	<div bind:this={liste} id={listeId} class="liste" role="listbox" aria-label="Treffer">
		<SuchListe {bloecke} wort={wert} bind:aktiv {uid} onwahl={waehlen} />
	</div>
	{#if nichts && laedt}
		<p class="hinweis">Sucht noch …</p>
	{:else if nichts}
		<p class="hinweis"><strong>Nichts gefunden.</strong> Versuch ein kürzeres oder anderes Wort.</p>
	{/if}
	{#if lueckenhaft && gesucht}
		<p class="hinweis">
			Ein Teil ist gerade nicht erreichbar, darum fehlen vielleicht Treffer. Versuch es später noch
			einmal.
		</p>
	{/if}
	<span class="unsichtbar" role="status"
		>{!gesucht || (nichts && laedt)
			? ''
			: treffer.length
				? `${treffer.length} Treffer`
				: 'Nichts gefunden'}</span
	>
{/snippet}

{#if fuer === 'pc'}
	<div class="suche" role="search" bind:this={bereich}>
		<div class="zeile">
			{@render eingabe()}
			{#if !offen}<kbd aria-hidden="true">{taste}</kbd>{/if}
		</div>
		{#if offen}<div class="panel">{@render ergebnis()}</div>{/if}
	</div>
{:else}
	<button
		type="button"
		class="knopf"
		aria-label="Suche öffnen"
		title="Suche"
		aria-haspopup="dialog"
		onclick={oeffnen}
	>
		<Icon name="search" groesse={24} />
	</button>
	{#if zustaendig}
		<dialog
			bind:this={blatt}
			class="suchblatt"
			aria-label="Suche"
			onclose={() => {
				// Esc bzw. Zurück-Geste schließen am Zustand vorbei.
				if (!blatt?.open) schliessen();
			}}
		>
			<div class="zeile" role="search">
				<button type="button" class="knopf" aria-label="Suche schließen" onclick={schliessen}>
					<Icon name="arrow-left" groesse={24} />
				</button>
				<div class="feld">{@render eingabe()}</div>
			</div>
			{#if offen}<div class="rollt">{@render ergebnis()}</div>{/if}
		</dialog>
	{/if}
{/if}

<style>
	.suche {
		position: relative;
		flex: 0 1 420px;
		min-width: 200px;
	}
	.zeile {
		position: relative;
		display: flex;
		align-items: center;
	}
	.lupe {
		position: absolute;
		left: 14px;
		display: grid;
		color: var(--text-leise);
		pointer-events: none;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		height: 40px;
		padding: 0 44px 0 44px;
		border: 1px solid var(--farbe-linie);
		border-radius: 20px;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 16px;
	}
	input::placeholder {
		color: var(--text-leise);
		opacity: 1;
	}
	input:hover {
		border-color: var(--akzent);
	}
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
		border-color: var(--akzent);
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	kbd {
		position: absolute;
		right: 12px;
		padding: 2px 7px;
		border: 1px solid var(--farbe-linie);
		border-radius: 6px;
		font: inherit;
		font-size: 12px;
		line-height: 1.4;
		color: var(--text-leise);
		pointer-events: none;
	}
	.leeren {
		position: absolute;
		right: 0;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.leeren:hover {
		color: var(--akzent);
	}
	.leeren:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -4px;
	}
	.panel {
		position: absolute;
		top: calc(100% + 8px);
		left: 50%;
		translate: -50% 0;
		box-sizing: border-box;
		width: max(100%, 460px);
		padding: 6px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.liste {
		/* Bezug für `offsetTop` beim Mitscrollen. */
		position: relative;
	}
	.panel .liste {
		max-height: min(560px, calc(100dvh - 100px));
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.hinweis {
		margin: 0;
		padding: var(--abstand-3);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.knopf {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--leiste-text);
		cursor: pointer;
	}
	.knopf:hover,
	.knopf:focus-visible {
		background: color-mix(in srgb, currentColor 15%, transparent);
	}
	.knopf:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	/* Handy: ganzer Bildschirm, nur die Treffer scrollen. */
	.suchblatt {
		inset: 0;
		box-sizing: border-box;
		width: 100%;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: env(safe-area-inset-top, 0px) 0 0;
		border: 0;
		background: var(--flaeche);
		color: var(--text);
	}
	.suchblatt[open] {
		display: flex;
		flex-direction: column;
	}
	.suchblatt .zeile {
		flex: none;
		gap: var(--abstand-1);
		padding: 6px 16px 6px 8px;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.suchblatt .knopf {
		color: var(--text);
	}
	.feld {
		position: relative;
		flex: 1;
		display: flex;
		align-items: center;
		min-width: 0;
	}
	.suchblatt input {
		height: 44px;
		border-radius: 22px;
	}
	.rollt {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 6px 8px calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
