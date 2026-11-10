<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import Icon from './Icon.svelte';
	import {
		alleGelesen,
		erledigteAufgabenVergessen,
		gelesenListe,
		meineMeldungen,
		meldungGelesen
	} from '#lib/demo/meldungenAktionen.svelte.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import {
		artIcon,
		artText,
		artenFuer,
		filtern,
		hatUngelesene,
		istUngelesen,
		relativeZeit,
		type MeldungsArt
	} from '#lib/meldungen.ts';
	import { ueberlagerung } from '#lib/shell/ueberlagerung.svelte.ts';

	/*
	 * Glocke (Rework P5, Spez. §2–§3): links neben dem Profilbild. Ab 960 px ein
	 * nicht-modales Panel (`role="dialog"`, Filter und Links, darum kein
	 * `menu`), darunter ein Bottom Sheet als modaler `<dialog>`. Mechanik wie
	 * im Profilmenü (P4) samt Review-Lehren: Zustand beim `pointerdown`
	 * merken, Esc am Dokument, Routenwechsel und Klick auf einen Eintrag
	 * schließen, pro Breite rendert nur die zuständige Instanz (`fuer`).
	 * Die Sheet-Hülle ist aus `ProfilMenue.svelte` übernommen, nicht
	 * ausgelagert (siehe Bericht P5, Task 4).
	 */
	let { fuer }: { fuer?: 'pc' | 'handy' } = $props();

	const uid = $props.id();
	const panelId = `glocke-${uid}`;
	const titelId = `${panelId}-titel`;

	let offen = $state(false);
	let knopf = $state<HTMLButtonElement>();
	let bereich = $state<HTMLDivElement>();
	let titel = $state<HTMLHeadingElement>();
	let sheet = $state<HTMLDialogElement>();
	/** War das Panel offen, als der Zeiger auf die Glocke drückte? (P4, Review W1) */
	let warOffenBeimDruck: boolean | null = null;

	// Filter gelten nur, solange das Panel offen ist (Spez. §3.2).
	let nurUngelesen = $state(false);
	let artWahl = $state<MeldungsArt | ''>('');

	// „Jetzt“ für relative Zeiten und die 30-Tage-Grenze, neu bei jedem Öffnen.
	let jetzt = $state(demoJetzt());

	// Gleiche Grenze wie Seitenleiste und untere Leiste (AppRahmen).
	let pc = $state(true);
	const zustaendig = $derived(fuer === undefined || (fuer === 'pc') === pc);
	// Nur die zuständige Instanz rechnet (zwei Kopfleisten, Review Klein 3).
	const liste = $derived(zustaendig ? meineMeldungen(jetzt) : []);
	const gelesen = $derived(gelesenListe());
	const ungelesen = $derived(hatUngelesene(liste, gelesen));
	const arten = $derived(artenFuer(liste));
	const art = $derived(arten.length > 1 && artWahl && arten.includes(artWahl) ? artWahl : null);
	const sichtbar = $derived(filtern(liste, gelesen, nurUngelesen, art));
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 960px)');
		pc = breit.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => {
				schliessen(false);
				pc = e.matches;
			};
			breit.addEventListener('change', folgen);
			return () => breit.removeEventListener('change', folgen);
		});
	}

	async function oeffnen() {
		jetzt = demoJetzt();
		nurUngelesen = false;
		artWahl = '';
		offen = true;
		ueberlagerung.offen = 'glocke';
		await tick();
		if (!pc && sheet && !sheet.open) sheet.showModal();
		titel?.focus();
	}

	/** Klick bzw. Enter auf die Glocke. Tastatur-Klicks (`detail` 0) kennen keinen Druck. */
	function umschalten(e: MouseEvent) {
		const war = e.detail > 0 && warOffenBeimDruck !== null ? warOffenBeimDruck : offen;
		warOffenBeimDruck = null;
		if (!war) return oeffnen();
		schliessen();
	}

	function schliessen(fokusZurueck = true) {
		if (!offen) return;
		offen = false;
		if (ueberlagerung.offen === 'glocke') ueberlagerung.offen = null;
		if (sheet?.open) sheet.close();
		if (fokusZurueck) knopf?.focus();
	}

	/*
	 * Erledigte Aufgaben vergessen (Nachkontrolle P5): Verschwindet eine
	 * Aufgabe, fällt ihr Gelesen-Stand weg, damit sie beim Wiederkommen
	 * ungelesen ist. Nur die zuständige Instanz, deren `liste` vollständig ist:
	 * `meineMeldungen` nutzt keinen Kinder-Filter, und Aufgaben gelten ab
	 * Tagesbeginn, fallen also nie unter die 30-Tage-Grenze.
	 */
	$effect(() => {
		if (!zustaendig) return;
		const ids = liste.map((m) => m.id);
		untrack(() => erledigteAufgabenVergessen(ids));
	});

	// Öffnet sich das Profilmenü, geht die Glocke zu (Spez. §2).
	$effect(() => {
		if (ueberlagerung.offen !== 'glocke' && untrack(() => offen)) schliessen(false);
	});

	// Routenwechsel schließt. Ein Eintrag zur aktuellen Seite schließt selbst (P4, W3).
	let letzterPfad = page.url.pathname;
	$effect(() => {
		const pfad = page.url.pathname;
		untrack(() => {
			if (pfad === letzterPfad) return;
			letzterPfad = pfad;
			schliessen(false);
		});
	});

	// Am PC: Klick daneben schließt, Esc am Dokument (P4, Review K1).
	$effect(() => {
		if (!offen || !pc) return;
		const daneben = (e: PointerEvent) => {
			if (bereich && !bereich.contains(e.target as Node)) schliessen(false);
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

	/**
	 * Tab bzw. Umschalt+Tab aus Glocke und Panel: Der Fokus geht weiter, das
	 * Panel schließt. Hängt am ganzen Bereich, damit auch Umschalt+Tab vom
	 * Knopf zählt. Nur am PC: Am Handy wandert der Fokus ins Sheet.
	 */
	function fokusRaus(e: FocusEvent) {
		if (!pc) return;
		const nach = e.relatedTarget as Node | null;
		if (nach && bereich && !bereich.contains(nach)) schliessen(false);
	}

	function waehlen(id: string) {
		meldungGelesen(id);
		schliessen(false);
	}

	// Wischen nach unten am Griff schließt das Sheet ab 80 px (wie im Profilmenü).
	let zugStart: number | null = null;
	let zug = $state(0);
	function ziehenStart(e: PointerEvent) {
		zugStart = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function ziehen(e: PointerEvent) {
		if (zugStart !== null) zug = Math.max(0, e.clientY - zugStart);
	}
	function ziehenEnde() {
		if (zugStart === null) return;
		const weit = zug >= 80;
		zugStart = null;
		zug = 0;
		if (weit) schliessen();
	}
</script>

{#snippet inhalt()}
	<div class="kopf">
		<h2 id={titelId} bind:this={titel} tabindex="-1">Benachrichtigungen</h2>
		<button
			type="button"
			class="alle-gelesen"
			disabled={!ungelesen}
			onclick={() => {
				alleGelesen();
				// Der Knopf ist danach deaktiviert, der Fokus bliebe sonst auf body.
				titel?.focus();
			}}>Alle als gelesen markieren</button
		>
	</div>
	<div class="filter">
		<div class="chips" role="group" aria-label="Anzeigen">
			<button
				type="button"
				class="chip"
				aria-pressed={!nurUngelesen}
				onclick={() => (nurUngelesen = false)}>Alle</button
			>
			<button
				type="button"
				class="chip"
				aria-pressed={nurUngelesen}
				onclick={() => (nurUngelesen = true)}>Ungelesen</button
			>
		</div>
		{#if arten.length > 1}
			<label class="art">
				<span class="vorlesen">Art</span>
				<select bind:value={artWahl}>
					<option value="">Alle Arten</option>
					{#each arten as a (a)}
						<option value={a}>{artText[a]}</option>
					{/each}
				</select>
			</label>
		{/if}
	</div>
	{#if sichtbar.length === 0}
		<p class="leer">
			{nurUngelesen && liste.length > 0 ? 'Alles gelesen.' : 'Gerade nichts Neues.'}
		</p>
	{:else}
		<ul class="liste">
			{#each sichtbar as m (m.id)}
				{@const neu = istUngelesen(m, gelesen)}
				<li>
					<a href={resolve(m.pfad as '/')} class:neu onclick={() => waehlen(m.id)}>
						<span class="ungelesen-punkt" aria-hidden="true"></span>
						<span class="art-icon" aria-hidden="true"
							><Icon name={artIcon[m.art]} groesse={20} /></span
						>
						<span class="text">
							{#if neu}<span class="vorlesen">ungelesen: </span>{/if}{m.text}
							<span class="zeit">{relativeZeit(m.zeit, jetzt)}</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<div class="glocke" bind:this={bereich} onfocusout={fokusRaus}>
	<button
		bind:this={knopf}
		type="button"
		class="glocke-knopf"
		aria-label={ungelesen ? 'Benachrichtigungen, ungelesene vorhanden' : 'Benachrichtigungen'}
		title="Benachrichtigungen"
		aria-haspopup="dialog"
		aria-expanded={offen}
		aria-controls={offen ? panelId : undefined}
		onpointerdown={() => (warOffenBeimDruck = offen)}
		onclick={umschalten}
	>
		<Icon name="bell" groesse={22} />
		{#if ungelesen}<span class="glocke-punkt" aria-hidden="true"></span>{/if}
	</button>

	{#if pc && offen}
		<div class="panel-pc" id={panelId} role="dialog" aria-labelledby={titelId}>
			{@render inhalt()}
		</div>
	{/if}
</div>

{#if !pc && zustaendig}
	<dialog
		bind:this={sheet}
		id={panelId}
		class="glocke-sheet"
		aria-labelledby={titelId}
		oncancel={() => schliessen()}
		onclose={() => {
			// Esc bzw. Zurück-Geste schließen am Zustand vorbei (wie im Profilmenü).
			if (!sheet?.open && offen) schliessen();
		}}
		onclick={(e) => {
			// Tippen auf den abgedunkelten Hintergrund schließt.
			if (e.target === sheet) schliessen();
		}}
	>
		{#if offen}
			<div class="panel" style:translate={zug ? `0 ${zug}px` : undefined}>
				<!-- Nur eine Geste zusätzlich: Esc, Zurück und der Hintergrund schließen ebenso. -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="zieh"
					onpointerdown={ziehenStart}
					onpointermove={ziehen}
					onpointerup={ziehenEnde}
					onpointercancel={ziehenEnde}
				>
					<span class="griff" aria-hidden="true"></span>
				</div>
				{@render inhalt()}
			</div>
		{/if}
	</dialog>
{/if}

<style>
	.glocke {
		position: relative;
		margin-left: auto;
		flex-shrink: 0;
	}
	/* Icon-Knopf 44 × 44 px wie die übrigen in der Kopfleiste. */
	.glocke-knopf {
		position: relative;
		width: 44px;
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--navigation-text);
		cursor: pointer;
	}
	.glocke-knopf:hover,
	.glocke-knopf:focus-visible,
	.glocke-knopf[aria-expanded='true'] {
		background: color-mix(in srgb, var(--navigation-text) 15%, transparent);
	}
	.glocke-knopf:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	/* Dezenter Punkt rechts oben, Ring in der Kopfleistenfarbe, ohne Animation (Spez. §2). */
	.glocke-punkt {
		position: absolute;
		top: 9px;
		right: 10px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--akzent);
		box-shadow: 0 0 0 2px var(--navigation);
	}

	/* Panel am PC, rechtsbündig unter der Glocke. */
	.panel-pc {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 30;
		box-sizing: border-box;
		width: 380px;
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 80px);
		display: flex;
		flex-direction: column;
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	/* Am PC scrollt nur die Liste, Kopf und Filter bleiben stehen. */
	.panel-pc .liste {
		overflow-y: auto;
		overscroll-behavior: contain;
		min-height: 0;
	}

	.kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		flex-wrap: wrap;
	}
	h2 {
		margin: 0;
		font-size: 18px;
		line-height: 1.3;
		outline: none;
	}
	h2:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
		border-radius: 2px;
	}
	.alle-gelesen {
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		/* --akzent-text ist Weiß (Text auf Akzentfläche), hier steht er auf hellem Grund. */
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	.alle-gelesen:hover:not(:disabled),
	.alle-gelesen:focus-visible {
		background: var(--akzent-hell);
	}
	.alle-gelesen:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -2px;
	}
	.alle-gelesen:disabled {
		color: var(--text-leise);
		cursor: default;
	}

	.filter {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		padding: var(--abstand-2) 0;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.chips {
		display: flex;
		gap: var(--abstand-2);
	}
	/* Umschalter wie die FilterChips: Pille, mindestens 44 px. */
	.chip {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
	}
	.chip[aria-pressed='true'] {
		background: var(--akzent-hell);
		border-color: var(--akzent);
		color: var(--navigation);
		font-weight: 700;
	}
	.chip:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.art {
		margin-left: auto;
	}
	select {
		min-height: 44px;
		max-width: 100%;
		padding: 0 var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 14px;
	}
	select:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}

	.leer {
		margin: 0;
		padding: var(--abstand-4) var(--abstand-2);
		color: var(--text-leise);
		text-align: center;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1) 0 0;
	}
	.liste a {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		min-height: 44px;
		box-sizing: border-box;
		padding: var(--abstand-2);
		border-radius: var(--radius-knopf);
		color: var(--text);
		text-decoration: none;
		font-weight: 400;
	}
	.liste a:hover,
	.liste a:focus-visible {
		background: var(--akzent-hell);
	}
	.liste a:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: -2px;
	}
	.liste a.neu {
		font-weight: 700;
	}
	.ungelesen-punkt {
		flex-shrink: 0;
		width: 8px;
		height: 8px;
		margin-top: 8px;
		border-radius: 50%;
	}
	.neu .ungelesen-punkt {
		background: var(--akzent);
	}
	.art-icon {
		flex-shrink: 0;
		display: flex;
		color: var(--text-leise);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
	.zeit {
		font-size: var(--text-klein);
		font-weight: 400;
		color: var(--text-leise);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}

	/* Bottom Sheet am Handy: unten, höchstens 85 dvh, Inhalt scrollt intern (wie im Profilmenü). */
	.glocke-sheet {
		margin: auto auto 0;
		width: min(100%, 560px);
		max-width: 100%;
		max-height: 85dvh;
		padding: 0;
		border: 0;
		background: transparent;
		overflow: visible;
	}
	.glocke-sheet::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.panel {
		box-sizing: border-box;
		max-height: 85dvh;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 var(--abstand-4) calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.zieh {
		touch-action: none;
		cursor: grab;
		padding-bottom: var(--abstand-1);
	}
	.griff {
		display: block;
		width: 40px;
		height: 4px;
		margin: var(--abstand-2) auto var(--abstand-1);
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
	}
	/* Nur das Panel fährt kurz hoch, keine Klickziele; ohne Bewegung bei reduced motion. */
	@media (prefers-reduced-motion: no-preference) {
		.glocke-sheet[open] .panel {
			animation: hoch 0.2s ease-out;
		}
	}
	@keyframes hoch {
		from {
			translate: 0 100%;
		}
	}
</style>
