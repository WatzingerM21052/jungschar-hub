<script lang="ts">
	import {
		AKTION_GRENZEN as G,
		aktionAlsEingabe,
		aktionAlsVorlage,
		aktionAusEingabe,
		leereAktion,
		schlussVorschlaege,
		type AktionEingabe
	} from '#lib/aktionEingabe.ts';
	import { schlussText, uhrzeitText, zeitraumText } from '#lib/aktionDatum.ts';
	import {
		angefangenMerken,
		angefangenVergessen,
		angefangenes,
		type Angefangen
	} from '#lib/angefangen.ts';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import Teil from '#lib/components/formular/Teil.svelte';
	import { aktionPruefen, aktionSpeichern } from '#lib/demo/aktionPflege.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { ORT_VORSCHLAEGE, gueltigesDatum, hatFehler } from '#lib/eingaben.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { aktionsVorlagen } from '#lib/bilder.ts';
	import { SchrittLauf } from '#lib/schritte.svelte.ts';
	import AblaufFelder from './AblaufFelder.svelte';
	import AktionEintrag from './AktionEintrag.svelte';
	import AktionStart from './AktionStart.svelte';

	/*
	 * Aktion anlegen oder bearbeiten, in fünf Teilen (30.12., Variante A). Beim
	 * Anlegen fragt der Dialog zuerst, womit man beginnt: Angefangenes, leer oder
	 * eine frühere Aktion. Zuletzt kommt die Vorschau mit der echten Karte.
	 */
	let {
		offen = $bindable(false),
		aktion,
		ongespeichert
	}: {
		offen?: boolean;
		/** Vorhanden: bearbeiten, sonst neu anlegen. */
		aktion?: AktionDetail;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	let form = $state<AktionEingabe>(leereAktion());
	/** Startwahl vor dem ersten Teil, nur beim Anlegen. */
	let start = $state(false);
	let vorhanden = $state.raw<Angefangen<AktionEingabe> | null>(null);
	/** Titel der früheren Aktion, aus der die Werte stammen. */
	let vorlage = $state('');
	let vorlageTage = 0;
	/** So sah das Formular am Anfang aus: Ohne Änderung gibt es nichts zu merken. */
	let ausgang = '';
	let gemerkt = false;
	let verwerfenOffen = $state(false);

	const heute = $derived(tagSchluessel(demoJetzt()));
	const zeitspanne = $derived({
		beginn: `${form.vonTag}T${form.vonZeit}`,
		ende: `${form.bisTag}T${form.bisZeit}`
	});
	const datumDa = $derived(gueltigesDatum(form.vonTag) && gueltigesDatum(form.bisTag));
	const vorschlaege = $derived(schlussVorschlaege(form.vonTag, heute));
	const mitbringZahl = $derived(form.mitbringen.split('\n').filter((m) => m.trim()).length);
	const punkteZahl = $derived(form.ablauf.filter((p) => p.was.trim()).length);

	const lauf = new SchrittLauf<AktionEingabe>({
		teile: () => [
			{
				id: 'was',
				titel: 'Worum es geht',
				felder: ['titel', 'kurz', 'beschreibung'],
				info: form.titel.trim()
			},
			{
				id: 'wann',
				titel: 'Wann und wo',
				felder: ['art', 'vonTag', 'vonZeit', 'bisTag', 'bisZeit', 'ort'],
				info: [datumDa ? zeitraumText(zeitspanne) : '', form.ort.trim()].filter(Boolean).join(' · ')
			},
			{
				id: 'wer',
				titel: 'Wer mitkann',
				felder: ['anmeldeschluss', 'plaetze', 'fuer', 'alterVon', 'alterBis', 'kosten'],
				info: [
					form.plaetze ? mehrzahl(form.plaetze, 'Platz', 'Plätze') : '',
					gueltigesDatum(form.anmeldeschluss) ? `bis ${schlussText(form)}` : ''
				]
					.filter(Boolean)
					.join(' · ')
			},
			{
				id: 'bild',
				titel: 'Bild und Ablauf',
				felder: ['motiv', 'mitbringen', 'ablauf'],
				freiwillig: true,
				info: [
					mitbringZahl ? `${mitbringZahl} zum Mitbringen` : '',
					punkteZahl ? `${punkteZahl} im Ablauf` : ''
				]
					.filter(Boolean)
					.join(' · ')
			},
			{ id: 'vorschau', titel: 'Vorschau' }
		],
		pruefe: () => aktionPruefen(form, aktion?.id),
		frei: () => !!aktion
	});
	const fehler = $derived(lauf.fehler);

	/** Die Aktion, wie sie danach dasteht; `null`, solange etwas fehlt. */
	const vorschau = $derived<AktionDetail | null>(
		hatFehler(aktionPruefen(form, aktion?.id))
			? null
			: {
					...aktionAusEingabe(form),
					id: aktion?.id ?? 'vorschau',
					angemeldet: aktion?.angemeldet ?? 0,
					ausgeschrieben: aktion?.ausgeschrieben ?? ''
				}
	);
	const fruehere = $derived(
		aktion ? [] : [...alleAktionen()].sort((a, b) => b.beginn.localeCompare(a.beginn))
	);

	function beginnen(werte: AktionEingabe, teil?: string) {
		form = werte;
		ausgang = JSON.stringify(werte);
		gemerkt = false;
		start = false;
		lauf.beginne(teil);
	}
	function weitermachen() {
		if (!vorhanden) return;
		beginnen(vorhanden.werte, vorhanden.schritt);
		// Schon gemerkt: Auch ohne neue Eingabe bleibt es beim Schließen erhalten.
		ausgang = JSON.stringify(leereAktion());
	}
	function vonFrueher(a: AktionDetail) {
		const { eingabe, tage } = aktionAlsVorlage(a);
		vorlage = a.titel;
		vorlageTage = tage;
		beginnen(eingabe);
	}

	// Beim Öffnen mit den Werten der Aktion (oder leer) füllen.
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			vorlage = '';
			vorlageTage = 0;
			beginnen(aktion ? aktionAlsEingabe(aktion) : leereAktion());
			vorhanden = aktion ? null : angefangenes('aktion', demo.ichId, leereAktion());
			start = !aktion && (!!vorhanden || fruehere.length > 0);
		}
		warOffen = offen;
	});

	const geaendert = () => JSON.stringify(form) !== ausgang;
	// Beim Anlegen jede Eingabe gleich am Gerät merken.
	$effect(() => {
		if (!offen || aktion || start) return;
		const teil = lauf.aktiv.id;
		if (geaendert()) gemerkt = angefangenMerken('aktion', demo.ichId, teil, form);
	});
	function vorSchliessen(): boolean {
		if (start || !geaendert() || (!aktion && gemerkt)) return true;
		verwerfenOffen = true;
		return false;
	}

	/** Das Ende folgt dem Beginn, solange es leer ist oder davor läge. */
	function beginnGewaehlt() {
		if (!gueltigesDatum(form.vonTag) || form.vonTag < '2000') return;
		if (!form.bisTag || form.bisTag < form.vonTag) form.bisTag = tagPlus(form.vonTag, vorlageTage);
	}
	function speichern() {
		const id = aktionSpeichern(form, aktion?.id);
		if (!id) {
			melden('Das war nicht möglich.');
			return;
		}
		if (!aktion) angefangenVergessen('aktion', demo.ichId);
		melden(
			aktion
				? 'Aktion gespeichert.'
				: `„${form.titel.trim()}“ steht jetzt bei den Aktionen und im Kalender.`
		);
		ongespeichert?.(id);
	}
</script>

{#snippet zeitpunkt(
	name: string,
	tag: 'vonTag' | 'bisTag',
	zeit: 'vonZeit' | 'bisZeit',
	nachTag?: () => void
)}
	<div class="zeitpunkt">
		<Feld id="ak-{tag}-{uid}" label={name} pflicht fehler={fehler[tag]}>
			{#snippet children(a)}
				<input
					{...a}
					type="date"
					min={tag === 'bisTag' ? form.vonTag : undefined}
					bind:value={form[tag]}
					onchange={nachTag}
				/>
			{/snippet}
		</Feld>
		<Feld id="ak-{zeit}-{uid}" label="Uhrzeit" pflicht fehler={fehler[zeit]}>
			{#snippet children(a)}
				<input {...a} type="time" bind:value={form[zeit]} />
			{/snippet}
		</Feld>
	</div>
{/snippet}

<Bestaetigung
	bind:offen
	groesse={start ? 'mittel' : 'gross'}
	icon="aktionen"
	titel={aktion ? 'Aktion bearbeiten' : 'Neue Aktion'}
	erklaerung={start ? 'Womit möchtest du beginnen?' : undefined}
	bestaetigenText={aktion ? 'Speichern' : 'Anlegen'}
	rueckmeldung={start ? undefined : 'speichern'}
	schritte={start ? undefined : lauf}
	knoepfe={!start}
	pruefen={() => lauf.allesDa()}
	{vorSchliessen}
	onschliessen={() => {
		if (!aktion && !start && gemerkt)
			melden('Deine Eingaben bleiben auf diesem Gerät. Du kannst später weitermachen.');
	}}
	onbestaetigen={speichern}
>
	{#if start}
		<AktionStart
			angefangen={vorhanden && {
				titel: vorhanden.werte.titel.trim(),
				zeit: vorhanden.zeit
			}}
			{fruehere}
			onweiter={weitermachen}
			onleer={() => beginnen(leereAktion())}
			onfrueher={vonFrueher}
		/>
	{:else}
		<Teil {lauf} id="was">
			{#if vorlage}
				<p class="hinweis">
					Übernommen von „{vorlage}“. Die Termine wählst du neu, und schau auch Name und Ablauf
					durch.
				</p>
			{/if}
			<Feld id="ak-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={G.titel}
						autocomplete="off"
						placeholder="z. B. Badetag am See"
						bind:value={form.titel}
					/>
				{/snippet}
			</Feld>
			<Feld
				id="ak-kurz-{uid}"
				label="In einem Satz"
				hilfe="Steht auf der Karte · {form.kurz.length} / {G.kurz}"
				zaehler={{ laenge: form.kurz.length, max: G.kurz }}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={G.kurz}
						autocomplete="off"
						placeholder="z. B. Schwimmen, Spiele und Grillen"
						bind:value={form.kurz}
					/>
				{/snippet}
			</Feld>
			<Feld id="ak-beschreibung-{uid}" label="Beschreibung" pflicht fehler={fehler.beschreibung}>
				{#snippet children(a)}
					<textarea {...a} rows="6" maxlength={G.beschreibung} bind:value={form.beschreibung}
					></textarea>
				{/snippet}
			</Feld>
		</Teil>
		<Teil {lauf} id="wann">
			<KachelWahl
				bezeichnung="Art"
				bind:wert={form.art}
				optionen={[
					{ wert: 'aktion', text: 'Ausflug oder Fest', icon: 'tree-pine' },
					{ wert: 'lager', text: 'Lager', icon: 'aktionen' }
				]}
			/>
			{@render zeitpunkt('Beginn', 'vonTag', 'vonZeit', beginnGewaehlt)}
			{@render zeitpunkt('Ende', 'bisTag', 'bisZeit')}
			<Feld id="ak-ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
				{#snippet children(a)}
					<Auswahlfeld
						{...a}
						vorschlaege={ORT_VORSCHLAEGE}
						listeName="Orte"
						maxlength={G.ort}
						bind:wert={form.ort}
					/>
				{/snippet}
			</Feld>
		</Teil>
		<Teil {lauf} id="wer">
			<Feld
				id="ak-schluss-{uid}"
				label="Anmeldung möglich bis"
				pflicht
				fehler={fehler.anmeldeschluss}
			>
				{#snippet children(a)}
					<input {...a} type="date" max={form.vonTag} bind:value={form.anmeldeschluss} />
				{/snippet}
			</Feld>
			{#if vorschlaege.length}
				<div class="vorschlaege" role="group" aria-label="Anmeldeschluss vorschlagen">
					{#each vorschlaege as v (v.tag)}
						<button
							type="button"
							aria-pressed={form.anmeldeschluss === v.tag}
							onclick={() => (form.anmeldeschluss = v.tag)}>{v.text}</button
						>
					{/each}
				</div>
			{/if}
			<Feld id="ak-plaetze-{uid}" label="Plätze" pflicht fehler={fehler.plaetze}>
				{#snippet children(a)}
					<Stepper {...a} bezeichnung="Plätze" min={1} max={G.plaetze} bind:wert={form.plaetze} />
				{/snippet}
			</Feld>
			<Feld id="ak-fuer-{uid}" label="Für wen">
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={G.fuer}
						autocomplete="off"
						placeholder="z. B. Kinder ab 8 Jahren"
						bind:value={form.fuer}
					/>
				{/snippet}
			</Feld>
			{#if form.art === 'lager'}
				<fieldset class="reihe">
					<legend>Alter der Kinder</legend>
					<div class="reihe-felder">
						<label class="unsichtbar" for="ak-von-{uid}">Alter von</label>
						<Stepper
							id="ak-von-{uid}"
							bezeichnung="Alter von"
							min={3}
							max={99}
							bind:wert={form.alterVon}
						/>
						<span aria-hidden="true">bis</span>
						<label class="unsichtbar" for="ak-bis-{uid}">Alter bis</label>
						<Stepper
							id="ak-bis-{uid}"
							bezeichnung="Alter bis"
							min={3}
							max={99}
							bind:wert={form.alterBis}
						/>
						<span aria-hidden="true">Jahre</span>
					</div>
				</fieldset>
			{/if}
			<Feld id="ak-kosten-{uid}" label="Kosten">
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={G.kosten}
						autocomplete="off"
						placeholder="z. B. 12 € für Eintritt und Bus"
						bind:value={form.kosten}
					/>
				{/snippet}
			</Feld>
		</Teil>
		<Teil {lauf} id="bild">
			<div class="block">
				<h4>Titelbild</h4>
				<BildAuswahl bind:wert={form.motiv} vorlagen={aktionsVorlagen()} bezeichnung="Titelbild" />
			</div>
			<Feld id="ak-mitbringen-{uid}" label="Was die Kinder brauchen" hilfe="Eine Sache je Zeile.">
				{#snippet children(a)}
					<textarea
						{...a}
						rows="4"
						maxlength={G.mitbringen}
						placeholder="z. B. Badesachen"
						bind:value={form.mitbringen}></textarea>
				{/snippet}
			</Feld>
			<div class="block">
				<h4>Ablauf <span class="freiwillig">(freiwillig)</span></h4>
				<AblaufFelder bind:punkte={form.ablauf} />
			</div>
		</Teil>
		<Teil {lauf} id="vorschau">
			{#if vorschau}
				<p class="leise">So sehen es die Familien.</p>
				<!-- Nur zum Anschauen: Die Karte ist sonst ein Link. -->
				<div inert><AktionEintrag aktion={vorschau} {heute} /></div>
				<dl>
					<div>
						<dt>Wann</dt>
						<dd>{zeitraumText(vorschau)}<br />{uhrzeitText(vorschau)}</dd>
					</div>
					<div>
						<dt>Beschreibung</dt>
						<dd class="absatz">{vorschau.beschreibung}</dd>
					</div>
					{#if vorschau.kosten}
						<div>
							<dt>Kosten</dt>
							<dd>{vorschau.kosten}</dd>
						</div>
					{/if}
					{#if vorschau.mitbringen.length}
						<div>
							<dt>Mitbringen</dt>
							<dd>{vorschau.mitbringen.join(', ')}</dd>
						</div>
					{/if}
					{#if vorschau.ablauf.length}
						<div>
							<dt>Ablauf</dt>
							<dd>
								{#each vorschau.ablauf as p, i (i)}<div>
										{#if p.wann}<b>{p.wann}</b>
										{/if}{p.was}
									</div>{/each}
							</dd>
						</div>
					{/if}
				</dl>
			{:else}
				<p class="hinweis">Die Vorschau kommt, sobald alles Nötige ausgefüllt ist.</p>
			{/if}
		</Teil>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={verwerfenOffen}
	titel={aktion ? 'Änderungen verwerfen?' : 'Eingaben verwerfen?'}
	abbrechenText="Weiter bearbeiten"
	bestaetigenText="Verwerfen"
	gefaehrlich
	onbestaetigen={() => (offen = false)}
>
	{aktion
		? 'Du hast etwas geändert und noch nicht gespeichert.'
		: 'Dieses Gerät kann sich angefangene Eingaben gerade nicht merken.'}
</Bestaetigung>

<style>
	.hinweis {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	h4 {
		margin: 0;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.vorschlaege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.vorschlaege button {
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.vorschlaege button:hover {
		border-color: var(--akzent);
	}
	.vorschlaege button[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	dl {
		display: grid;
		gap: var(--abstand-3);
		margin: 0;
	}
	dt {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	dd {
		margin: 0;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.absatz {
		white-space: pre-line;
	}
	.freiwillig {
		font-weight: 400;
		color: var(--text-leise);
	}
	textarea {
		resize: vertical;
	}
	.zeitpunkt {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 7.5rem);
		gap: var(--abstand-2);
		align-items: start;
	}
	.reihe {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.reihe legend {
		margin-bottom: var(--abstand-1);
		padding: 0;
		font-size: 14px;
		font-weight: 700;
	}
	.reihe-felder {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text-leise);
		font-size: 14px;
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
