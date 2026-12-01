<script lang="ts">
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { tick, untrack } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { ich, kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import {
		alleAbwesend,
		alleAnwesend,
		anwesenheitUmschalten,
		demo,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { erkennungsFoto, type FotoBetrachter } from '#lib/verwaltung/erkennungsfoto.ts';

	/*
	 * Anwesenheit abhaken (Spez. §4.1/§4.3): Jeder Tipp speichert sofort, ein
	 * zweiter nimmt ihn zurück. Kein Speichern-Knopf, keine Rückfrage.
	 * Rework P12a (Brief §11.3): „Alle da“ und „Zurücksetzen“ mit Rückgängig,
	 * ab 12 Kindern eine Suche; bei aktiver Suche betreffen die Knöpfe nur die
	 * Treffer und sagen das auch.
	 *
	 * D5 (Designbild §5.4, Spez. 2026-11-17 §2): Auswahlraster statt Liste.
	 * Zähler mit Balken, Filter „Alle · Da · Nicht da“, Kacheln als Schalter
	 * (`aria-pressed`) mit Foto zum Erkennen, wenn `erkennungsFoto` eines
	 * liefert, sonst Anfangsbuchstabe; zuerst zwölf, ab 40 Kindern A–Z, unten
	 * eine klebende Leiste mit dem Stand. Die Kinder stehen nach Anzeigenamen
	 * sortiert (für A–Z), Umlaute beim Grundbuchstaben.
	 *
	 * Paket 5c: Mit `aktion` statt `gruppe` für genau einen Aktionstermin und
	 * die Kinder einer Einteilung (Gruppenseite, „Für Aktionen eingeteilt“).
	 * Dann ohne Auswahl der Stunde; was jemand abhaken darf, prüfen
	 * `anwesenheitUmschalten` und `alleAnwesend` selbst.
	 */
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();
	const roh = $derived(aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	// Ohne Recht „Anwesenheit“ (Paket 5b Task 6) nur lesen: keine Schalter, kein „Alle da“.
	const gesperrt = $derived(glRechtFehlt('anwesenheit'));

	const heute = demoStichtag(tagSchluessel(new Date()));
	const namen = $derived(anzeigeNamen(roh));
	const name = (k: Kind) => namen.get(k.id) ?? k.vorname;
	const kinder = $derived([...roh].sort((a, b) => name(a).localeCompare(name(b), 'de')));

	// Foto nur über die zentrale Regel: Gruppenleitung der Gruppe des Kindes (Prüfliste F5).
	const betrachter = $derived<FotoBetrachter>(
		demo.rolle === 'leitung'
			? { art: 'leitung', person: ich(), gruppen: demo.gruppen }
			: { art: 'sonst' }
	);

	// Gruppenstunden bis heute, die jüngste zuerst.
	const stunden = $derived(
		aktion
			? [aktion.termin]
			: demo.termine
					.filter((t) => t.gruppe === gruppe!.id && t.start.slice(0, 10) <= heute)
					.sort((a, b) => b.start.localeCompare(a.start))
	);
	// Vorauswahl einmal beim Öffnen: jüngste Stunde ohne Eintrag, sonst die jüngste.
	// Nicht nach jedem Haken neu berechnen, sonst springt die Ansicht weg.
	let terminId = $state(
		untrack(() => (stunden.find((t) => !(t.id in demo.anwesenheit)) ?? stunden[0])?.id ?? '')
	);
	const termin = $derived(stunden.find((t) => t.id === terminId));
	const anwesend = $derived(demo.anwesenheit[terminId] ?? []);
	const istDa = (k: Kind) => anwesend.includes(k.id);
	const anzahlDa = $derived(kinder.filter(istDa).length);

	const SUCHE_AB = 12;
	const FILTER_AB = 6;
	const BUCHSTABEN_AB = 40;
	const SCHRITT = 12;
	const uid = $props.id();
	let suche = $state('');
	const mitSuche = $derived(kinder.length >= SUCHE_AB && !gesperrt);
	const mitFilter = $derived(kinder.length >= FILTER_AB);
	const begriff = $derived(mitSuche ? suche.trim().toLowerCase() : '');
	// Treffer der Suche: Für sie gelten „Alle da“ und „Zurücksetzen“.
	const sichtbar = $derived(
		begriff ? kinder.filter((k) => name(k).toLowerCase().includes(begriff)) : kinder
	);
	const daSichtbar = $derived(sichtbar.filter(istDa).length);
	const trefferText = $derived(
		sichtbar.length === 1 ? '1 Treffer' : `Alle ${sichtbar.length} Treffer`
	);

	/*
	 * Filter „Da“ / „Nicht da“: Ein Kind, das man unter diesem Filter
	 * antippt, bleibt stehen, bis der Filter wechselt. Sonst verschwände die
	 * Kachel sofort und die nächste rutschte unter den Finger.
	 */
	type Filter = 'alle' | 'da' | 'nicht';
	let filter = $state<Filter>('alle');
	let behalten = $state<string[]>([]);
	let zeigen = $state(SCHRITT);
	function filterSetzen(neu: Filter) {
		filter = neu;
		behalten = [];
		zeigen = SCHRITT;
	}
	const filterOptionen = $derived<{ id: Filter; label: string }[]>([
		{ id: 'alle', label: `Alle ${kinder.length}` },
		{ id: 'da', label: `Da ${anzahlDa}` },
		{ id: 'nicht', label: `Nicht da ${kinder.length - anzahlDa}` }
	]);
	const treffer = $derived(
		filter === 'alle'
			? sichtbar
			: sichtbar.filter((k) => behalten.includes(k.id) || istDa(k) === (filter === 'da'))
	);

	// Zuerst zwölf; wer sucht oder filtert, sieht alle Treffer.
	const alleZeigen = $derived(begriff !== '' || filter !== 'alle');
	const gezeigt = $derived(alleZeigen ? treffer : treffer.slice(0, zeigen));
	const rest = $derived(treffer.length - gezeigt.length);

	// A–Z ab 40 Kindern: erster Buchstabe des Anzeigenamens, Umlaute beim Grundbuchstaben.
	const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
	const buchstabe = (k: Kind) => (name(k).normalize('NFD').charAt(0) || '').toLocaleUpperCase('de');
	const mitBuchstaben = $derived(kinder.length >= BUCHSTABEN_AB);
	const vorhanden = $derived(new Set(treffer.map(buchstabe)));
	const kachelId = (k: Kind) => `anw-${uid}-${k.id}`;
	async function springe(zeichen: string) {
		const index = treffer.findIndex((k) => buchstabe(k) === zeichen);
		if (index < 0) return;
		if (!alleZeigen && index >= zeigen) zeigen = treffer.length;
		await tick();
		const ziel = document.getElementById(kachelId(treffer[index]));
		ziel?.scrollIntoView({ block: 'center' });
		ziel?.focus({ preventScroll: true });
	}

	function tippen(k: Kind) {
		if (filter !== 'alle' && !behalten.includes(k.id)) behalten = [...behalten, k.id];
		anwesenheitUmschalten(terminId, k.id, heute);
	}

	function wofuer(t: KalenderTermin) {
		return `${aktion ? `${t.titel}, ` : ''}${formatTag(t.start)}`;
	}
	function alleAuswaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const umkehr = alleAnwesend(terminId, ids, heute);
		if (!umkehr) return;
		// Fix M-5: die tatsächlich eingetragenen Kinder zählen, nicht die Liste.
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => da.includes(id)).length;
		const wer = begriff ? trefferText : `Alle ${n} Kinder`;
		melden(
			n === ids.length
				? `${wer} für ${wofuer(termin)} eingetragen.`
				: `${n} von ${ids.length} Kindern für ${wofuer(termin)} eingetragen.`,
			{ rueckgaengig: umkehr }
		);
	}
	function alleAbwaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const vorher = new Set(anwesend);
		const umkehr = alleAbwesend(terminId, ids, heute);
		if (!umkehr) return;
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => vorher.has(id) && !da.includes(id)).length;
		const wer = begriff ? mehrzahl(n, 'Treffer', 'Treffer') : mehrzahl(n, 'Kind', 'Kinder');
		melden(`${wer} für ${wofuer(termin)} ausgetragen.`, {
			rueckgaengig: umkehr
		});
	}
	const daText = $derived(begriff ? `${trefferText} da` : 'Alle da');
	const zuruecksetzenText = $derived(
		begriff
			? `${sichtbar.length === 1 ? '1 Treffer' : `${sichtbar.length} Treffer`} zurücksetzen`
			: 'Zurücksetzen'
	);
	const leerText = $derived(
		filter === 'da' ? 'Noch ist niemand als da eingetragen.' : 'Alle sind da.'
	);
</script>

{#if stunden.length === 0}
	<Leer
		titel="Noch keine Gruppenstunde"
		text="Nach der ersten Stunde kannst du hier abhaken."
		bild="kalender-leer"
	/>
{:else if kinder.length === 0}
	<Leer
		titel="Noch keine Kinder"
		text="Sobald Kinder in der Gruppe sind, kannst du hier abhaken."
	/>
{:else}
	<div class="karte">
		{#if !aktion}<label class="feld">
				<span>Gruppenstunde</span>
				<select bind:value={terminId} onchange={() => (behalten = [])}>
					{#each stunden as t (t.id)}
						<option value={t.id}
							>{formatTag(t.start)}, {formatUhrzeit(t.start)} · {t.titel}{t.id in demo.anwesenheit
								? ''
								: ' (offen)'}</option
						>
					{/each}
				</select>
			</label>{/if}

		<fieldset>
			<legend class="unsichtbar">
				{aktion ? `Wer war bei ${aktion.termin.titel} da?` : 'Wer war da?'}
			</legend>

			<!-- Fix-Runde D5: kompakt in einer Zeile, damit am Handy die erste Kachelreihe ohne Scrollen sichtbar ist. -->
			<div class="stand">
				<div class="zaehlzeile">
					<!-- Alle da (User 28.11.): Zähler und Balken grün, der Haken springt kurz auf. -->
					<p class="zaehler" class:alle={kinder.length > 0 && anzahlDa === kinder.length}>
						{#if kinder.length > 0 && anzahlDa === kinder.length}<Icon
								name="check"
								groesse={20}
							/>{/if}<span class="zahl">{anzahlDa}</span> von {kinder.length} da
					</p>
					{#if !gesperrt}
						<div class="sammel">
							<Knopf
								disabled={sichtbar.length === 0 || daSichtbar === sichtbar.length}
								onclick={alleAuswaehlen}>{daText}</Knopf
							>
							<Knopf variante="leise" disabled={daSichtbar === 0} onclick={alleAbwaehlen}
								>{zuruecksetzenText}</Knopf
							>
						</div>
					{/if}
				</div>
				<div
					class="balken"
					class:alle={kinder.length > 0 && anzahlDa === kinder.length}
					aria-hidden="true"
				>
					<div class="fuellung" style="width: {(anzahlDa / kinder.length) * 100}%"></div>
				</div>
			</div>

			{#if mitSuche}
				<div class="suche">
					<label class="unsichtbar" for="anw-suche-{uid}">Kind suchen</label>
					<Icon name="search" groesse={18} />
					<input
						id="anw-suche-{uid}"
						type="search"
						placeholder="Kind suchen"
						autocomplete="off"
						bind:value={suche}
					/>
				</div>
				<p class="unsichtbar" aria-live="polite">
					{#if begriff}{mehrzahl(sichtbar.length, 'Treffer', 'Treffer')} von {kinder.length}{/if}
				</p>
			{/if}

			{#if mitFilter}
				<div class="filter">
					<FilterChips
						bezeichnung="Anzeigen"
						titelSichtbar={false}
						optionen={filterOptionen}
						bind:wert={() => filter, filterSetzen}
					/>
				</div>
			{/if}

			{#if mitBuchstaben}
				<nav class="buchstaben" aria-label="Zum Buchstaben springen">
					{#each ALPHABET as zeichen (zeichen)}
						<button
							type="button"
							disabled={!vorhanden.has(zeichen)}
							onclick={() => springe(zeichen)}>{zeichen}</button
						>
					{/each}
				</nav>
			{/if}

			{#if begriff && sichtbar.length === 0}
				<p class="leise">Kein Kind passt zu „{suche.trim()}“.</p>
			{:else if treffer.length === 0}
				<p class="leise">{leerText}</p>
			{:else}
				<div class="raster-rahmen">
					<ul class="raster">
						{#each gezeigt as kind (kind.id)}
							{@const da = istDa(kind)}
							{@const foto = erkennungsFoto(kind, betrachter, heute)}
							<li>
								{#if gesperrt}
									<div class="kachel nur-lesen" class:da id={kachelId(kind)}>
										{#if da}<span class="haken" aria-hidden="true"
												><Icon name="check" groesse={14} /></span
											>{/if}
										<MarkenKreis
											zeichen={buchstabe(kind)}
											farbe={da ? 'var(--erfolg)' : 'var(--akzent)'}
											groesse={40}
											{foto}
											aria-hidden="true"
										/>
										<span class="name">{name(kind)}</span>
										<span class="status">{da ? 'da' : 'nicht da'}</span>
									</div>
								{:else}
									<button
										type="button"
										class="kachel"
										class:da
										id={kachelId(kind)}
										aria-pressed={da}
										onclick={() => tippen(kind)}
									>
										{#if da}<span class="haken" aria-hidden="true"
												><Icon name="check" groesse={14} /></span
											>{/if}
										<MarkenKreis
											zeichen={buchstabe(kind)}
											farbe={da ? 'var(--erfolg)' : 'var(--akzent)'}
											groesse={40}
											{foto}
											aria-hidden="true"
										/>
										<span class="name">{name(kind)}</span>
										<span class="status" aria-hidden="true">{da ? 'da' : 'nicht da'}</span>
									</button>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
				{#if rest > 0}
					<button type="button" class="mehr" onclick={() => (zeigen += SCHRITT)}
						>{rest > SCHRITT
							? `${SCHRITT} weitere anzeigen (noch ${rest})`
							: `${rest} weitere anzeigen`}</button
					>
				{/if}
			{/if}
		</fieldset>

		<!-- Bewusst keine Live-Region: Rückmeldungen laufen über `melden()`. -->
		<div class="leiste">
			<span class="summe">{anzahlDa} da · {kinder.length - anzahlDa} nicht da</span>
			{#if !gesperrt}
				<span class="gespeichert">
					{#if terminId in demo.anwesenheit}<Icon name="check" groesse={16} /> Gespeichert{:else}Antippen
						speichert sofort{/if}
				</span>
			{/if}
		</div>

		{#if gesperrt}
			<NichtFreigeschaltet />
		{/if}
	</div>
{/if}

<style>
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-gross);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	select {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		width: 100%;
		min-width: 0;
		text-overflow: ellipsis;
	}
	fieldset {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
		border: none;
		margin: 0;
		padding: 0;
	}
	.stand {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.zaehlzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-2);
	}
	.zaehler {
		margin: 0;
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		font-variant-numeric: tabular-nums;
		transition: color 0.2s;
	}
	.zaehler :global(svg) {
		align-self: center;
	}
	.zaehler.alle {
		color: var(--erfolg);
	}
	.zaehler.alle :global(svg) {
		animation: alle-da 0.4s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	@keyframes alle-da {
		from {
			opacity: 0;
			scale: 0.3;
		}
	}
	.balken.alle .fuellung {
		background: var(--erfolg);
	}
	@media (prefers-reduced-motion: reduce) {
		.zaehler {
			transition: none;
		}
		.zaehler.alle :global(svg) {
			animation: none;
		}
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 28px;
		line-height: 1;
	}
	.balken {
		height: 6px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		overflow: hidden;
	}
	.fuellung {
		height: 100%;
		border-radius: inherit;
		background: var(--akzent);
	}
	.sammel {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--abstand-2);
	}
	/*
	 * Kontrast auf --akzent-hell: --akzent (Petrol 700) erreicht dort nur ~4,2:1,
	 * Petrol 900 ~8:1. Gesperrt nicht verblassen (sonst ~2,5:1), sondern ohne
	 * Unterstreichung in --text-leise (~5:1).
	 */
	.sammel :global(.knopf.leise) {
		color: var(--akzent-dunkel);
	}
	.sammel :global(.knopf.leise:disabled) {
		opacity: 1;
		color: var(--text-leise);
		text-decoration: none;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.filter {
		min-width: 0;
	}
	.buchstaben {
		display: flex;
		gap: 2px;
		overflow-x: auto;
		scrollbar-width: none;
		/* Platz für den Fokusring, sonst schneidet die scrollbare Reihe ihn ab. */
		padding: 4px;
		margin: -4px;
	}
	.buchstaben button {
		flex: 0 0 auto;
		min-width: 36px;
		min-height: 44px;
		padding: 0;
		border: none;
		border-radius: var(--radius-klein);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.buchstaben button:hover:not(:disabled) {
		background: var(--akzent-hell);
	}
	.buchstaben button:disabled {
		color: var(--text-leise);
		opacity: 0.45;
		cursor: default;
	}
	.buchstaben button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	/* Spalten nach der Breite der Karte, nicht des Fensters (Spez. §2). */
	.raster-rahmen {
		container-type: inline-size;
	}
	.raster {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
	}
	@container (min-width: 600px) {
		.raster {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	@container (min-width: 960px) {
		.raster {
			grid-template-columns: repeat(8, minmax(0, 1fr));
		}
	}
	.raster li {
		display: flex;
		min-width: 0;
	}
	.kachel {
		position: relative;
		flex: 1;
		min-width: 0;
		min-height: 96px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		padding: 6px;
		border: 2px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
		scroll-margin-bottom: 96px;
	}
	button.kachel:hover {
		border-color: var(--akzent);
	}
	button.kachel:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel.da {
		border-color: var(--erfolg);
		background: var(--erfolg-flaeche);
	}
	.kachel.nur-lesen {
		cursor: default;
	}
	.name {
		max-width: 100%;
		font-weight: 700;
		font-size: 14px;
		line-height: 1.15;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.status {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.da .status {
		color: var(--erfolg);
	}
	.haken {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: var(--erfolg);
		color: var(--akzent-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.mehr {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.mehr:hover {
		border-color: var(--akzent);
	}
	.mehr:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/*
	 * Klebt beim Scrollen unten, am Handy über der unteren Navigation (wie
	 * `--fuss-unten` in `AppRahmen`), am PC am Fensterrand.
	 */
	.leiste {
		position: sticky;
		bottom: calc(64px + env(safe-area-inset-bottom, 0px));
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0 calc(-1 * var(--abstand-4)) calc(-1 * var(--abstand-4));
		padding: var(--abstand-3) var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
		border-radius: 0 0 var(--radius-gross) var(--radius-gross);
		background: var(--flaeche);
	}
	@media (min-width: 960px) {
		.leiste {
			bottom: 0;
		}
	}
	.summe {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.gespeichert {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.leise {
		margin: 0;
		font-size: 14px;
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
