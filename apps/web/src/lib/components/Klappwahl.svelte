<script lang="ts" module>
	/** Eine Wahl: `aus` heißt gesperrt (grau, mit kurzem Grund), bleibt aber antippbar. */
	export type KlappOption = { wert: string; text: string; aus?: boolean; grund?: string };
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Klappwahl (Pass-Rework 12.12., User: „Dropdowns ans Design anpassen“): ein
	 * Knopf mit eigener Liste statt `<select>`, damit Liste und Knopf im
	 * Design der Seite stehen. Muster „Select-Only Combobox“ der ARIA Authoring
	 * Practices: Der Knopf ist `role="combobox"` mit `aria-expanded` und
	 * `aria-activedescendant`, der Fokus bleibt auf dem Knopf.
	 *
	 * Bedienung: Klick, Enter, Leertaste oder Pfeil öffnen; Pfeile wandern,
	 * Pos1/Ende springen, Enter/Leertaste übernehmen, Escape und Tab schließen.
	 * Gesperrte Einträge sind grau und nennen kurz den Grund; wer sie trotzdem
	 * wählt, bekommt `onaus` statt einer Wahl.
	 *
	 * Zwei Arten: `filter` (Pille in Filterleisten, Standard) und `feld`
	 * (volle Breite wie ein Eingabefeld, für Formulare). Weitere Attribute wie
	 * `id` (für `<label for>`), `aria-describedby` oder `aria-invalid` gehen an
	 * den Knopf; mit sichtbarem Label ist `aria-label` nicht nötig.
	 *
	 * Die Liste liegt als `popover="manual"` in der obersten Ebene, so schneidet
	 * sie kein Rahmen ab; sie wandert beim Scrollen mit und klappt nach oben,
	 * wenn unten kein Platz ist. Farben über Variablen des Elternblocks
	 * (`--klapp-*`), sonst die Rollen-Tokens.
	 */
	let {
		wert,
		optionen,
		icon,
		an = false,
		gesperrt = false,
		'aria-label': ariaLabel,
		onwahl,
		onaus,
		platzhalter = '',
		art = 'filter',
		...rest
	}: {
		wert: string;
		optionen: readonly KlappOption[];
		icon?: IconName;
		/** Hervorgehoben (z. B. ein Filter ist gesetzt). */
		an?: boolean;
		/** Ganz gesperrt: grau, ein Tipp ruft `onaus` ohne Option. */
		gesperrt?: boolean;
		'aria-label'?: string;
		/** `filter`: Pille in Filterleisten; `feld`: volle Breite wie ein Eingabefeld. */
		art?: 'filter' | 'feld';
		id?: string;
		'aria-describedby'?: string;
		'aria-invalid'?: boolean | 'true' | 'false';
		onwahl: (wert: string) => void;
		onaus?: (option: KlappOption | null, wo: HTMLElement) => void;
		/** Steht im Knopf, solange keine Option gewählt ist (z. B. „+12 Jahre“). */
		platzhalter?: string;
	} = $props();

	const uid = $props.id();
	const knopfId = $derived(rest.id ?? `${uid}-knopf`);
	// Name der Liste: eigenes aria-label, sonst der Text des sichtbaren Labels.
	let labelText = $state('');
	$effect(() => {
		if (!ariaLabel && knopf) labelText = knopf.labels?.[0]?.textContent?.trim() ?? '';
	});
	const listeId = `klapp-${uid}`;
	const optionId = (i: number) => `${listeId}-${i}`;

	let knopf = $state<HTMLButtonElement>();
	let liste = $state<HTMLDivElement>();
	let offen = $state(false);
	let aktiv = $state(-1);
	let oben = $state(false);
	let lage = $state({ links: 0, breite: 0, oben: 0, unten: 0, hoehe: 300 });

	const gewaehlt = $derived(
		optionen.find((o) => o.wert === wert) ?? (platzhalter ? undefined : optionen[0])
	);

	function lageBerechnen() {
		if (!knopf) return;
		const r = knopf.getBoundingClientRect();
		const platzUnten = innerHeight - r.bottom - 12;
		const platzOben = r.top - 12;
		const wunsch = 8 * 42 + 12;
		oben = platzUnten < Math.min(wunsch, 220) && platzOben > platzUnten;
		const breite = Math.min(Math.max(r.width, 200), innerWidth - 16);
		lage = {
			links: Math.max(8, Math.min(r.left, innerWidth - breite - 8)),
			breite,
			oben: r.bottom + 6,
			unten: innerHeight - r.top + 6,
			hoehe: Math.max(140, Math.min(wunsch, oben ? platzOben : platzUnten))
		};
	}

	async function oeffnen() {
		if (gesperrt) {
			if (knopf) onaus?.(null, knopf);
			return;
		}
		lageBerechnen();
		aktiv = Math.max(
			0,
			optionen.findIndex((o) => o.wert === wert)
		);
		offen = true;
		await tick();
		zeigen();
	}
	function schliessen() {
		offen = false;
	}
	function waehlen(i: number) {
		const o = optionen[i];
		if (!o) return;
		if (o.aus) {
			const el = liste?.querySelector<HTMLElement>(`#${optionId(i)}`) ?? knopf;
			if (el) onaus?.(o, el);
			return;
		}
		schliessen();
		knopf?.focus();
		if (o.wert !== wert) onwahl(o.wert);
	}
	function zeigen() {
		const el = aktiv >= 0 ? liste?.querySelector<HTMLElement>(`#${optionId(aktiv)}`) : null;
		if (!el || !liste) return;
		if (el.offsetTop < liste.scrollTop) liste.scrollTop = el.offsetTop - 6;
		else if (el.offsetTop + el.offsetHeight > liste.scrollTop + liste.clientHeight)
			liste.scrollTop = el.offsetTop + el.offsetHeight - liste.clientHeight + 6;
	}
	function taste(e: KeyboardEvent) {
		const n = optionen.length;
		if (!offen) {
			if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
				e.preventDefault();
				void oeffnen();
			}
			return;
		}
		const ziel: Record<string, () => number> = {
			ArrowDown: () => (aktiv + 1) % n,
			ArrowUp: () => (aktiv - 1 + n) % n,
			Home: () => 0,
			End: () => n - 1
		};
		if (ziel[e.key]) {
			e.preventDefault();
			aktiv = ziel[e.key]();
			void tick().then(zeigen);
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			waehlen(aktiv);
		} else if (e.key === 'Escape') {
			e.preventDefault();
			e.stopPropagation();
			schliessen();
		} else if (e.key === 'Tab') {
			schliessen();
		}
	}

	$effect(() => {
		const el = liste;
		if (!el || typeof el.showPopover !== 'function') return;
		const sichtbar = el.matches(':popover-open');
		if (offen && !sichtbar) el.showPopover();
		if (!offen && sichtbar) el.hidePopover();
	});
	$effect(() => () => {
		if (liste?.matches(':popover-open')) liste.hidePopover();
	});
	$effect(() => {
		if (!offen) return;
		const neu = () => lageBerechnen();
		const draussen = (e: PointerEvent) => {
			const t = e.target as Node;
			if (!knopf?.contains(t) && !liste?.contains(t)) schliessen();
		};
		addEventListener('scroll', neu, true);
		addEventListener('resize', neu);
		addEventListener('pointerdown', draussen, true);
		return () => {
			removeEventListener('scroll', neu, true);
			removeEventListener('resize', neu);
			removeEventListener('pointerdown', draussen, true);
		};
	});
</script>

<button
	bind:this={knopf}
	type="button"
	{...rest}
	id={knopfId}
	class="klapp"
	class:feld={art === 'feld'}
	class:an
	class:gesperrt
	role="combobox"
	aria-label={ariaLabel}
	aria-haspopup="listbox"
	aria-expanded={offen}
	aria-controls={listeId}
	aria-disabled={gesperrt || undefined}
	aria-activedescendant={offen && aktiv >= 0 ? optionId(aktiv) : undefined}
	onclick={() => (offen ? schliessen() : void oeffnen())}
	onkeydown={taste}
>
	{#if icon}<Icon name={icon} groesse={16} />{/if}
	<span class="wert">{gewaehlt?.text ?? platzhalter}</span>
	<span class="pfeil" class:auf={offen} aria-hidden="true"
		><Icon name="chevron-down" groesse={16} /></span
	>
</button>

<div
	bind:this={liste}
	id={listeId}
	class="liste"
	class:oben
	class:sichtbar={offen}
	popover="manual"
	role="listbox"
	aria-label={ariaLabel || (offen && labelText) || undefined}
	style:left="{lage.links}px"
	style:width="{lage.breite}px"
	style:top={oben ? 'auto' : `${lage.oben}px`}
	style:bottom={oben ? `${lage.unten}px` : 'auto'}
	style:max-height="{lage.hoehe}px"
>
	{#each optionen as o, i (o.wert)}
		<div
			id={optionId(i)}
			class="option"
			class:aktiv={i === aktiv}
			class:gewaehlt={o.wert === wert}
			class:aus={o.aus}
			role="option"
			tabindex="-1"
			aria-selected={o.wert === wert}
			aria-disabled={o.aus || undefined}
			onpointerdown={(e) => e.preventDefault()}
			onpointermove={() => (aktiv = i)}
			onclick={(e) => {
				// Steht die Klappwahl in einem <label>, würde der Klick sonst den Knopf erneut auslösen.
				e.preventDefault();
				waehlen(i);
			}}
			onkeydown={() => {}}
		>
			<span>{o.text}</span>
			{#if o.wert === wert}
				<Icon name="check" groesse={16} />
			{:else if o.aus && o.grund}
				<small>{o.grund}</small>
			{/if}
		</div>
	{/each}
</div>

<style>
	.klapp {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: var(--klapp-hoehe, 44px);
		padding: 0 12px;
		border: 0;
		/* Feiner Rahmen wie bei den Feldern daneben; der Pass schaltet ihn ab. */
		box-shadow: inset 0 0 0 1.5px var(--klapp-rahmen, var(--farbe-linie));
		border-radius: var(--radius-pille);
		background: var(--klapp-feld, var(--flaeche));
		color: var(--klapp-tinte, var(--text));
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	/* Formularfeld: volle Breite, Rahmen und Schrift wie die Eingabefelder. */
	.klapp.feld {
		box-shadow: none;
		display: flex;
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font-size: inherit;
		font-weight: 400;
		text-align: left;
		white-space: normal;
		transition: border-color 0.2s ease;
	}
	.klapp.feld .wert {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.klapp.feld:hover {
		background: var(--flaeche);
		border-color: var(--text-leise);
	}
	.klapp.feld[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.klapp.feld:focus-visible {
		outline-offset: 1px;
	}
	.klapp > :global(svg:first-child) {
		color: var(--klapp-leise, var(--text-leise));
	}
	.klapp:hover:not(.gesperrt) {
		background: var(--klapp-hover, var(--akzent-hell));
	}
	.klapp.an {
		box-shadow: none;
		background: var(--klapp-an, var(--akzent));
		color: var(--klapp-an-text, #fff);
	}
	.klapp.an > :global(svg) {
		color: inherit;
	}
	.klapp.gesperrt {
		opacity: 0.55;
		cursor: help;
	}
	.klapp:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.pfeil {
		display: grid;
		margin-left: 2px;
		color: var(--klapp-leise, var(--text-leise));
	}
	.klapp.an .pfeil {
		color: inherit;
	}
	.pfeil.auf :global(svg) {
		rotate: 180deg;
	}

	/* Liste wie ein Zettel aus derselben Papiersorte. */
	.liste {
		position: fixed;
		inset: auto;
		margin: 0;
		box-sizing: border-box;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 6px;
		border: 1px solid var(--klapp-rand, var(--farbe-linie));
		border-radius: 16px;
		background: var(--klapp-liste, var(--flaeche));
		color: var(--klapp-tinte, var(--text));
		box-shadow:
			0 18px 40px -14px rgb(20 10 0 / 0.45),
			0 2px 6px rgb(20 10 0 / 0.15);
		scrollbar-width: thin;
	}
	.liste:not(.sichtbar) {
		display: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.liste.sichtbar {
			animation: auf 0.14s ease-out;
		}
	}
	@keyframes auf {
		from {
			opacity: 0;
		}
	}
	.option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		min-height: 42px;
		padding: 0 12px;
		border-radius: 10px;
		font-size: 14.5px;
		cursor: pointer;
	}
	.option.aktiv {
		background: var(--klapp-hover, var(--akzent-hell));
	}
	.option.gewaehlt {
		font-weight: 700;
		color: var(--klapp-an, var(--akzent));
	}
	.option.aus {
		color: var(--klapp-leise, var(--text-leise));
		cursor: help;
	}
	.option.aus span {
		opacity: 0.7;
	}
	.option small {
		font-size: 12px;
		font-style: italic;
	}
</style>
