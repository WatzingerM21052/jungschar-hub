<script lang="ts" module>
	/** Eine Wahl: `aus` heißt gesperrt (grau, mit kurzem Grund), bleibt aber antippbar. */
	export type KlappOption = {
		wert: string;
		text: string;
		aus?: boolean;
		grund?: string;
		/** Überschrift, unter der die Option steht (z. B. „Advent“); gleiche Gruppen nacheinander. */
		gruppe?: string;
	};
</script>

<script lang="ts">
	import { sichtOben, sichtUnten } from '#lib/sichtbereich.ts';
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
	 * Jede Größe (0 bis 100 000 Einträge): Ab mehr als zehn Optionen steht oben
	 * ein Suchfeld, der Fokus springt hinein; gezeigt werden höchstens 60
	 * Treffer (Anfangstreffer zuerst), darunter „genauer suchen“.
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
		listeMinBreite = 200,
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
		/** Liste mindestens so breit (px), z. B. bei langen Einträgen an einer schmalen Pille; bleibt im Fenster. */
		listeMinBreite?: number;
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
	const SUCHE_AB = 10;
	const HOECHSTENS = 60;
	const optionId = (i: number) => `${listeId}-${i}`;

	let knopf = $state<HTMLButtonElement>();
	let liste = $state<HTMLDivElement>();
	let offen = $state(false);
	let aktiv = $state(-1);
	let oben = $state(false);
	let lage = $state({ links: 0, breite: 0, oben: 0, unten: 0, hoehe: 300 });
	let suchfeld = $state<HTMLInputElement>();
	let suche = $state('');

	const mitSuche = $derived(optionen.length > SUCHE_AB);
	const klein = (t: string) => t.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu, '');
	/** Sichtbare Optionen mit ihrer Stelle in `optionen`; ohne Suche alle. */
	const alleTreffer = $derived.by(() => {
		const liste = optionen.map((o, i) => ({ o, i }));
		const q = klein(suche.trim());
		if (!mitSuche || !q) return liste;
		const vorne: typeof liste = [];
		const drin: typeof liste = [];
		for (const t of liste) {
			const k = klein(t.o.text);
			if (k.startsWith(q)) vorne.push(t);
			else if (k.includes(q)) drin.push(t);
		}
		return [...vorne, ...drin];
	});
	const treffer = $derived(mitSuche ? alleTreffer.slice(0, HOECHSTENS) : alleTreffer);
	const weitere = $derived(alleTreffer.length - treffer.length);

	const gewaehlt = $derived(
		optionen.find((o) => o.wert === wert) ?? (platzhalter ? undefined : optionen[0])
	);

	function lageBerechnen() {
		if (!knopf) return;
		const r = knopf.getBoundingClientRect();
		const platzUnten = sichtUnten() - r.bottom - 12;
		const platzOben = r.top - sichtOben() - 12;
		const wunsch = 8 * 42 + 12;
		oben = platzUnten < Math.min(wunsch, 220) && platzOben > platzUnten;
		const breite = Math.min(Math.max(r.width, listeMinBreite), innerWidth - 16);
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
		suche = '';
		aktiv = Math.max(
			0,
			treffer.findIndex((t) => t.o.wert === wert)
		);
		offen = true;
		await tick();
		if (mitSuche) suchfeld?.focus();
		zeigen();
	}
	function schliessen(fokusZurueck = false) {
		offen = false;
		if (fokusZurueck) knopf?.focus();
	}
	function waehlen(stelle: number) {
		const o = treffer[stelle]?.o;
		if (!o) return;
		if (o.aus) {
			const el = liste?.querySelector<HTMLElement>(`#${optionId(stelle)}`) ?? knopf;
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
		const n = treffer.length;
		const imSuchfeld = e.currentTarget === suchfeld;
		if (!offen) {
			if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
				e.preventDefault();
				void oeffnen();
			}
			return;
		}
		const ziel: Record<string, () => number> = {
			ArrowDown: () => (aktiv + 1) % n,
			ArrowUp: () => (aktiv - 1 + n) % n
		};
		// Im Suchfeld gehören Pos1/Ende und die Leertaste dem Text.
		if (!imSuchfeld) {
			ziel.Home = () => 0;
			ziel.End = () => n - 1;
		}
		if (ziel[e.key]) {
			e.preventDefault();
			if (n) aktiv = ziel[e.key]();
			void tick().then(zeigen);
		} else if (e.key === 'Enter' || (e.key === ' ' && !imSuchfeld)) {
			e.preventDefault();
			waehlen(aktiv);
		} else if (e.key === 'Escape') {
			e.preventDefault();
			e.stopPropagation();
			schliessen(imSuchfeld);
		} else if (e.key === 'Tab') {
			schliessen(imSuchfeld);
		}
	}

	let huelle = $state<HTMLDivElement>();
	$effect(() => {
		const el = huelle;
		if (!el || typeof el.showPopover !== 'function') return;
		const sichtbar = el.matches(':popover-open');
		if (offen && !sichtbar) el.showPopover();
		if (!offen && sichtbar) el.hidePopover();
	});
	$effect(() => () => {
		if (huelle?.matches(':popover-open')) huelle.hidePopover();
	});
	$effect(() => {
		if (!offen) return;
		const neu = () => lageBerechnen();
		const draussen = (e: PointerEvent) => {
			const t = e.target as Node;
			if (!knopf?.contains(t) && !huelle?.contains(t)) schliessen();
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
	bind:this={huelle}
	class="liste"
	class:oben
	class:sichtbar={offen}
	popover="manual"
	style:left="{lage.links}px"
	style:width="{lage.breite}px"
	style:top={oben ? 'auto' : `${lage.oben}px`}
	style:bottom={oben ? `${lage.unten}px` : 'auto'}
	style:max-height="{lage.hoehe}px"
>
	{#if offen && mitSuche}
		<label class="suche">
			<Icon name="search" groesse={16} />
			<span class="unsichtbar">{ariaLabel || labelText || 'Auswahl'} durchsuchen</span>
			<input
				bind:this={suchfeld}
				bind:value={suche}
				type="search"
				placeholder="Suchen …"
				autocomplete="off"
				aria-controls={listeId}
				aria-activedescendant={aktiv >= 0 && treffer[aktiv] ? optionId(aktiv) : undefined}
				oninput={() => (aktiv = 0)}
				onkeydown={taste}
			/>
		</label>
	{/if}
	<div
		bind:this={liste}
		id={listeId}
		class="optionen"
		role="listbox"
		aria-label={offen ? ariaLabel || labelText || undefined : undefined}
	>
		<!-- Optionen nur, solange die Liste offen ist: schlank bei langen Listen, keine versteckten Doppel. -->
		{#if offen}
			{#each treffer as t, stelle (t.o.wert)}
				{#if t.o.gruppe && t.o.gruppe !== treffer[stelle - 1]?.o.gruppe}
					<!-- Nur zum Lesen: Screenreader hören die Optionen selbst, die Überschrift ist Gliederung. -->
					<div class="gruppe" aria-hidden="true">{t.o.gruppe}</div>
				{/if}
				<div
					id={optionId(stelle)}
					data-wert={t.o.wert}
					class="option"
					class:aktiv={stelle === aktiv}
					class:gewaehlt={t.o.wert === wert}
					class:aus={t.o.aus}
					role="option"
					tabindex="-1"
					aria-selected={t.o.wert === wert}
					aria-disabled={t.o.aus || undefined}
					onpointerdown={(e) => e.preventDefault()}
					onpointermove={() => (aktiv = stelle)}
					onclick={(e) => {
						// Steht die Klappwahl in einem <label>, würde der Klick sonst den Knopf erneut auslösen.
						e.preventDefault();
						waehlen(stelle);
					}}
					onkeydown={() => {}}
				>
					<span>{t.o.text}</span>
					{#if t.o.wert === wert}
						<Icon name="check" groesse={16} />
					{:else if t.o.aus && t.o.grund}
						<small>{t.o.grund}</small>
					{/if}
				</div>
			{:else}
				<p class="hinweis">Nichts gefunden.</p>
			{/each}
		{/if}
	</div>
	{#if offen && weitere > 0}
		<p class="hinweis">Noch {weitere} weitere – bitte genauer suchen.</p>
	{/if}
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
		font-size: var(--text-mittel);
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

	.gruppe {
		padding: 8px 10px 2px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.02em;
		color: var(--klapp-leise, var(--text-leise));
	}
	.gruppe:not(:first-child) {
		margin-top: 4px;
		border-top: 1px solid var(--klapp-rand, var(--farbe-linie));
		padding-top: 10px;
	}
	/* Liste wie ein Zettel aus derselben Papiersorte. */
	.liste {
		position: fixed;
		inset: auto;
		margin: 0;
		box-sizing: border-box;
		flex-direction: column;
		gap: 4px;
		padding: 6px;
		border: 1px solid var(--klapp-rand, var(--farbe-linie));
		border-radius: 16px;
		background: var(--klapp-liste, var(--flaeche));
		color: var(--klapp-tinte, var(--text));
		box-shadow:
			0 18px 40px -14px rgb(20 10 0 / 0.45),
			0 2px 6px rgb(20 10 0 / 0.15);
	}
	.liste.sichtbar {
		display: flex;
	}
	.liste:not(.sichtbar) {
		display: none;
	}
	.optionen {
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: 8px;
		flex: none;
		min-height: 40px;
		padding: 0 10px;
		border-radius: 10px;
		background: var(--klapp-hover, var(--akzent-hell));
		color: var(--klapp-leise, var(--text-leise));
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: none;
		color: var(--klapp-tinte, var(--text));
		font: inherit;
		font-size: var(--text-lesen);
		outline: none;
	}
	.suche:focus-within {
		outline: 2px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.hinweis {
		flex: none;
		margin: 0;
		padding: 6px 12px;
		font-size: var(--text-klein);
		font-style: italic;
		color: var(--klapp-leise, var(--text-leise));
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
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
		font-size: var(--text-lesen);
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
		font-size: var(--text-etikett);
		font-style: italic;
	}
</style>
