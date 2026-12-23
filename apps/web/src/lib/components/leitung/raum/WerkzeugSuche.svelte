<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { werkzeugSuche, type SuchTreffer } from '#lib/demo/werkzeuge.svelte.ts';
	import { sichtOben, sichtUnten } from '#lib/sichtbereich.ts';

	/*
	 * „Was möchtest du tun?“ (H9): Suche über Werkzeuge, Aktionen und die
	 * Ideenkiste. Combobox mit Listbox wie `Auswahlfeld`: Der Fokus bleibt im
	 * Feld, Pfeile wandern, Enter öffnet, Escape schließt. Der erste Treffer
	 * ist gleich gewählt, damit Tippen und Enter genügt.
	 */
	let {
		ondialog
	}: {
		/** Dialoge des Leitungsraums; fehlt es, führt der Treffer über die Adresse dorthin. */
		ondialog?: (d: 'info' | 'kiste') => void;
	} = $props();

	const uid = $props.id();
	let feld = $state<HTMLInputElement>();
	let liste = $state<HTMLElement>();
	let wert = $state('');
	let offen = $state(false);
	let aktiv = $state(0);
	let lage = $state({ links: 0, breite: 0, oben: 0, unten: 0, hoehe: 400, hinauf: false });

	const bloecke = $derived(werkzeugSuche(wert));
	const treffer = $derived(bloecke.flatMap((b) => b.treffer));
	const zeigen = $derived(offen && wert.trim() !== '');
	const nummer = (t: SuchTreffer) => treffer.indexOf(t);
	const optionId = (i: number) => `${uid}-o${i}`;

	/** Gesuchtes im Titel hervorheben (nur Anzeige). */
	function teile(titel: string): [string, string, string] {
		const s = wert.trim().toLocaleLowerCase('de');
		const i = titel.toLocaleLowerCase('de').indexOf(s);
		if (!s || i < 0) return [titel, '', ''];
		return [titel.slice(0, i), titel.slice(i, i + s.length), titel.slice(i + s.length)];
	}

	function messen() {
		if (!feld) return;
		const r = feld.getBoundingClientRect();
		const platzUnten = sichtUnten() - r.bottom - 14;
		const platzOben = r.top - sichtOben() - 14;
		const hinauf = platzUnten < 200 && platzOben > platzUnten;
		const breite = Math.min(innerWidth - 16, Math.max(r.width, 420));
		lage = {
			links: Math.max(8, Math.min(r.left, innerWidth - breite - 8)),
			breite,
			oben: r.bottom + 6,
			unten: innerHeight - r.top + 6,
			hoehe: Math.max(140, Math.min(460, hinauf ? platzOben : platzUnten)),
			hinauf
		};
	}

	function schliessen() {
		offen = false;
		aktiv = 0;
	}
	function oeffnen(t: SuchTreffer) {
		wert = '';
		schliessen();
		if (t.dialog && ondialog) ondialog(t.dialog);
		else void goto(resolve(t.pfad as '/'));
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
	function taste(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!offen) offen = true;
			else void bewegen(e.key === 'ArrowDown' ? 1 : -1);
		} else if (e.key === 'Enter' && zeigen && treffer[aktiv]) {
			e.preventDefault();
			oeffnen(treffer[aktiv]);
		} else if (e.key === 'Escape' && zeigen) {
			e.preventDefault();
			schliessen();
		} else if (e.key === 'Tab') schliessen();
	}

	$effect(() => {
		const el = liste;
		if (!el || typeof el.showPopover !== 'function') return;
		const an = el.matches(':popover-open');
		if (zeigen && !an) el.showPopover();
		if (!zeigen && an) el.hidePopover();
	});
	$effect(() => {
		if (!zeigen) return;
		messen();
		addEventListener('scroll', messen, true);
		addEventListener('resize', messen);
		const vv = globalThis.visualViewport;
		vv?.addEventListener('resize', messen);
		return () => {
			removeEventListener('scroll', messen, true);
			removeEventListener('resize', messen);
			vv?.removeEventListener('resize', messen);
		};
	});
</script>

<div class="suche" role="search">
	<span class="lupe" aria-hidden="true"><Icon name="search" groesse={20} /></span>
	<input
		bind:this={feld}
		type="search"
		role="combobox"
		autocomplete="off"
		enterkeyhint="go"
		aria-label="Was möchtest du tun?"
		placeholder="Was möchtest du tun?"
		aria-autocomplete="list"
		aria-expanded={zeigen}
		aria-controls="{uid}-liste"
		aria-activedescendant={zeigen && treffer.length ? optionId(aktiv) : undefined}
		maxlength="60"
		bind:value={wert}
		oninput={() => {
			offen = true;
			aktiv = 0;
		}}
		onclick={() => (offen = true)}
		onkeydown={taste}
		onblur={schliessen}
	/>
	{#if wert}
		<button
			type="button"
			class="leeren"
			aria-label="Suche löschen"
			onpointerdown={(e) => e.preventDefault()}
			onclick={() => {
				wert = '';
				feld?.focus();
			}}><Icon name="x" groesse={18} /></button
		>
	{/if}
	<div
		bind:this={liste}
		id="{uid}-liste"
		class={['liste', { sichtbar: zeigen }]}
		popover="manual"
		role="listbox"
		aria-label="Treffer"
		style:left="{lage.links}px"
		style:width="{lage.breite}px"
		style:top={lage.hinauf ? 'auto' : `${lage.oben}px`}
		style:bottom={lage.hinauf ? `${lage.unten}px` : 'auto'}
		style:max-height="{lage.hoehe}px"
	>
		{#if zeigen}
			{#each bloecke as b, n (b.titel)}
				<div role="group" aria-labelledby="{uid}-g{n}">
					<div class="block" id="{uid}-g{n}" role="presentation">{b.titel}</div>
					{#each b.treffer as t (t.id)}
						{@const [vor, mitte, nach] = teile(t.titel)}
						{@const i = nummer(t)}
						<div
							id={optionId(i)}
							data-nr={i}
							class={['option', { aktiv: i === aktiv }]}
							role="option"
							tabindex="-1"
							aria-selected={i === aktiv}
							onpointerdown={(e) => e.preventDefault()}
							onpointermove={() => (aktiv = i)}
							onclick={() => oeffnen(t)}
							onkeydown={() => {}}
						>
							<Icon name={t.icon} groesse={20} />
							<span class="text"
								><strong
									>{vor}{#if mitte}<mark>{mitte}</mark>{/if}{nach}</strong
								><span>{t.unter}</span></span
							>
						</div>
					{/each}
				</div>
			{/each}
		{/if}
		{#if zeigen && treffer.length === 0}
			<p class="nichts" role="presentation">
				<strong>Nichts gefunden.</strong> Versuch ein kürzeres oder anderes Wort.
			</p>
		{/if}
	</div>
	<span class="unsichtbar" role="status"
		>{zeigen ? (treffer.length ? `${treffer.length} Treffer` : 'Nichts gefunden') : ''}</span
	>
</div>

<style>
	.suche {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
	}
	.lupe {
		position: absolute;
		left: 16px;
		display: grid;
		color: var(--text-leise);
		pointer-events: none;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		height: 46px;
		padding: 0 16px 0 46px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 23px;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 16px;
	}
	input:not(:placeholder-shown) {
		padding-right: 46px;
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
	.leeren {
		position: absolute;
		right: 1px;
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
	.liste {
		position: fixed;
		inset: auto;
		box-sizing: border-box;
		margin: 0;
		padding: 6px;
		overflow-y: auto;
		overscroll-behavior: contain;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-schwebend);
	}
	.liste:not(.sichtbar) {
		display: none;
	}
	.block {
		padding: var(--abstand-2) var(--abstand-3) 2px;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-klein);
		cursor: pointer;
	}
	.option :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.option.aktiv {
		background: var(--akzent-hell);
	}
	.text {
		display: flex;
		flex-direction: column;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.3;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.text strong {
		font-size: var(--text-lesen);
		font-weight: 500;
		color: var(--text);
	}
	mark {
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--farbe-petrol-500);
		text-decoration-thickness: 2px;
		text-underline-offset: 3px;
	}
	.nichts {
		margin: 0;
		padding: var(--abstand-3);
		font-size: var(--text-mittel);
		color: var(--text-leise);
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
