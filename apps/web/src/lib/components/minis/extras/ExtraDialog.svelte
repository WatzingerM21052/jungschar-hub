<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import { familieErfaehrt } from '#lib/echt/minis.svelte.ts';
	import { tick, untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Anhaenge from '#lib/components/Anhaenge.svelte';
	import Ablagefeld from '#lib/components/Ablagefeld.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import type { ExtraEingabe, ExtraSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { grenzen } from '#lib/eingaben.ts';
	import {
		bestaetigte,
		EXTRA_ARTEN,
		EXTRA_GESUCHT_MAX,
		EXTRA_LOESCH_TAGE,
		EXTRA_NOTIZ_MAX,
		type ExtraArt
	} from '#lib/minis/extras.ts';
	import {
		diensteText,
		vorschlagGrund,
		type Vergleich,
		type Vorschlag
	} from '#lib/minis/gerechtigkeit.ts';
	import { EXTRA_ICON } from '#lib/minis/symbole.ts';
	import { PAPIER_TYPEN, papierDateiFehler, typAusDatei } from '#lib/verwaltung/papier.ts';

	/*
	 * Extra-Dienst eintragen oder bearbeiten (Rework P9f2a, Spez. §3.3).
	 * Aufbau wie „Termin bearbeiten“: `Feld` mit Fehlertext, beim Speichern
	 * der Fokus auf das erste fehlerhafte Feld. Die Prüfung entspricht
	 * `extraEintragen`/`extraAendern`; `onspeichern` läuft in `pruefen`, damit
	 * der Dialog offen bleibt, wenn die Aktion ablehnt. Mit `vorlage` ist
	 * alles vorbelegt; „Gleich bestätigen“ gibt es nur beim Eintragen, ohne
	 * Minis, die am gewählten Tag verhindert sind (`verhindert`). Ein
	 * vorhandener Anhang geht nur über „Entfernen“ verloren. Der Dialog wird
	 * je Öffnen neu angelegt (`{#key}` beim Aufrufer).
	 *
	 * P9f2b §0b.4 (Entwurf dialog-v1): Dialog groß, zwei Spalten ab 760 px
	 * Dialogbreite. Links „Was und wann“ (Arten als Kacheln mit Icon, Datum
	 * und Uhrzeit nebeneinander, Ort und Stepper, Notiz mit Zähler), rechts
	 * „Gleich bestätigen“ ohne inneren Scrollbalken und das Ablagefeld. Einen
	 * vorhandenen Anhang ersetzt man über „Entfernen“ und eine neue Wahl.
	 */
	let {
		offen = $bindable(false),
		vorlage,
		vorschlaege,
		name,
		verhindert = () => false,
		onspeichern
	}: {
		offen?: boolean;
		vorlage?: ExtraSicht;
		vorschlaege: readonly Vorschlag[];
		name: (id: string) => string;
		/** Hat der Mini an dem Tag (JJJJ-MM-TT) „kann nicht“ eingetragen? */
		verhindert?: (miniId: string, tag: string) => boolean;
		onspeichern: (e: ExtraEingabe) => boolean;
	} = $props();

	const uid = $props.id();
	const TRENNER = ' · ';
	const v = untrack(() => vorlage);
	const anhangVorher = v?.extra.anhang?.name;
	const schonBestaetigt = v ? bestaetigte(v.extra).length : 0;

	let art = $state<ExtraArt>(v?.extra.art ?? 'hochzeit');
	let titel = $state(v?.extra.art === 'sonstiges' ? v.termin.titel : '');
	let datum = $state(v?.termin.start.slice(0, 10) ?? '');
	let uhrzeit = $state(v?.termin.start.slice(11, 16) ?? '');
	let ort = $state(v?.termin.ort ?? 'Pfarrkirche');
	let gesucht = $state<number | null>(v?.extra.gesucht ?? 2);
	let notiz = $state(v?.extra.notiz ?? '');
	let behalten = $state(!!anhangVorher);
	// Nur „Entfernen“ beim vorhandenen Anhang setzt das (Review I3).
	let entfernt = $state(false);
	let datei = $state<File | null>(null);
	let gleich = $state<string[]>([]);
	let gesendet = $state(false);
	let abgelehnt = $state(false);

	const heute = jetztLokal().slice(0, 10);

	type Fehler = Partial<
		Record<'titel' | 'datum' | 'uhrzeit' | 'ort' | 'gesucht' | 'datei', string>
	>;
	function pruefe(): Fehler {
		const f: Fehler = {};
		// Wortlaut wie bei Terminen (`pruefeTermin`), wo es eine Entsprechung gibt.
		if (art === 'sonstiges' && !titel.trim()) f.titel = 'Bitte gib einen Titel ein.';
		if (!datum) f.datum = 'Bitte wähle ein Datum.';
		else if (datum < heute) f.datum = 'Das Datum liegt in der Vergangenheit.';
		if (!uhrzeit) f.uhrzeit = 'Bitte gib eine Uhrzeit ein.';
		else if (datum && !f.datum && `${datum}T${uhrzeit}` <= jetztLokal())
			f.uhrzeit = 'Die Uhrzeit liegt in der Vergangenheit.';
		if (!ort.trim()) f.ort = 'Bitte gib einen Ort ein.';
		const n = gesucht ?? 0;
		if (!Number.isInteger(n) || n < 1 || n > EXTRA_GESUCHT_MAX)
			f.gesucht = `Bitte 1 bis ${EXTRA_GESUCHT_MAX} Minis.`;
		else if (n < schonBestaetigt) f.gesucht = `Es sind schon ${schonBestaetigt} Minis bestätigt.`;
		else if (!v && angehakt().length > n) f.gesucht = 'Es sind mehr Minis angehakt als gesucht.';
		const dateiFehler = datei
			? papierDateiFehler({ name: datei.name, typ: typAusDatei(datei), groesse: datei.size })
			: undefined;
		if (dateiFehler) f.datei = dateiFehler;
		return f;
	}
	// Den Dateifehler gleich nach der Wahl zeigen, die übrigen erst nach „Speichern“.
	const fehler = $derived.by(() => {
		const f = pruefe();
		return gesendet ? f : { datei: f.datei };
	});

	/** Ablagefeld: die neue Datei entfernt, gilt wieder der alte Anhang; sonst ist er weg. */
	function entfernen(was: 'datei' | 'vorhanden') {
		if (was === 'datei') behalten = !!anhangVorher && !entfernt;
		else {
			entfernt = true;
			behalten = false;
		}
	}
	// Kurzes Wort für den Chip; das ganze „seltener dran · 3 Dienste“ liest der Bildschirmleser.
	const CHIP: Record<Vergleich, string> = {
		seltener: 'seltener',
		schnitt: 'im Schnitt',
		oefter: 'öfter'
	};

	// Vorschläge ohne Minis, die am gewählten Tag verhindert sind (Review M7).
	const sichtbar = $derived(
		datum ? vorschlaege.filter((x) => !verhindert(x.miniId, datum)) : vorschlaege
	);
	const angehakt = () => gleich.filter((id) => sichtbar.some((x) => x.miniId === id));
	// Höchstens so viele gleich bestätigen, wie gesucht sind.
	const voll = $derived(angehakt().length >= (gesucht ?? 0));

	function eingabe(): ExtraEingabe {
		const n = gesucht ?? 0;
		const e: ExtraEingabe = {
			art,
			start: `${datum}T${uhrzeit}`,
			ort: ort.trim(),
			gesucht: n
		};
		if (art === 'sonstiges') e.titel = titel.trim();
		const text = notiz.trim();
		if (text) e.notiz = text;
		// Ohne Typ vom Browser (HEIC) aus der Endung, wie bei Papier-Erklärungen.
		if (datei) e.anhang = { datei: new File([datei], datei.name, { type: typAusDatei(datei) }) };
		else if (behalten) e.anhang = { behalten: true };
		if (!v) e.gleichBestaetigt = angehakt();
		return e;
	}

	function pruefen(): boolean {
		gesendet = true;
		abgelehnt = false;
		if (Object.keys(pruefe()).length) {
			tick().then(() =>
				document.querySelector<HTMLElement>(`#extra-${uid} [aria-invalid="true"]`)?.focus()
			);
			return false;
		}
		if (onspeichern(eingabe())) return true;
		abgelehnt = true;
		return false;
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung={v ? 'speichern' : 'senden'}
	titel={v ? 'Extra-Dienst bearbeiten' : 'Extra-Dienst eintragen'}
	groesse="gross"
	icon={EXTRA_ICON[art]}
	erklaerung="Die Familien sehen ihn im Reiter „Gesucht“ und können sich melden."
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder" id="extra-{uid}">
		<div class="dialog-spalten">
			<section class="spalte" aria-labelledby="was-{uid}">
				<h3 class="ueberzeile" id="was-{uid}">Was und wann</h3>
				<div class="wahl-liste">
					<span class="legende" id="art-{uid}">Art</span>
					<div class="arten" role="radiogroup" aria-labelledby="art-{uid}">
						{#each EXTRA_ARTEN as a (a.id)}
							<label class="kachel">
								<input type="radio" name="art-{uid}" value={a.id} bind:group={art} />
								<span class="kachel-icon" aria-hidden="true"
									><Icon name={EXTRA_ICON[a.id]} groesse={18} /></span
								>
								<span class="kachel-wort">{a.wort}</span>
							</label>
						{/each}
					</div>
				</div>
				{#if art === 'sonstiges'}
					<Feld id="titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
						{#snippet children(a)}
							<input
								{...a}
								type="text"
								maxlength={grenzen.titel}
								autocomplete="off"
								bind:value={titel}
							/>
						{/snippet}
					</Feld>
				{/if}
				<div class="zwei">
					<Feld id="datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
						{#snippet children(a)}
							<input {...a} type="date" min={heute} bind:value={datum} />
						{/snippet}
					</Feld>
					<Feld id="uhrzeit-{uid}" label="Uhrzeit" pflicht fehler={fehler.uhrzeit}>
						{#snippet children(a)}
							<input {...a} type="time" bind:value={uhrzeit} />
						{/snippet}
					</Feld>
				</div>
				<div class="zwei">
					<Feld id="ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
						{#snippet children(a)}
							<input {...a} type="text" maxlength={grenzen.ort} bind:value={ort} />
						{/snippet}
					</Feld>
					<Feld id="gesucht-{uid}" label="Wie viele Minis?" pflicht fehler={fehler.gesucht}>
						{#snippet children(a)}
							<Stepper
								id={a.id}
								aria-describedby={a['aria-describedby']}
								aria-invalid={a['aria-invalid']}
								bezeichnung="Wie viele Minis?"
								min={1}
								max={EXTRA_GESUCHT_MAX}
								bind:wert={gesucht}
							/>
						{/snippet}
					</Feld>
				</div>
				<Feld
					id="notiz-{uid}"
					label="Notiz"
					hilfe="Wird {EXTRA_LOESCH_TAGE} Tage nach dem Dienst gelöscht{TRENNER}{notiz.length} / {EXTRA_NOTIZ_MAX}"
				>
					{#snippet children(a)}
						<textarea {...a} rows="2" maxlength={EXTRA_NOTIZ_MAX} bind:value={notiz}></textarea>
					{/snippet}
				</Feld>
			</section>
			{#if !geraet.echt || v || sichtbar.length}
				<section class="spalte" aria-labelledby="dazu-{uid}">
					{#if !v && sichtbar.length}
						<h3 class="ueberzeile" id="dazu-{uid}">
							Gleich bestätigen<span class="hoechstens">{TRENNER}höchstens {gesucht ?? 0}</span>
						</h3>
						<fieldset class="wahl-liste" aria-describedby="gleich-hilfe-{uid}">
							<legend class="unsichtbar">Gleich bestätigen</legend>
							<span class="unsichtbar" id="gleich-hilfe-{uid}"
								>{(gesucht ?? 0) === 1
									? 'Höchstens 1 Mini.'
									: `Höchstens ${gesucht ?? 0} Minis.`}</span
							>
							<ul class="vorschlaege">
								{#each sichtbar as x (x.miniId)}
									{@const an = gleich.includes(x.miniId)}
									<li>
										<label class="wahl" class:aus={!an && voll}>
											<input
												type="checkbox"
												value={x.miniId}
												aria-label="{name(x.miniId)}{TRENNER}{vorschlagGrund(x)}"
												disabled={!an && voll}
												bind:group={gleich}
											/>
											<span class="wer"
												><b>{name(x.miniId)}</b><span class="dienste"
													>{TRENNER}{diensteText(x.dienste)}</span
												></span
											>
											<span class="chip {x.vergleich}">{CHIP[x.vergleich]}</span>
										</label>
									</li>
								{/each}
							</ul>
							<span class="hilfe"
								>Wer hier angehakt ist, ist sofort dabei. {familieErfaehrt()} Dort kann sie auch „Geht
								nicht“ sagen.</span
							>
						</fieldset>
					{:else}
						<h3 class="ueberzeile" id="dazu-{uid}">Anhang</h3>
					{/if}
					{#if !geraet.echt}<Ablagefeld
							bezeichnung="Parte oder Anhang"
							hinweis="PDF oder Bild, höchstens 10 MB."
							accept={[...PAPIER_TYPEN, '.heic'].join(',')}
							freiwillig
							bind:datei
							vorhanden={behalten && anhangVorher ? anhangVorher : undefined}
							onentfernen={entfernen}
							fehler={fehler.datei}
						/>{:else if v}
						<Anhaenge
							sammlung="extras"
							ziel={v.termin.id}
							aendern
							erklaerung="Zu sehen für alle Minis und ihre Familien, bis drei Tage nach dem Dienst."
						/>{:else}
						<p class="hilfe">Einen Anhang gibst du nach dem Speichern unter „Bearbeiten“ dazu.</p>
					{/if}
				</section>
			{/if}
		</div>
		{#if abgelehnt}
			<p class="fehler-zusammen" role="alert">Das war nicht möglich.</p>
		{:else if gesendet && Object.values(fehler).some(Boolean)}
			<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
		container-type: inline-size;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.hoechstens {
		font-weight: 400;
		letter-spacing: 0;
		text-transform: none;
		color: var(--text-leise);
	}
	.zwei {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.legende {
		font-weight: 700;
		font-size: 14px;
	}
	/* Die fünf Arten als Kacheln in einer Reihe, in schmalen Spalten 3 + 2. */
	.arten {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 6px;
	}
	@container (max-width: 379px) {
		.arten {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	/* Das echte Radio liegt unsichtbar über der ganzen Kachel (Klick und Tastatur). */
	.kachel {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 52px;
		padding: 6px 2px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		font-size: 12px;
		font-weight: 500;
		text-align: center;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.kachel input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel:has(input:checked) {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
		box-shadow: inset 0 0 0 1px var(--akzent);
		font-weight: 700;
	}
	.kachel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel-icon {
		display: flex;
		color: var(--akzent);
	}
	.kachel-wort {
		max-width: 100%;
		overflow-wrap: anywhere;
	}
	.vorschlaege {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.vorschlaege li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.wahl {
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		font-size: 14px;
		cursor: pointer;
	}
	.wahl input {
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.wahl.aus {
		color: var(--text-leise);
		cursor: default;
	}
	.wer {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.dienste {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.chip {
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		font-size: 11px;
		font-weight: 700;
		white-space: nowrap;
		background: var(--hintergrund);
		color: var(--text-leise);
	}
	.chip.seltener {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.chip.schnitt {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.hilfe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
