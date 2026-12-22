<script lang="ts" module>
	/** Ein Vorschlag: nur der Wert oder mit Gruppe (z. B. „Länge in cm“). */
	export type Vorschlag = string | { wert: string; gruppe?: string };
</script>

<script lang="ts">
	import { sichtOben, sichtUnten } from '#lib/sichtbereich.ts';
	import { tick } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Auswahlfeld (P9f2c, Issue #145 Punkt 2): ein Textfeld mit echter
	 * Vorschlagsliste statt `<datalist>`. Freitext bleibt erlaubt, die Liste
	 * schlägt nur vor. Muster „Combobox mit Listbox“ der ARIA Authoring
	 * Practices: `role="combobox"` am Feld, `aria-expanded`, `aria-controls`,
	 * `aria-activedescendant` auf die aktive Option; der Fokus bleibt immer im
	 * Feld.
	 *
	 * Bedienung:
	 * - Tippen filtert (Treffer am Anfang zuerst), der Pfeil rechts zeigt alle.
	 * - Pfeil runter/rauf öffnet bzw. wandert (am Ende wieder oben), Pos1/Ende
	 *   bei offener Liste springen, Enter übernimmt die aktive Option, Escape
	 *   schließt nur die Liste (der Dialog darunter bleibt offen), Tab schließt.
	 * - Klick bzw. Tipp auf eine Option übernimmt sie.
	 *
	 * Die Liste liegt als `popover="manual"` in der obersten Ebene: So schneidet
	 * sie weder ein Dialog (`overflow: hidden`) noch ein scrollender Bereich ab.
	 * Sie steht direkt unter dem Feld in dessen Breite, höchstens etwa acht
	 * Einträge hoch, und klappt nach oben, wenn unten kein Platz ist (Handy mit
	 * Tastatur, Blatt unten). Beim Scrollen und bei Größenänderungen wandert sie
	 * mit. Farben nur über die Rollen-Tokens, Hover und Aktiv nur als Farbe.
	 */
	let {
		id,
		wert = $bindable(''),
		vorschlaege,
		typ = 'text',
		icon,
		placeholder,
		maxlength,
		inputmode,
		name,
		'aria-label': ariaLabel,
		'aria-describedby': beschrieben,
		'aria-invalid': ungueltig,
		listeName,
		listeMinBreite = 0,
		oneingabe,
		onwahl
	}: {
		id?: string;
		wert?: string;
		vorschlaege: readonly Vorschlag[];
		typ?: 'text' | 'search';
		/** Icon vorne im Feld (z. B. bei einer Suche). */
		icon?: IconName;
		placeholder?: string;
		maxlength?: number;
		inputmode?: 'text' | 'search' | 'numeric';
		name?: string;
		'aria-label'?: string;
		'aria-describedby'?: string;
		'aria-invalid'?: 'true' | 'false' | boolean;
		/** Name der Liste für Screenreader, Standard „Vorschläge“. */
		listeName?: string;
		/** Liste mindestens so breit (px), z. B. bei einem schmalen Suchfeld; bleibt im Fenster. */
		listeMinBreite?: number;
		/** Nach jeder Eingabe (getippt oder gewählt). */
		oneingabe?: (wert: string) => void;
		/** Wenn eine Option übernommen wurde. */
		onwahl?: (wert: string) => void;
	} = $props();

	const uid = $props.id();
	const feldId = $derived(id ?? `auswahl-${uid}`);
	const listeId = `auswahl-${uid}-liste`;
	const optionId = (i: number) => `auswahl-${uid}-o${i}`;

	let feld = $state<HTMLInputElement>();
	let liste = $state<HTMLElement>();
	let offen = $state(false);
	/** Nach dem Öffnen per Pfeil alle zeigen; erst Tippen filtert. */
	let gefiltert = $state(false);
	let aktiv = $state(-1);
	let oben = $state(false);
	let lage = $state({ links: 0, breite: 0, oben: 0, unten: 0, hoehe: 360 });

	const klein = (s: string) => s.trim().toLocaleLowerCase('de');
	const alle = $derived(
		vorschlaege.map((v) => (typeof v === 'string' ? { wert: v } : v)) as {
			wert: string;
			gruppe?: string;
		}[]
	);
	const suche = $derived(gefiltert ? klein(wert) : '');
	/*
	 * Jede Größe passt (User 12.12.: auch 10 000 Einträge): höchstens 60
	 * Vorschläge in der Liste, der Rest durch Weitertippen.
	 */
	const GRENZE = 60;
	const passend = $derived.by(() => {
		if (!suche) return alle;
		const vorne = alle.filter((v) => klein(v.wert).startsWith(suche));
		const drin = alle.filter((v) => !vorne.includes(v) && klein(v.wert).includes(suche));
		// Gruppen bleiben zusammen: erst nach Gruppe, darin Anfangstreffer zuerst.
		const gruppen = [...new Set(alle.map((v) => v.gruppe ?? ''))];
		return gruppen.flatMap((g) => [...vorne, ...drin].filter((v) => (v.gruppe ?? '') === g));
	});
	const sichtbar = $derived(passend.length > GRENZE ? passend.slice(0, GRENZE) : passend);
	const mehrDa = $derived(passend.length > GRENZE);
	/** Für die Anzeige: aufeinanderfolgende Einträge derselben Gruppe. */
	const bloecke = $derived.by(() => {
		const b: { gruppe: string; eintraege: { wert: string; i: number }[] }[] = [];
		sichtbar.forEach((v, i) => {
			const g = v.gruppe ?? '';
			if (b.at(-1)?.gruppe !== g) b.push({ gruppe: g, eintraege: [] });
			b.at(-1)!.eintraege.push({ wert: v.wert, i });
		});
		return b;
	});
	const gewaehlt = (w: string) => klein(w) === klein(wert) && klein(wert) !== '';
	/*
	 * Fertig getippt und kein anderer Vorschlag mehr: Die Liste hätte nichts zu
	 * bieten und würde am Handy nur verdecken, was darunter steht. Mit `onwahl`
	 * bleibt sie offen, dort löst erst das Wählen etwas aus.
	 */
	const fertig = $derived(
		gefiltert && !onwahl && sichtbar.length === 1 && gewaehlt(sichtbar[0].wert)
	);
	const zeigen = $derived(offen && sichtbar.length > 0 && !fertig);

	/** Den passenden Teil hervorheben (nur Anzeige). */
	function teile(w: string): [string, string, string] {
		const i = suche ? w.toLocaleLowerCase('de').indexOf(suche) : -1;
		if (i < 0) return [w, '', ''];
		return [w.slice(0, i), w.slice(i, i + suche.length), w.slice(i + suche.length)];
	}

	function lageBerechnen() {
		if (!feld) return;
		const r = feld.getBoundingClientRect();
		const platzUnten = sichtUnten() - r.bottom - 12;
		const platzOben = r.top - sichtOben() - 12;
		// Höchstens etwa acht Einträge (44 px) plus Rand.
		const wunsch = 8 * 44 + 12;
		oben = platzUnten < Math.min(wunsch, 220) && platzOben > platzUnten;
		const breite = Math.max(r.width, Math.min(listeMinBreite, innerWidth - 16));
		lage = {
			links: Math.max(8, Math.min(r.left, innerWidth - breite - 8)),
			breite,
			oben: r.bottom + 6,
			unten: innerHeight - r.top + 6,
			hoehe: Math.max(120, Math.min(wunsch, oben ? platzOben : platzUnten))
		};
	}

	function aktivZeigen() {
		const el = aktiv >= 0 ? liste?.querySelector<HTMLElement>(`#${optionId(aktiv)}`) : null;
		if (!el || !liste) return;
		// Nur die Liste scrollen, nie den Dialog oder die Seite.
		const lo = liste.scrollTop;
		const hi = lo + liste.clientHeight;
		if (el.offsetTop < lo) liste.scrollTop = el.offsetTop - 6;
		else if (el.offsetTop + el.offsetHeight > hi)
			liste.scrollTop = el.offsetTop + el.offsetHeight - liste.clientHeight + 6;
	}

	async function oeffnen(alleZeigen: boolean) {
		if (alleZeigen) gefiltert = false;
		offen = true;
		lageBerechnen();
		await tick();
		if (aktiv < 0) {
			const i = sichtbar.findIndex((v) => gewaehlt(v.wert));
			if (i >= 0) aktiv = i;
		}
		await tick();
		aktivZeigen();
	}

	function schliessen() {
		offen = false;
		aktiv = -1;
		gefiltert = false;
	}

	function waehlen(i: number) {
		const v = sichtbar[i];
		if (!v) return;
		wert = v.wert;
		oneingabe?.(v.wert);
		onwahl?.(v.wert);
		schliessen();
		feld?.focus();
	}

	async function bewegen(schritt: number) {
		const n = sichtbar.length;
		if (!n) return;
		aktiv = aktiv < 0 ? (schritt > 0 ? 0 : n - 1) : (aktiv + schritt + n) % n;
		await tick();
		aktivZeigen();
	}

	function taste(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (!zeigen) {
				void oeffnen(true).then(() => {
					if (aktiv < 0) void bewegen(e.key === 'ArrowDown' ? 1 : -1);
				});
				return;
			}
			if (e.altKey) return;
			void bewegen(e.key === 'ArrowDown' ? 1 : -1);
		} else if ((e.key === 'Home' || e.key === 'End') && zeigen && aktiv >= 0) {
			e.preventDefault();
			aktiv = e.key === 'Home' ? 0 : sichtbar.length - 1;
			void tick().then(aktivZeigen);
		} else if (e.key === 'Enter' && zeigen && aktiv >= 0) {
			e.preventDefault();
			waehlen(aktiv);
		} else if (e.key === 'Escape' && offen) {
			// Ist die Liste zu sehen, schließt Escape nur sie (nicht den Dialog
			// darunter). Ohne Treffer ist nichts zu sehen: dann gilt es dem Dialog.
			if (zeigen) {
				e.preventDefault();
				e.stopPropagation();
			}
			schliessen();
		} else if (e.key === 'Tab') {
			schliessen();
		}
	}

	function eingabe(e: Event & { currentTarget: HTMLInputElement }) {
		wert = e.currentTarget.value;
		gefiltert = true;
		aktiv = -1;
		oneingabe?.(wert);
		if (!offen) void oeffnen(false);
	}

	// Liste in die oberste Ebene holen bzw. wieder verstecken.
	$effect(() => {
		const el = liste;
		if (!el || typeof el.showPopover !== 'function') return;
		const an = el.matches(':popover-open');
		if (zeigen && !an) el.showPopover();
		if (!zeigen && an) el.hidePopover();
	});
	$effect(() => () => {
		if (liste?.matches(':popover-open')) liste.hidePopover();
	});
	// Offen: mit dem Feld mitwandern.
	$effect(() => {
		if (!zeigen) return;
		const neu = () => lageBerechnen();
		addEventListener('scroll', neu, true);
		addEventListener('resize', neu);
		globalThis.visualViewport?.addEventListener('resize', neu);
		globalThis.visualViewport?.addEventListener('scroll', neu);
		return () => {
			removeEventListener('scroll', neu, true);
			removeEventListener('resize', neu);
			globalThis.visualViewport?.removeEventListener('resize', neu);
			globalThis.visualViewport?.removeEventListener('scroll', neu);
		};
	});
</script>

<div class="auswahl" class:mit-icon={!!icon}>
	{#if icon}<span class="vorne" aria-hidden="true"><Icon name={icon} groesse={18} /></span>{/if}
	<input
		bind:this={feld}
		class="eingabe"
		id={feldId}
		type={typ}
		role="combobox"
		autocomplete="off"
		aria-autocomplete="list"
		aria-expanded={zeigen}
		aria-controls={listeId}
		aria-activedescendant={zeigen && aktiv >= 0 ? optionId(aktiv) : undefined}
		aria-label={ariaLabel}
		aria-describedby={beschrieben}
		aria-invalid={ungueltig}
		{name}
		{placeholder}
		{maxlength}
		{inputmode}
		value={wert}
		oninput={eingabe}
		onkeydown={taste}
		onblur={schliessen}
		onclick={() => {
			if (!offen) void oeffnen(true);
		}}
	/>
	<button
		type="button"
		class="pfeil"
		class:auf={zeigen}
		tabindex="-1"
		aria-label="Vorschläge zeigen"
		aria-controls={listeId}
		aria-expanded={zeigen}
		onpointerdown={(e) => e.preventDefault()}
		onclick={() => {
			feld?.focus();
			if (zeigen) schliessen();
			else void oeffnen(true);
		}}><Icon name="chevron-down" groesse={18} /></button
	>
	<div
		bind:this={liste}
		id={listeId}
		class="liste"
		class:oben
		class:sichtbar={zeigen}
		popover="manual"
		role="listbox"
		aria-label={listeName ?? 'Vorschläge'}
		style:left="{lage.links}px"
		style:width="{lage.breite}px"
		style:top={oben ? 'auto' : `${lage.oben}px`}
		style:bottom={oben ? `${lage.unten}px` : 'auto'}
		style:max-height="{lage.hoehe}px"
	>
		<!-- Erst geöffnet im DOM: bei vielen Einträgen sonst tausende versteckte Zeilen. -->
		{#each zeigen ? bloecke : [] as b (b.gruppe + b.eintraege[0]?.i)}
			<div
				class="gruppe"
				role="group"
				aria-labelledby={b.gruppe ? `${listeId}-g${b.eintraege[0].i}` : undefined}
			>
				{#if b.gruppe}
					<div class="gruppe-titel" id="{listeId}-g{b.eintraege[0].i}" role="presentation">
						{b.gruppe}
					</div>
				{/if}
				{#each b.eintraege as e (e.i)}
					{@const [vor, treffer, nach] = teile(e.wert)}
					<div
						id={optionId(e.i)}
						class="option"
						class:aktiv={e.i === aktiv}
						class:gewaehlt={gewaehlt(e.wert)}
						role="option"
						tabindex="-1"
						aria-selected={e.i === aktiv}
						onpointerdown={(ev) => ev.preventDefault()}
						onpointermove={() => (aktiv = e.i)}
						onclick={() => waehlen(e.i)}
						onkeydown={() => {}}
					>
						<span class="wert"
							>{vor}{#if treffer}<mark>{treffer}</mark>{/if}{nach}</span
						>
						{#if gewaehlt(e.wert)}<span class="haken" aria-hidden="true"
								><Icon name="check" groesse={18} /></span
							>{/if}
					</div>
				{/each}
			</div>
		{/each}
		{#if zeigen && mehrDa}<p class="mehr" role="presentation">
				Weiter tippen für mehr Treffer
			</p>{/if}
	</div>
</div>

<style>
	.auswahl {
		position: relative;
		display: flex;
		align-items: center;
		min-width: 0;
		width: 100%;
	}
	/* Spezifischer als `.feld :global(input)`, damit rechts Platz für den Pfeil bleibt. */
	.auswahl .eingabe {
		font: inherit;
		font-size: max(16px, 1em);
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) 48px var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		transition: border-color 0.15s;
	}
	.auswahl.mit-icon .eingabe {
		padding-left: 42px;
	}
	.auswahl .eingabe:hover {
		border-color: var(--akzent);
	}
	.auswahl .eingabe:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
		border-color: var(--akzent);
	}
	.auswahl .eingabe[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.auswahl .eingabe::-webkit-search-cancel-button {
		display: none;
	}
	.vorne {
		position: absolute;
		left: var(--abstand-3);
		display: grid;
		place-items: center;
		color: var(--text-leise);
		pointer-events: none;
	}
	.pfeil {
		position: absolute;
		right: 2px;
		display: grid;
		place-items: center;
		width: 44px;
		height: 40px;
		padding: 0;
		border: none;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text-leise);
		cursor: pointer;
		transition:
			color 0.15s,
			background-color 0.15s;
	}
	.pfeil:hover {
		color: var(--akzent);
	}
	.pfeil.auf {
		color: var(--akzent);
	}
	/* Pfeil zeigt nach oben, solange die Liste offen ist (ohne transform). */
	.pfeil.auf :global(svg) {
		rotate: 180deg;
	}

	/* Die Liste in der obersten Ebene; Lage kommt per style vom Feld. */
	.liste {
		position: fixed;
		inset: auto;
		margin: 0;
		box-sizing: border-box;
		min-width: 160px;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 6px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-schwebend);
	}
	.liste:not(.sichtbar) {
		display: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.liste.sichtbar {
			animation: einblenden 0.12s ease-out;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
	.gruppe + .gruppe {
		margin-top: 4px;
		padding-top: 4px;
		border-top: 1px solid var(--farbe-linie);
	}
	.gruppe-titel {
		padding: 6px var(--abstand-3) 2px;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-klein);
		cursor: pointer;
		overflow-wrap: anywhere;
		transition: background-color 0.1s;
	}
	.option.aktiv {
		background: var(--akzent-hell);
	}
	.option.gewaehlt {
		font-weight: 700;
		color: var(--akzent);
	}
	.option mark {
		background: none;
		color: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--farbe-petrol-500);
		text-decoration-thickness: 2px;
		text-underline-offset: 3px;
	}
	.haken {
		flex: none;
		display: grid;
		place-items: center;
		color: var(--akzent);
	}
	.mehr {
		margin: 0;
		padding: 8px 12px 10px;
		font-size: var(--text-klein);
		font-style: italic;
		color: var(--text-leise, #5b6b6c);
	}
</style>
