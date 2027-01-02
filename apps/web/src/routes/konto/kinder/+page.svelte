<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import ErkennungsFotoKarte from '#lib/components/meinkind/ErkennungsFotoKarte.svelte';
	import FotoZustimmungWahl, {
		type FotoVergleich
	} from '#lib/components/meinkind/FotoZustimmungWahl.svelte';
	import ErlaubnisAbholDialog from '#lib/components/stammblatt/ErlaubnisAbholDialog.svelte';
	import { blattHolen } from '#lib/testraum/stammblatt.ts';
	import KindProtokollFamilie from '#lib/components/protokoll/KindProtokollFamilie.svelte';
	import NotfallkarteFelder from '#lib/components/meinkind/NotfallkarteFelder.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		absageText,
		fotosEntscheiden,
		fotoStandVon,
		karteOeffnen,
		karteSpeichern,
		karteWiderrufen,
		kinderHolen,
		name,
		stammdatenSpeichern,
		type Bestand,
		type EchtesKind
	} from '#lib/testraum/kinder.ts';
	import {
		erkennungsAdresse,
		erkennungSetzen,
		erkennungsfotoLoeschen,
		erkennungsfotoSenden
	} from '#lib/testraum/erkennung.ts';
	import type { Antwort } from '#lib/testraum/konto.ts';
	import { antragZurueckziehen, loeschungBeantragen } from '#lib/testraum/papierkorb.ts';
	import type { FotoSeite, KindErnaehrung, Kontaktperson } from '#lib/verwaltung/modell.ts';
	import { fehlerFokus, kontakteFertig, kontaktFehler } from '#lib/verwaltung/notfallForm.ts';
	import { kindUntertitel } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Kinder am echten Konto (Entscheidung 0011): Daten und Notfallkarte, direkt
	 * vom Server und nur im Speicher dieser Seite. Die Notfallkarte kommt erst
	 * beim Öffnen.
	 */
	let daten = $state<Bestand>();
	let absage = $state('');
	const heute = tagSchluessel(new Date());
	const kinder = $derived(daten?.kinder.filter((k) => k.familie) ?? []);
	const gruppen = (k: EchtesKind) =>
		(daten?.gruppen ?? []).filter((g) => k.gruppen.includes(g.id)).map((g) => g.name);

	async function laden() {
		const e = await kinderHolen();
		if (e.art === 'ok') daten = e.daten;
		absage = absageText(e) ?? '';
	}
	onMount(laden);
	async function fertig(text: string) {
		melden(text);
		await laden();
	}

	let kind = $state<EchtesKind>();

	let datenOffen = $state(false);
	let rufname = $state('');
	let geburtsdatum = $state('');
	let tshirt = $state('');
	function datenOeffnen(k: EchtesKind) {
		kind = k;
		rufname = k.rufname;
		geburtsdatum = k.geburtsdatum ?? '';
		tshirt = k.tshirt;
		datenOffen = true;
	}
	async function datenSenden() {
		if (!kind) return;
		const { id, stand } = kind;
		const e = await stammdatenSpeichern({
			id,
			stand,
			rufname,
			tshirt,
			geburtsdatum: geburtsdatum || null
		});
		if (e.art !== 'ok') {
			// Beim nächsten Öffnen steht der neue Stand da, nie überschreiben wir ihn von selbst.
			if (e.art === 'inzwischen-geaendert') await laden();
			return absageText(e);
		}
		await fertig('Gespeichert.');
	}

	const leer = (): Kontaktperson => ({ name: '', beziehung: '', telefon: '' });
	let karteOffen = $state(false);
	let karteStand = $state(0);
	let kontakte = $state<Kontaktperson[]>([leer(), leer()]);
	let auswahl = $state<AllergenId[]>([]);
	let medikamente = $state('');
	let ernaehrung = $state<KindErnaehrung | ''>('');
	let hinweis = $state('');
	let einwilligung = $state(false);
	let versucht = $state(false);
	const fehler = $derived(versucht ? kontaktFehler(kontakte) : []);
	const einwilligungFehlt = $derived(versucht && !einwilligung);
	let beschaeftigt = $state(false);

	async function karteZeigen(k: EchtesKind) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await karteOeffnen(k.id);
		beschaeftigt = false;
		if (e.art !== 'ok') {
			melden(absageText(e)!);
			return;
		}
		const n = e.daten.karte;
		kind = k;
		karteStand = e.daten.stand;
		kontakte = [n?.kontakte[0] ?? leer(), n?.kontakte[1] ?? leer()];
		auswahl = n?.allergene ?? [];
		medikamente = n?.medikamente ?? '';
		ernaehrung = n?.ernaehrung ?? '';
		hinweis = n?.hinweis ?? '';
		einwilligung = !!n;
		versucht = false;
		karteOffen = true;
	}
	function kartePruefen() {
		versucht = true;
		return !kind || (!fehlerFokus(kontaktFehler(kontakte), kind.id) && einwilligung);
	}
	async function karteSenden() {
		if (!kind) return;
		const e = await karteSpeichern({
			id: kind.id,
			stand: karteStand,
			karte: {
				kontakte: kontakteFertig(kontakte),
				allergene: allergene.map((a) => a.id).filter((id) => auswahl.includes(id)),
				medikamente: medikamente.trim(),
				ernaehrung,
				hinweis: hinweis.trim()
			}
		});
		if (e.art !== 'ok') return absageText(e);
		await fertig('Notfallkarte gespeichert.');
	}

	/* Foto-Zustimmung: Jede Seite entscheidet nur für sich. */
	let fotosOffen = $state(false);
	let fotosJa = $state(false);
	let fotosAnmerkung = $state('');
	const fotoWer = $derived(kind?.fotos.seite ?? 'eltern');
	const darfFotos = (k: EchtesKind) => !!k.fotos.seite && k.fotos.zaehlt.includes(k.fotos.seite);
	const FOTO_TEXT = { ja: 'Erlaubt', nein: 'Keine Fotos', offen: 'Noch offen' } as const;
	function fotosOeffnen(k: EchtesKind) {
		kind = k;
		const meine = k.fotos.seite && k.fotos.seiten[k.fotos.seite];
		fotosJa = meine?.zugestimmt ?? false;
		fotosAnmerkung = meine?.anmerkung ?? '';
		fotosOffen = true;
	}
	/** Zwischen 14 und 17 zählen beide. */
	const fotoVergleich = $derived.by((): FotoVergleich | undefined => {
		if (!kind || kind.fotos.zaehlt.length < 2) return undefined;
		const stand = (s: 'eltern' | 'selbst') => {
			const ja = s === fotoWer ? fotosJa : kind?.fotos.seiten[s]?.zugestimmt;
			return ja === undefined ? 'offen' : ja ? 'ja' : 'nein';
		};
		const eltern = stand('eltern');
		const selbst = stand('selbst');
		const gilt = eltern === 'ja' && selbst === 'ja';
		return {
			kind: selbst,
			eltern,
			gilt,
			text: gilt
				? 'Beide haben zugestimmt, die Zustimmung gilt.'
				: 'Die Zustimmung gilt erst, wenn beide zustimmen.'
		};
	});
	async function fotosSenden() {
		if (!kind) return;
		const e = await fotosEntscheiden(kind.id, fotosJa, fotosJa ? fotosAnmerkung.trim() : '');
		if (e.art === 'inzwischen-geaendert')
			return 'Der Text zur Zustimmung ist neu. Lade die Seite neu und lies ihn bitte noch einmal.';
		if (e.art !== 'ok') return absageText(e);
		await fertig('Gespeichert.');
	}

	/* Foto zum Erkennen (Entscheidung 0037). Ist es ausgeschaltet, lässt sich nur noch widerrufen. */
	const hatErkennung = (k: EchtesKind, s: FotoSeite | undefined) =>
		!!s && !!k.erkennungSeiten?.includes(s);
	const erkennungSeite = (k: EchtesKind) =>
		k.status === 'aktiv' && darfFotos(k) && (daten?.erkennung || hatErkennung(k, k.fotos.seite));
	async function erkennungTun(was: Promise<Antwort<unknown>>) {
		const e = await was;
		await laden();
		return absageText(e);
	}

	/* Löschung verlangen (Entscheidung 0034): Die Verwaltung bestätigt, erst dann ist alles weg. */
	let loeschenOffen = $state(false);
	const tag = (ms: number) => new Date(ms).toLocaleDateString('de-AT');
	async function loeschenSenden() {
		if (!kind) return;
		const e = await loeschungBeantragen(kind.id);
		if (e.art !== 'ok') return absageText(e);
		await fertig('Löschung beantragt.');
	}
	async function loeschenZurueck(k: EchtesKind) {
		const e = await antragZurueckziehen(k.id);
		if (e.art === 'ok') return fertig('Antrag zurückgezogen.');
		melden(absageText(e)!);
		await laden();
	}

	/** Dessen freigegebenes Protokoll gerade offen ist. */
	let protokollVon = $state('');
	async function protokollZeigen(k: EchtesKind) {
		protokollVon = protokollVon === k.id ? '' : k.id;
		await tick();
		document.getElementById(`protokoll-${k.id}`)?.focus();
	}

	/* Erlaubnisse und Abholung (Entscheidung 0040). */
	let blattDialog = $state<ErlaubnisAbholDialog>();
	async function blattZeigen(k: EchtesKind) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await blattHolen(k.id);
		beschaeftigt = false;
		if (e.art === 'ok') blattDialog?.oeffnen(k, e.daten, e.daten.abholung ?? []);
		else melden(absageText(e)!);
	}

	const beantragt = (k: EchtesKind) => !!k.loeschantrag && !k.loeschantrag.abgelehntAm;
	/** Was man selten braucht, liegt im Menü neben dem Namen. */
	const menue = (k: EchtesKind) => [
		...(k.protokoll
			? [
					{
						text: protokollVon === k.id ? 'Protokoll schließen' : 'Protokoll ansehen',
						aktion: () => void protokollZeigen(k)
					}
				]
			: []),
		...(k.karte
			? [
					{
						text: 'Einwilligung widerrufen…',
						gefahr: true,
						aktion: () => {
							kind = k;
							widerrufOffen = true;
						}
					}
				]
			: []),
		...(beantragt(k)
			? []
			: [
					{
						text: 'Löschung beantragen…',
						gefahr: true,
						aktion: () => {
							kind = k;
							loeschenOffen = true;
						}
					}
				])
	];

	let widerrufOffen = $state(false);
	async function widerrufen() {
		if (!kind) return;
		const e = await karteWiderrufen(kind.id);
		if (e.art !== 'ok') return absageText(e);
		await fertig('Einwilligung widerrufen. Die Notfallkarte ist gelöscht.');
	}
</script>

{#snippet kachel(
	k: EchtesKind,
	icon: IconName,
	titel: string,
	stand: string,
	/** Mit Marke: erledigt oder noch offen. */
	fertigIst: boolean | undefined,
	aktion: (() => void) | undefined
)}
	<svelte:element
		this={aktion ? 'button' : 'div'}
		type={aktion ? 'button' : undefined}
		role={aktion ? undefined : 'group'}
		class="kachel"
		disabled={aktion ? beschaeftigt : undefined}
		onclick={aktion}
	>
		<Icon name={icon} groesse={22} />
		<span class="inhalt">
			<strong>{titel}<span class="unsichtbar"> von {k.vorname}:</span></strong>
			<span
				class:marke={fertigIst !== undefined}
				class:offen={fertigIst === false}
				class:leise={fertigIst === undefined}>{stand}</span
			>
		</span>
		{#if aktion}<Icon name="chevron-right" groesse={18} />{/if}
	</svelte:element>
{/snippet}

<svelte:head><title>Daten und Notfallkarte · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve(sitzung.angemeldet ? '/konto' : '/einloggen')}
	text={sitzung.angemeldet ? 'Konto & Sicherheit' : 'Dein Konto'}
/>
<SeitenKopf
	titel="Daten und Notfallkarte"
	untertitel="Alle, die mit deinem Konto verbunden sind."
/>

<div class="seite">
	{#if absage}
		<div class="karte">
			<p role="alert">{absage}</p>
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		</div>
	{/if}
	{#if daten}
		{#if !geraet.echt}
			<InfoBox
				>Noch läuft alles zum Testen. Trag bitte nur erfundene Personen und Daten ein.</InfoBox
			>
		{/if}
		{#each kinder as k (k.id)}
			<section class="karte" aria-labelledby="kind-{k.id}">
				<div class="kopf">
					<div>
						<h2 id="kind-{k.id}">{name(k)}</h2>
						<p class="leise">{kindUntertitel(k.geburtsdatum ?? undefined, heute, gruppen(k))}</p>
					</div>
					{#if menue(k).length}<MehrMenue bezeichnung={k.vorname} eintraege={menue(k)} />{/if}
				</div>
				{#if k.status === 'gesperrt'}
					<p class="marke offen">Nicht mehr dabei</p>
				{/if}
				<div class="kacheln">
					{@render kachel(
						k,
						'id-card',
						'Daten',
						[k.rufname && `„${k.rufname}“`, k.tshirt ? `T-Shirt ${k.tshirt}` : 'T-Shirt offen']
							.filter(Boolean)
							.join(' · '),
						undefined,
						() => datenOeffnen(k)
					)}
					{@render kachel(
						k,
						'heart-pulse',
						'Notfallkarte',
						k.karte ? 'Ausgefüllt' : 'Fehlt',
						k.karte,
						() => void karteZeigen(k)
					)}
					{@render kachel(
						k,
						'user-round-check',
						'Erlaubnisse, Abholung',
						k.blatt ? 'Ausgefüllt' : 'Noch offen',
						!!k.blatt,
						() => void blattZeigen(k)
					)}
					{@render kachel(
						k,
						'camera',
						'Fotos',
						FOTO_TEXT[fotoStandVon(k.fotos)],
						fotoStandVon(k.fotos) === 'ja',
						darfFotos(k) ? () => fotosOeffnen(k) : undefined
					)}
				</div>
				{#if k.loeschantrag?.abgelehntAm}
					<InfoBox art="fehlt" titel="Löschung abgelehnt">
						Dein Antrag vom {tag(k.loeschantrag.am)} wurde nicht umgesetzt. Begründung: „{k
							.loeschantrag.begruendung}“ Bei Fragen melde dich bei der Jungschar-Leitung. Du kannst
						dich auch bei der Datenschutzbehörde beschweren oder gerichtlich dagegen vorgehen.
					</InfoBox>
				{:else if k.loeschantrag}
					<InfoBox titel="Löschung beantragt">
						Am {tag(k.loeschantrag.am)}. Die Verantwortlichen erledigen das innerhalb eines Monats.
						Bis dahin bleibt alles, wie es ist.
					</InfoBox>
				{/if}
				{#if beantragt(k)}
					<Knopf
						aria-label="Löschantrag zurückziehen: {k.vorname}"
						onclick={() => void loeschenZurueck(k)}>Löschantrag zurückziehen</Knopf
					>
				{/if}
				{#if erkennungSeite(k)}
					<section class="abschnitt" aria-labelledby="erkennung-{k.id}">
						<h3 id="erkennung-{k.id}">Foto zum Erkennen</h3>
						<ErkennungsFotoKarte
							vorname={k.vorname}
							istSelbst={k.fotos.seite === 'selbst'}
							beide={k.fotos.zaehlt.length === 2}
							eingeschaltet={hatErkennung(k, k.fotos.seite)}
							andereAn={hatErkennung(k, k.fotos.seite === 'selbst' ? 'eltern' : 'selbst')}
							wirksam={!!daten.erkennung && k.fotos.zaehlt.every((s) => hatErkennung(k, s))}
							foto={erkennungsAdresse(k)}
							onschalten={(an) => erkennungTun(erkennungSetzen(k.id, an))}
							onfoto={(bild) => erkennungTun(erkennungsfotoSenden(k.id, bild))}
							onloeschen={() => erkennungTun(erkennungsfotoLoeschen(k.id))}
						/>
					</section>
				{/if}
				{#if k.protokoll && protokollVon === k.id}
					<section
						class="abschnitt"
						id="protokoll-{k.id}"
						tabindex="-1"
						aria-labelledby="protokoll-titel-{k.id}"
					>
						<h3 id="protokoll-titel-{k.id}">Protokoll</h3>
						<KindProtokollFamilie kindId={k.id} />
					</section>
				{/if}
			</section>
		{:else}
			<Leer
				titel="Noch niemand verbunden."
				text="Mit einer Einladung oder dem Gruppen-Code eurer Jungschar erscheint dein Kind hier."
			/>
		{/each}
	{:else if !absage}
		<Ladegeruest karten={2} />
	{/if}
</div>

<Bestaetigung
	bind:offen={datenOffen}
	titel="Daten von {kind?.vorname}"
	bestaetigenText="Speichern"
	absenden={datenSenden}
>
	<div class="formular">
		<Feld id="k-rufname" label="Rufname" hilfe="Wenn alle einen anderen Namen verwenden.">
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" maxlength="40" bind:value={rufname} />
			{/snippet}
		</Feld>
		<Feld
			id="k-datum"
			label="Geburtsdatum"
			hilfe={kind?.datumFest ? 'Das ändern deine Eltern.' : undefined}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="date"
					max={heute}
					disabled={kind?.datumFest}
					bind:value={geburtsdatum}
				/>
			{/snippet}
		</Feld>
		<Feld id="k-tshirt" label="T-Shirt-Größe" hilfe="z. B. 128 oder S">
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" maxlength="10" bind:value={tshirt} />
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={karteOffen}
	titel="Notfallkarte von {kind?.vorname}"
	bestaetigenText="Speichern"
	pruefen={kartePruefen}
	absenden={karteSenden}
>
	<div class="formular">
		<NotfallkarteFelder
			id={kind?.id ?? ''}
			{fehler}
			bind:kontakte
			bind:auswahl
			bind:medikamente
			bind:ernaehrung
		/>
		<Feld id="k-hinweis" label="Hinweis" hilfe="Was die Leitung im Notfall noch wissen soll.">
			{#snippet children(a)}
				<textarea {...a} rows="2" maxlength="200" bind:value={hinweis}></textarea>
			{/snippet}
		</Feld>
		{#if karteStand === 0}
			<label class="haken">
				<input
					type="checkbox"
					aria-invalid={einwilligungFehlt ? 'true' : undefined}
					aria-describedby={einwilligungFehlt ? 'k-einwilligung-fehler' : undefined}
					bind:checked={einwilligung}
				/>
				<span
					>Ich willige ein, dass diese Gesundheitsdaten für den Notfall gespeichert werden und dass
					die Leitung Allergien, Ernährung und Hinweise fürs Essen bei Aktionen verwendet, zu denen
					ich anmelde. Das kann ich jederzeit widerrufen. <a
						href={resolve('/datenschutz')}
						target="_blank">Datenschutz</a
					></span
				>
			</label>
			{#if einwilligungFehlt}<p class="fehler" id="k-einwilligung-fehler">
					Ohne deine Einwilligung wird nichts gespeichert.
				</p>{/if}
		{/if}
	</div>
</Bestaetigung>

<ErlaubnisAbholDialog bind:this={blattDialog} onfertig={() => fertig('Gespeichert.')} />

<Bestaetigung
	bind:offen={fotosOffen}
	groesse="mittel"
	titel="Fotos von {fotoWer === 'selbst' ? 'dir' : kind?.vorname}"
	bestaetigenText="Speichern"
	absenden={fotosSenden}
>
	{#if kind}
		<FotoZustimmungWahl
			bind:zugestimmt={fotosJa}
			bind:anmerkung={fotosAnmerkung}
			wer={fotoWer}
			vorname={kind.vorname}
			vergleich={fotoVergleich}
		/>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Löschung beantragen?"
	bestaetigenText="Löschung beantragen"
	gefaehrlich
	absenden={loeschenSenden}
>
	Alle Daten von {kind?.vorname} werden gelöscht, sobald die Verantwortlichen den Antrag bestätigen, spätestens
	innerhalb eines Monats. Bis dahin kannst du ihn zurückziehen.
</Bestaetigung>

<Bestaetigung
	bind:offen={widerrufOffen}
	titel="Einwilligung widerrufen?"
	bestaetigenText="Widerrufen und löschen"
	gefaehrlich
	absenden={widerrufen}
>
	Die Notfallkarte von {kind?.vorname} wird sofort gelöscht. Das lässt sich nicht rückgängig machen.
</Bestaetigung>

<style>
	.abschnitt {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.abschnitt h3 {
		margin: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.seite {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 720px;
	}
	.karte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-width: 0;
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-2);
		width: 100%;
	}
	.kopf > div {
		min-width: 0;
	}
	.kacheln {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr));
		gap: var(--abstand-2);
		width: 100%;
	}
	.kachel {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	button.kachel {
		cursor: pointer;
	}
	button.kachel:hover {
		border-color: var(--akzent);
	}
	.inhalt {
		flex: 1;
		display: grid;
		justify-items: start;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	@media (max-width: 479px) {
		.inhalt {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: var(--abstand-1) var(--abstand-2);
		}
		.kachel {
			min-height: 52px;
		}
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.offen {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.haken {
		display: flex;
		gap: var(--abstand-2);
		align-items: flex-start;
		line-height: 1.5;
	}
	.haken input {
		flex: none;
		width: 22px;
		height: 22px;
		margin: 1px 0 0;
		accent-color: var(--akzent);
	}
</style>
