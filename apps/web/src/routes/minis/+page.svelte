<script lang="ts">
	import { MINI_GELOESCHT, MINI_GELOESCHT_NAME } from '#lib/demo/minisLoeschen.svelte.ts';
	import { resolve } from '$app/paths';
	import { afterNavigate, goto, replaceState } from '$app/navigation';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import BitteAntworten from '#lib/components/minis/BitteAntworten.svelte';
	import DienstKarte from '#lib/components/minis/DienstKarte.svelte';
	import GesuchtHinweis from '#lib/components/minis/GesuchtHinweis.svelte';
	import MeineMinis, {
		type MeinMini,
		type MehrEintrag,
		type MiniChip
	} from '#lib/components/minis/MeineMinis.svelte';
	import GewandDialog from '#lib/components/minis/GewandDialog.svelte';
	import FerienAbfrageDialog from '#lib/components/minis/FerienAbfrageDialog.svelte';
	import AbschiedDialog from '#lib/components/minis/AbschiedDialog.svelte';
	import VorDemDienst from '#lib/components/minis/VorDemDienst.svelte';
	import ZeitraeumeDialog from '#lib/components/minis/ZeitraeumeDialog.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import ExtraKarte from '#lib/components/minis/extras/ExtraKarte.svelte';
	import WerWarDa from '#lib/components/minis/WerWarDa.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import MinisKopf from '#lib/components/minis/MinisKopf.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import { kontextZeile } from '#lib/tageszeit.ts';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import { istElternKonto, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import {
		gottesdienstKommend,
		wocheOffen,
		wochenDerMinis,
		wochenZeitraumLang,
		type PlanGottesdienst
	} from '#lib/demo/minis.ts';
	import {
		alleGottesdienste,
		alleMinisMitEhemaligen,
		ersatzVorschau,
		istMeinMini,
		jetztLokal,
		planZeitraeume,
		kannNichtMelden,
		meldungZurueckziehen,
		uebernahmeZurueckziehen,
		vertretungUebernehmen,
		zeitraumLoeschen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		abhakenFuer,
		anwesenheitSpeichern,
		meineAbhakbaren,
		meineMiniZahlen,
		teamDerWoche,
		type Abhaken
	} from '#lib/demo/minisAnwesenheit.svelte.ts';
	import {
		bestaetigteExtrasIm,
		darfIchMelden,
		darfPassen,
		extraGehtNicht,
		extraMelden,
		extraPasst,
		extraZurueckziehen,
		extrasKommend,
		gesuchtFuerMich,
		probeAntwort,
		probeBeantworten,
		probenKommend,
		type ExtraSicht,
		type ProbeSicht,
		zeitraumMitExtras
	} from '#lib/demo/minisExtras.svelte.ts';
	import {
		darfGewandMelden,
		darfGewandZurueckziehen,
		gewandMelden,
		gewandVon,
		gewandZurueckziehen,
		offeneGewandMeldung,
		vorDienstJetzt
	} from '#lib/demo/minisGewand.svelte.ts';
	import {
		darfFerienAntworten,
		darfNirgendsWeg,
		ferienAntworten,
		meineFerienAbfrage,
		nirgendsWeg
	} from '#lib/demo/minisFerien.svelte.ts';
	import {
		abschiedMelden,
		abschiedZurueckziehen,
		dankesblattDaten,
		darfAbschiedMelden,
		darfAbschiedZurueckziehen,
		hoertAuf,
		istEhemalig,
		meinAbschied
	} from '#lib/demo/minisAbschied.svelte.ts';
	import { tagMonat } from '#lib/minis/abschied.ts';
	import { idsSortiert } from '#lib/minis/sortierung.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, type Umkehr } from '#lib/demo/zustand.svelte.ts';
	import { istFerienwocheJetzt } from '#lib/demo/minisPlanAktionen.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		darfUebernehmen,
		gottesdiensteDerWoche,
		kurzfristig,
		verhindertAm,
		wochenEnde,
		type Dienstwoche,
		type Vertretung
	} from '#lib/minis/dienstwochen.ts';
	import {
		bitteAntworten,
		familienSatz,
		offeneAntworten,
		type AntwortSache
	} from '#lib/minis/antworten.ts';
	import { abstandText, dran as dranVon, eigeneDienste, uhrzeit } from '#lib/minis/dran.ts';
	import { artWortNoetig, PROBE_WORT, wartetAufAntwort } from '#lib/minis/extras.ts';
	import { PROBE_ICON } from '#lib/minis/symbole.ts';
	import { ICS_DATEINAME, icsText, type IcsTermin } from '#lib/minis/ics.ts';
	import { ausgabeTitelVon, wochenDerAusgabe } from '#lib/minis/katalog.ts';
	import { zeitAm, zeitDerWoche, zeitFarbe, zeitKurz } from '#lib/minis/kirchenjahr.ts';
	import { minisGlossar, wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis nach Dienstwochen (Rework P9a, Spez. §4): drei Reiter „Meine
	 * Wochen“, „Plan“ und „Gesucht (n)“ (bis P9f2a „Vertretung (n)“, die
	 * Bereichs-ID bleibt `'vertretung'`). Eingeteilt wird für die ganze Woche,
	 * „Ich kann nicht“ gilt je Gottesdienst. Eltern handeln für ihre
	 * Mini-Kinder, Jugendliche und Mitglieder für sich. Die Leitung ohne eigene
	 * Minis sieht Plan und Vertretung ohne Knöpfe; bestätigt wird im
	 * Leitungsraum.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jetzt = jetztLokal();
	// Die Zeile über dem Titel („in 1¾ Std. Gottesdienst“) geht mit der Uhr mit,
	// wie der Himmel (Review #145); der Rest der Seite rechnet mit dem Ladezeitpunkt.
	let uhr = $state(jetzt);
	$effect(() => {
		const takt = setInterval(() => (uhr = jetztLokal()), 60_000);
		return () => clearInterval(takt);
	});

	/*
	 * P9f2b §3.3: `meineKinder` sind alle eigenen Mini-Kinder, auch ehemalige
	 * (für „Meine Minis“ mit Status und Dankesblatt). Alles, wo man handelt
	 * oder dran ist, nimmt nur die aktiven (`minis`).
	 */
	const meineKinder = $derived(meineMiniIds());
	const minis = $derived(meineKinder.filter((id) => istMeinMini(id)));
	const mehrereMinis = $derived(meineKinder.length > 1);
	/*
	 * P9a-Fix W2: Eltern sprechen immer in der 3. Person über ihr Kind („Jonas
	 * kann nicht“), Jugendliche und Mitglieder in „ich/du“. Bei mehreren eigenen
	 * Minis steht immer der Name dabei.
	 */
	const fuerKind = $derived(istElternKonto() || mehrereMinis);
	// P9f2b §3.3: Namen und Merkmale auch für Ehemalige (eigenes Kind, alte Wochen).
	const alle = $derived(alleMinisMitEhemaligen());
	const namen = $derived(new Map(alle.map((m) => [m.id, m.name])));
	// Review Block 4 W1: Gelöschte Kinder stehen in fremden Vertretungen als Platzhalter.
	const name = (id: string | undefined) =>
		!id ? '' : id === MINI_GELOESCHT ? MINI_GELOESCHT_NAME : (namen.get(id) ?? 'Unbekannt');
	const inVorbereitung = $derived(new Set(alle.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(alle.filter((m) => m.obermini).map((m) => m.id)));
	const gottesdienste = $derived(alleGottesdienste());
	// P9c: veröffentlichte Wochen für den Katalog, die gewählte Ausgabe für den Druck.
	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));
	let gewaehlt = $state<string | null>(null);
	const druckAusgabe = $derived(demo.ausgaben.find((a) => a.id === gewaehlt));
	const derWoche = (w: Dienstwoche): PlanGottesdienst[] =>
		gottesdiensteDerWoche(gottesdienste, w.beginn);
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;
	const kommend = (g: PlanGottesdienst) => gottesdienstKommend(g, jetzt);

	type Bereich = 'meine' | 'plan' | 'vertretung';
	// Ohne eigene Minis (Leitung) gibt es keine eigenen Wochen: gleich der Plan.
	let bereich = $state<Bereich>(meineMiniIds().length ? 'meine' : 'plan');
	/*
	 * Adresse `?bereich=vertretung` wählt beim Laden den Reiter „Gesucht“
	 * (bis P9f2b Ziel der Glocke „passt das?“, Nachtrag F7), `#extra-<Termin>`
	 * holt dann die Karte des Extra-Dienstes in den Blick und setzt den Fokus
	 * darauf. Sonst ändert die Adresse nichts. Auch wenn die Seite schon offen
	 * ist (Tipp in der Glocke auf /minis), greift es beim Wechsel der Adresse.
	 */
	/*
	 * Review K4: Ausgewertet wird je Navigation (`afterNavigate`, auch beim
	 * ersten Öffnen), nicht bei jeder Änderung von `page.url`. Danach nimmt
	 * `replaceState` Parameter und Sprungmarke aus der Adresse. So springt ein
	 * späteres Shallow Routing den Reiter nicht zurück, und ein zweiter Tipp
	 * auf dieselbe Glocken-Meldung führt wieder zur Karte.
	 */
	/*
	 * P9f2b S8: Die Glocke „Eingeteilt: … – passt das?“ führt seit Block 1 nach
	 * `/minis?bereich=meine#antwort-einteilung-<Termin>-<Mini>`: Reiter „Meine
	 * Wochen“, Fokus auf die Zeile in „Bitte antworten“ (die Liste klappt bei
	 * Bedarf auf). Ist die Sache schon beantwortet, gibt es keine Zeile: Es
	 * bleibt beim Reiter, ohne Fehler. `?bereich=vertretung` wirkt wie bisher.
	 */
	let antwortZiel = $state<string | undefined>();
	afterNavigate(({ to }) => {
		const wahl = to?.url.searchParams.get('bereich');
		if (wahl !== 'vertretung' && wahl !== 'meine') return;
		if (wahl === 'meine' && !meineMiniIds().length) return;
		bereich = wahl;
		const ziel = to!.url.hash.slice(1);
		const passt = ziel.startsWith(wahl === 'meine' ? 'antwort-' : 'extra-');
		if (wahl === 'meine' && passt) antwortZiel = ziel.slice('antwort-'.length);
		// Zwei Ticks: erst der Reiter, dann ggf. die aufgeklappte Liste.
		tick()
			.then(() => tick())
			.then(() => {
				if (passt) {
					const karte = document.getElementById(ziel);
					karte?.scrollIntoView({ block: 'center' });
					karte?.focus();
				}
				try {
					replaceState(resolve('/minis'), {});
				} catch {
					// Router noch nicht bereit: Die Adresse bleibt, sonst ändert sich nichts.
				}
			});
	});

	// Meine Wochen: die Dienst-Karte (P9e), weitere kommende und Vergangenes eingeklappt.
	// „Offen“ ist dieselbe Regel wie auf Startseite und im Leitungsraum (`wocheOffen`).
	const meineWochen = $derived(minis.length ? wochenDerMinis(demo.dienstwochen, minis) : []);
	const offen = (w: Dienstwoche) => wocheOffen(w, gottesdienste, jetzt);
	const kommende = $derived(meineWochen.filter(offen));
	const dranEingabe = $derived({
		wochen: demo.dienstwochen,
		gottesdienste,
		vertretungen: demo.vertretungen,
		miniIds: minis,
		jetzt
	});
	const stand = $derived(dranVon(dranEingabe));
	// Die Woche der Karte (läuft oder steht bevor), auch eine Woche für alle (E-P9e-7).
	const kartenWoche = $derived(
		stand.zustand === 'davor' || stand.zustand === 'laeuft' ? stand.woche : undefined
	);
	// P9f2c: Namen immer Obermini → Minis → Neulinge, je alphabetisch.
	const sortiert = (ids: readonly string[]) => idsSortiert(ids, alle);
	const kartenNamen = $derived(
		fuerKind && stand.zustand !== 'keine' ? sortiert(stand.minis).map(name) : []
	);
	const weitere = $derived(kommende.filter((w) => w.id !== kartenWoche?.id));
	// D3 (Spez. §3.1): „Mit wem“ – die übrigen Minis der Woche, Namen wie im Plan.
	const mitWem = $derived(
		kartenWoche && !kartenWoche.alle
			? sortiert(kartenWoche.minis.filter((id) => !minis.includes(id))).map(name)
			: []
	);
	/*
	 * P9f2b §0b.3: Mehrere Kinder – die Karte zeigt das Kind, das zuerst dran
	 * ist (mit allen eigenen Kindern derselben Woche). Die übrigen Kinder mit
	 * eigener kommender Woche stehen darunter in „Weitere Kinder (n)“.
	 */
	const weitereKinder = $derived(
		mehrereMinis && kartenWoche && !kartenWoche.alle
			? minis
					.filter((mini) => !kartenWoche.minis.includes(mini))
					.flatMap((mini) => {
						const d = dranVon({ ...dranEingabe, miniIds: [mini] });
						return d.zustand === 'davor' || d.zustand === 'laeuft'
							? [{ mini, woche: d.woche, tage: d.zustand === 'davor' ? d.tageBis : 0 }]
							: [];
					})
			: []
	);
	let weitereKinderAuf = $state(false);
	// Review S3: Wochen unter „Weitere Kinder“ stehen nicht noch einmal in „Danach“.
	const danachWochen = $derived(
		weitere.filter((w) => !weitereKinder.some((k) => k.woche.id === w.id))
	);

	/*
	 * Obermini (P9f1, Spez. §1, E-P9f-2): nach Beginn eines Gottesdienstes, bei
	 * dem ein eigener Obermini dient, binnen 7 Tagen und solange noch niemand
	 * erfasst hat, steht in der Dienst-Karte „Wer war da? Abhaken“. Der Dialog
	 * zeigt nur die Minis dieses Gottesdienstes, ohne Zahlen und ohne frühere
	 * Erfassungen. Nach dem Speichern steht dort „Danke, eingetragen“.
	 */
	const abhakbar = $derived(meineAbhakbaren());
	let abhaken = $state<Abhaken | null>(null);
	let abhakenOffen = $state(false);
	let abhakenNr = $state(0);
	let eingetragen = $state<PlanGottesdienst[]>([]);
	function abhakenOeffnen(gottesdienstId: string) {
		const a = abhakenFuer(gottesdienstId);
		if (!a) return;
		abhaken = a;
		abhakenNr += 1;
		abhakenOffen = true;
	}
	function abhakenSpeichern(da: string[], gesamt: number) {
		const a = abhaken;
		if (!a) return;
		const g = a.gottesdienst;
		const umkehr = anwesenheitSpeichern(g.id, da);
		if (!umkehr) return;
		eingetragen = [...eingetragen.filter((x) => x.id !== g.id), g];
		melden(`Eingetragen: ${da.length} von ${gesamt} da.`, {
			rueckgaengig: () => {
				umkehr();
				eingetragen = eingetragen.filter((x) => x.id !== g.id);
			}
		});
	}

	/*
	 * P9f2a (Spez. §2.2): bestätigte Extra-Dienste der eigenen Kinder (als
	 * Zeilen unter „Danach“, abgesagte mit Marke „abgesagt“, Gesamt-Review I1)
	 * und die kommenden Proben und Mini-Stunden.
	 */
	const istDabei = (s: ExtraSicht, mini: string) =>
		s.extra.meldungen.some((m) => m.miniId === mini && m.bestaetigt);
	const extrasDabei = $derived(
		extrasKommend().filter((s) => minis.some((mini) => istDabei(s, mini)))
	);
	// Review W3: In „Danach“ nur, wer fest dabei ist; eine Einteilung vor „Passt“ steht in „Bitte antworten“.
	const fixDabei = (s: ExtraSicht, mini: string) =>
		s.extra.meldungen.some((m) => m.miniId === mini && m.bestaetigt && !wartetAufAntwort(m));
	const extrasDanach = $derived(
		extrasDabei.filter((s) => s.abgesagt || minis.some((mini) => fixDabei(s, mini)))
	);
	const proben = $derived(minis.length ? probenKommend() : []);
	function probeAntworten(terminId: string, mini: string, kommt: boolean) {
		const umkehr = probeBeantworten(terminId, mini, kommt);
		if (umkehr) melden('Danke für die Antwort.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/*
	 * Kalender-Export (P9e, Spez. §3): alle kommenden eigenen Dienste, ohne
	 * Namen; seit P9f2a dazu die bestätigten eigenen Extra-Dienste und die
	 * nicht abgesagten Proben und Mini-Stunden mit ihrem Ende. Proben, bei denen
	 * alle eigenen Kinder „Kommt nicht“ geantwortet haben, fehlen.
	 */
	const dienste = $derived(eigeneDienste(dranEingabe));
	const alleSagenAb = (terminId: string) =>
		minis.every((mini) => probeAntwort(terminId, mini) === false);
	const kalenderTermine = $derived<IcsTermin[]>(
		[
			...[
				...dienste.map(({ gottesdienst: g }) => g),
				...extrasDabei.filter((s) => !s.abgesagt).map((s) => s.termin)
			].map(({ id, start, titel, ort }): IcsTermin => ({ id, start, titel, ort })),
			...proben
				.filter((p) => !p.abgesagt && !alleSagenAb(p.termin.id))
				.map(({ termin: { id, start, ende, titel, ort } }): IcsTermin => ({
					id,
					start,
					...(ende ? { ende } : {}),
					titel,
					ort,
					probe: true
				}))
		].sort((a, b) => a.start.localeCompare(b.start))
	);
	function inKalender() {
		const termine = kalenderTermine;
		herunterladen(
			new Blob([icsText(termine, new Date())], { type: 'text/calendar;charset=utf-8' }),
			ICS_DATEINAME
		);
		melden('Datei gespeichert. Öffne sie, um die Termine zu übernehmen.');
	}
	// P9f2b §3.3: Vergangene Wochen auch für ehemalige eigene Kinder.
	const vergangene = $derived(
		meineKinder.length
			? wochenDerMinis(demo.dienstwochen, meineKinder).filter((w) => !offen(w))
			: []
	);
	const eigeneIn = (w: Dienstwoche) => w.minis.filter((id) => meineKinder.includes(id));

	// D3 (Spez. §3.2, §3.4): aufklappbare Wochen in „Danach“ und „Vergangene Wochen“.
	let offeneWochen = $state<string[]>([]);
	let alleWeiteren = $state(false);
	function wocheUmschalten(id: string) {
		offeneWochen = offeneWochen.includes(id)
			? offeneWochen.filter((x) => x !== id)
			: [...offeneWochen, id];
	}
	const wochenTitel = (w: Dienstwoche) =>
		`${wochenZeitraumLang(w.beginn)}${mehrereMinis && !w.alle ? ` · ${sortiert(eigeneIn(w)).map(name).join(', ')}` : ''}`;
	const tageBis = (tag: string) =>
		Math.round((Date.parse(`${tag}T12:00`) - Date.parse(`${heute}T12:00`)) / 864e5);
	/** Chip in „Danach“: „ab morgen“, „in 5 Tagen“, „in 3 Wo.“ (unter 7 Tagen wie die Bühne). */
	function abstand(beginn: string): string {
		const tage = tageBis(beginn);
		if (tage <= 0) return 'diese Woche';
		if (tage < 7) return abstandText(tage);
		return `in ${Math.round(tage / 7)} Wo.`;
	}
	const anzahlText = (w: Dienstwoche, kommendeWoche = true) => {
		const n = derWoche(w).length;
		if (n) return mehrzahl(n, 'Gottesdienst', 'Gottesdienste');
		return kommendeWoche ? 'Noch keine Gottesdienste' : 'Keine Gottesdienste im Kalender';
	};
	/** Danach (P9f2b §0b.3): „2 Gottesdienste · Advent“, bei Wochen für alle „Woche für alle“; der Abstand steht im Chip. */
	const danachText = (w: Dienstwoche) =>
		`${w.alle ? 'Woche für alle' : anzahlText(w)} · ${zeitKurz[zeitDerWoche(w.beginn)]}`;
	/*
	 * „Danach“ (P9f2a, Spez. §2.2): Wochen und bestätigte Extra-Dienste nach
	 * Datum. Sichtbar bis zur zweiten Woche, der Rest unter „Alle weiteren
	 * Wochen (n)“; n zählt nur Wochen.
	 */
	type DanachEintrag =
		| { art: 'woche'; tag: string; w: Dienstwoche }
		| { art: 'extra'; tag: string; s: ExtraSicht }
		| { art: 'probe'; tag: string; p: ProbeSicht };
	const nachTag = (liste: DanachEintrag[]) =>
		liste.sort((a, b) => a.tag.localeCompare(b.tag) || (a.art === 'woche' ? -1 : 1));
	const extraTag = (s: ExtraSicht) => s.termin.start.slice(0, 10);
	const danachGrenze = $derived(danachWochen[2]?.beginn);
	// Termine (bestätigte Extras, Proben mit „Kommt“) vor bzw. ab der dritten Woche.
	const danachTermine = (vorne: boolean) =>
		[
			...extrasDanach.map((s): DanachEintrag => ({ art: 'extra', tag: extraTag(s), s })),
			...probenBeantwortet.map((p): DanachEintrag => ({
				art: 'probe',
				tag: p.termin.start.slice(0, 10),
				p
			}))
		].filter((e) => !danachGrenze || e.tag < danachGrenze === vorne);
	const danachVorne = $derived(
		nachTag([
			...danachWochen.slice(0, 2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...danachTermine(true)
		])
	);
	const danachHinten = $derived(
		nachTag([
			...danachWochen.slice(2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...(danachGrenze ? danachTermine(false) : [])
		])
	);
	const danachSchluessel = (e: DanachEintrag) =>
		e.art === 'woche' ? e.w.id : e.art === 'extra' ? e.s.termin.id : e.p.termin.id;
	/** „Jonas kommt“, „Jonas und Lena kommen nicht“, „Jonas kommt, Lena nicht“, „Du kommst“. */
	const kommtText = (terminId: string) => {
		const ja = minis.filter((mini) => probeAntwort(terminId, mini) === true).map(name);
		const nein = minis.filter((mini) => probeAntwort(terminId, mini) === false).map(name);
		if (!fuerKind) return ja.length ? 'Du kommst' : 'Du kommst nicht';
		const gruppe = (wer: string[], nicht: boolean) =>
			`${wer.join(' und ')} ${wer.length > 1 ? 'kommen' : 'kommt'}${nicht ? ' nicht' : ''}`;
		if (!nein.length) return gruppe(ja, false);
		if (!ja.length) return gruppe(nein, true);
		return `${gruppe(ja, false)}, ${nein.join(' und ')} nicht`;
	};
	const kommtJemand = (terminId: string) =>
		minis.some((mini) => probeAntwort(terminId, mini) === true);
	const dabeiText = (s: ExtraSicht) => {
		const wer = minis.filter((mini) => fixDabei(s, mini)).map(name);
		if (!fuerKind) return 'Du bist dabei';
		return `${wer.join(' und ')} ${wer.length > 1 ? 'sind' : 'ist'} dabei`;
	};

	const meldungVon = (w: Dienstwoche, g: PlanGottesdienst, mini: string) =>
		demo.vertretungen.find(
			(v) => v.dienstwocheId === w.id && v.gottesdienstId === g.id && v.von === mini
		);

	// Vertretung: offene Meldungen fremder Minis zu kommenden Gottesdiensten.
	const offene = $derived(
		demo.vertretungen
			.filter((v) => {
				const g = gd(v.gottesdienstId);
				return !v.uebernimmt && !v.bestaetigt && !!g && kommend(g) && !minis.includes(v.von);
			})
			.sort((a, b) => gd(a.gottesdienstId)!.start.localeCompare(gd(b.gottesdienstId)!.start))
	);
	const offenNachGottesdienst = $derived(
		offene.reduce<{ g: PlanGottesdienst; liste: Vertretung[] }[]>((gruppen, v) => {
			const letzte = gruppen.at(-1);
			if (letzte?.g.id === v.gottesdienstId) letzte.liste.push(v);
			else gruppen.push({ g: gd(v.gottesdienstId)!, liste: [v] });
			return gruppen;
		}, [])
	);
	const eigeneUebernahmen = $derived(
		demo.vertretungen.filter((v) => {
			const g = gd(v.gottesdienstId);
			return !!v.uebernimmt && minis.includes(v.uebernimmt) && !!g && kommend(g);
		})
	);
	const uebernahmenTitel = $derived(
		!fuerKind
			? 'Meine Übernahmen'
			: mehrereMinis
				? 'Übernahmen unserer Kinder'
				: `Übernahmen von ${name(minis[0])}`
	);

	// Wer übernimmt: bei einem Mini dieser, bei mehreren die Auswahl oben.
	const uid = $props.id();
	let uebernehmerWahl = $state('');
	const uebernehmer = $derived(
		minis.includes(uebernehmerWahl) ? uebernehmerWahl : (minis[0] ?? '')
	);
	function darfIch(v: Vertretung): boolean {
		const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
		const g = gd(v.gottesdienstId);
		if (!uebernehmer || !woche || !g) return false;
		return darfUebernehmen({
			vertretung: v,
			miniId: uebernehmer,
			woche,
			gottesdienst: g,
			vertretungen: demo.vertretungen,
			zeitraeume: planZeitraeume()
		});
	}
	/*
	 * Extra-Dienste (P9f2a, Spez. §2.1): sichtbar ist jeder nicht abgesagte
	 * Dienst, der noch Minis sucht, und jeder, bei dem ein eigenes Kind
	 * gemeldet ist, auch abgesagt (`gesuchtFuerMich`), aber nur mit eigenen
	 * Minis. Der Reiter zählt nur, wo sich ein eigenes Kind melden darf
	 * (`gesuchtFuerMich` kennt keine Zeiträume; abgesagte zählen nie).
	 */
	const extrasGesucht = $derived(minis.length ? gesuchtFuerMich() : []);
	const extrasOffen = $derived(
		extrasGesucht.filter((s) => minis.some((m) => darfIchMelden(s.termin.id, m)))
	);
	/*
	 * „Gesucht“-Hinweis auf „Meine Wochen“ (P9f2b §0b.3): dieselbe Zahl wie am
	 * Reiter, dazu die Kurzliste „Begräbnis, Hochzeit, eine Vertretung“.
	 */
	const gesuchtAnzahl = $derived(offene.length + extrasOffen.length);
	const gesuchtKurz = $derived([
		...extrasOffen.map((s) => s.termin.titel),
		...(offene.length === 0
			? []
			: [offene.length === 1 ? 'eine Vertretung' : `${offene.length} Vertretungen`])
	]);
	/*
	 * „Bitte antworten“ (P9f2b §0b.3): Proben ohne Antwort und Einteilungen
	 * ohne „Passt“, je eigenem Kind. Beantwortete Proben mit „Kommt“ stehen
	 * danach unter „Danach“. Mehrere Zeilen: alle Knöpfe als Umriss (ein
	 * gefüllter Knopf je Ansicht).
	 */
	/*
	 * P9f2b §2.2: die offene Ferien-Abfrage als eine Zeile für die ganze
	 * Familie, bis alle eigenen Minis geantwortet haben (oder „nirgends weg“).
	 */
	const ferienAbfrage = $derived(meineFerienAbfrage());
	// Review W2: beantwortet erst, wenn jedes eigene Mini geantwortet hat.
	const ferienBeantwortet = $derived(!!ferienAbfrage?.beantwortet);
	const antwortSachen = $derived(
		minis.length
			? bitteAntworten({
					minis,
					proben,
					antworten: demo.minisProbenAntworten,
					extras: extrasGesucht,
					ferien: ferienAbfrage
						? {
								abfrageId: ferienAbfrage.abfrage.id,
								frist: ferienAbfrage.abfrage.frist,
								beantwortet: ferienBeantwortet
							}
						: undefined
				})
			: []
	);
	let ferienOffen = $state(false);
	function ferienSpeichern(miniId: string, wochen: string[], sonntage: string[]) {
		const u = ferienAntworten(miniId, wochen, sonntage);
		melden(
			u ? 'Gespeichert. Danke!' : 'Das war nicht möglich.',
			u ? { rueckgaengig: u } : undefined
		);
	}
	/*
	 * Review W4: Beim Zugehen (Fertig, Kreuz, Escape) die offenen Häkchen
	 * speichern, mit einer Meldung und einem gemeinsamen Rückgängig.
	 */
	function ferienFertig(aenderungen: { miniId: string; wochen: string[]; sonntage: string[] }[]) {
		const umkehren: Umkehr[] = [];
		let fehler = false;
		for (const x of aenderungen) {
			const u = ferienAntworten(x.miniId, x.wochen, x.sonntage);
			if (u) umkehren.push(u);
			else fehler = true;
		}
		if (fehler) melden('Das war nicht möglich.');
		else if (umkehren.length)
			melden('Gespeichert. Danke!', {
				rueckgaengig: () => {
					for (const u of [...umkehren].reverse()) u();
				}
			});
		fokusNachFerien();
	}
	function ferienNirgends() {
		const u = nirgendsWeg();
		melden(
			u ? 'Danke für die Antwort.' : 'Das war nicht möglich.',
			u ? { rueckgaengig: u } : undefined
		);
	}
	/** Nach „Fertig“: Ist die Zeile weg, kommt der Fokus auf „Bitte antworten“ bzw. „Danach“. */
	function fokusNachFerien() {
		setTimeout(() => {
			if (document.activeElement && document.activeElement !== document.body) return;
			const ziel = antwortenKopf?.isConnected ? antwortenKopf : danachKopf;
			ziel?.focus();
		}, 0);
	}
	let laeuftAntwort = $state<string | null>(null);
	/*
	 * Review W2: Verschwindet die beantwortete Zeile, kommt der Fokus auf
	 * „Bitte antworten“; war es die letzte Sache, auf „Danach“.
	 */
	let antwortenKopf = $state<HTMLElement>();
	let danachKopf = $state<HTMLElement>();
	const nachAntwort = () => (antwortSachen.length > 1 ? antwortenKopf : danachKopf);
	// Review W1: Die beantwortete Ferien-Abfrage zählt nicht mit.
	const antwortenOffen = $derived(offeneAntworten(antwortSachen));
	const laeuftIn = (id: string) => (an: boolean) => {
		laeuftAntwort = an ? id : laeuftAntwort === id ? null : laeuftAntwort;
	};
	/*
	 * Review K2: Proben mit einer Antwort eines eigenen Kindes stehen in
	 * „Danach“ („Jonas kommt“ bzw. „Jonas kommt nicht“) und lassen sich dort
	 * über „Ändern“ umstellen; abgesagte mit Marke „abgesagt“, ohne „Ändern“.
	 */
	const beantwortet = (terminId: string) =>
		minis.filter((mini) => probeAntwort(terminId, mini) !== undefined);
	const probenBeantwortet = $derived(proben.filter((p) => beantwortet(p.termin.id).length > 0));
	let aendernTermin = $state<string | null>(null);
	let aendernOffen = $state(false);
	const aendernProbe = $derived(proben.find((p) => p.termin.id === aendernTermin));
	function aendernOeffnen(terminId: string) {
		aendernTermin = terminId;
		aendernOffen = true;
	}

	// Untertitel (P9f2b §0b.3): „Jonas ist in 2 Tagen dran · 2 Sachen brauchen eine Antwort“.
	const tageBisStart = (start: string) =>
		Math.round((Date.parse(`${start.slice(0, 10)}T12:00`) - Date.parse(`${heute}T12:00`)) / 864e5);
	const untertitel = $derived.by(() => {
		if (!minis.length) return 'Dienstwochen, Plan und wo Minis gebraucht werden.';
		const dran =
			stand.zustand === 'davor' || stand.zustand === 'laeuft'
				? {
						namen: sortiert(stand.woche.alle ? minis : stand.minis).map(name),
						tage: stand.zustand === 'davor' ? stand.tageBis : tageBisStart(stand.naechster.start)
					}
				: undefined;
		return familienSatz({ dran, antworten: antwortenOffen, fuerKind });
	});

	// Eine Liste nach Beginn: Vertretungen je Gottesdienst und Extra-Dienste.
	type GesuchtEintrag =
		| { art: 'vertretung'; start: string; gruppe: { g: PlanGottesdienst; liste: Vertretung[] } }
		| { art: 'extra'; start: string; s: ExtraSicht };
	const gesuchtListe = $derived(
		[
			...offenNachGottesdienst.map((gruppe): GesuchtEintrag => ({
				art: 'vertretung',
				start: gruppe.g.start,
				gruppe
			})),
			...extrasGesucht.map((s): GesuchtEintrag => ({ art: 'extra', start: s.termin.start, s }))
		].sort((a, b) => a.start.localeCompare(b.start))
	);
	function extraMeldenFuer(terminId: string, mini: string) {
		const umkehr = extraMelden(terminId, mini);
		if (umkehr)
			melden('Gemeldet. Die Minis-Verantwortlichen bestätigen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	function extraZurueck(terminId: string, mini: string) {
		const umkehr = extraZurueckziehen(terminId, mini);
		if (umkehr) melden('Zurückgezogen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	// Nachtrag F7: Antwort auf die Einteilung durch die Minis-Verantwortlichen.
	function extraPasstFuer(terminId: string, mini: string) {
		const umkehr = extraPasst(terminId, mini);
		if (umkehr)
			melden(fuerKind ? `Danke! ${name(mini)} ist dabei.` : 'Danke! Du bist dabei.', {
				rueckgaengig: umkehr
			});
		else melden('Das war nicht möglich.');
	}
	/*
	 * „Geht nicht“ gibt einen schon vergebenen Platz frei: darum mit Rückfrage
	 * (User-Wunsch 20.11.), danach zusätzlich Rückgängig. „Passt“ ohne Dialog.
	 */
	function extraGehtNichtFuer(terminId: string, mini: string) {
		const s = extrasGesucht.find((x) => x.termin.id === terminId);
		if (!s) return;
		fragen({
			titel: fuerKind ? `${name(mini)} kann doch nicht?` : 'Du kannst doch nicht?',
			liste: [dienstZeile(s)],
			text: 'Der Platz wird wieder frei, die Minis-Verantwortlichen bekommen Bescheid.',
			knopf: 'Absagen',
			gefaehrlich: true,
			aktion: () => {
				const ziel = nachAntwort();
				const umkehr = extraGehtNicht(terminId, mini);
				setTimeout(() => {
					if (document.activeElement === document.body && ziel?.isConnected) ziel.focus();
				});
				// Review W2: Ist die Einteilung inzwischen anders, nicht still bleiben.
				if (umkehr)
					melden('Abgesagt. Die Minis-Verantwortlichen bekommen Bescheid.', {
						rueckgaengig: umkehr
					});
				else melden('Das war nicht möglich.');
			}
		});
	}

	const uebernehmenText = $derived(
		fuerKind ? `${name(uebernehmer)} übernimmt` : 'Ich kann übernehmen'
	);

	// Ein Bestätigungsdialog für „Ich kann nicht“, Übernehmen und Zeitraum löschen.
	type Frage = {
		titel: string;
		/** Nachtrag 20.11.: betroffene Dienste (Datum · Art · Uhrzeit), je eine Zeile. */
		liste?: string[];
		text: string;
		hinweis?: string;
		knopf: string;
		gefaehrlich?: boolean;
		aktion: () => void;
		/** #145: Fokus danach, wenn der auslösende Knopf ersetzt wurde. */
		fokus?: () => HTMLElement | null | undefined;
	};

	/** Ein Knopf mit genau diesem Namen (aria-label), z. B. das neue „Zurückziehen“. */
	const knopfMitNamen = (name: string) =>
		[...document.querySelectorAll<HTMLElement>('main button[aria-label]')].find(
			(b) => b.getAttribute('aria-label') === name
		);
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	const kannNichtText = (mini: string) =>
		fuerKind ? `${name(mini)} kann nicht` : 'Ich kann nicht';

	function kannNichtFragen(w: Dienstwoche, g: PlanGottesdienst, mini: string) {
		fragen({
			titel: 'Für diesen Gottesdienst abmelden?',
			text: `${fuerKind ? `${name(mini)} meldet sich` : 'Du meldest dich'} für ${formatTag(g.start)} (${g.titel}) ab. Die Abmeldung steht dann für alle Minis im Reiter „Gesucht“, die Minis-Verantwortlichen bestätigen, wer einspringt.`,
			hinweis: kurzfristig(g, jetztLokal())
				? fuerKind
					? 'Der Gottesdienst ist in weniger als 24 Stunden: Bitte sagt zusätzlich direkt den Minis-Verantwortlichen Bescheid.'
					: 'Der Gottesdienst ist in weniger als 24 Stunden: Bitte sag zusätzlich direkt den Minis-Verantwortlichen Bescheid.'
				: undefined,
			knopf: 'Abmelden',
			fokus: () =>
				knopfMitNamen(
					`Abmeldung ${fuerKind ? `von ${name(mini)} ` : ''}für ${formatTag(g.start)} zurückziehen`
				),
			aktion: () => {
				const umkehr = kannNichtMelden(w.id, g.id, mini);
				if (umkehr)
					melden(
						`${fuerKind ? `${name(mini)} ist abgemeldet` : 'Abgemeldet'}. Die Abmeldung steht jetzt im Reiter „Gesucht“.`,
						{ rueckgaengig: umkehr }
					);
			}
		});
	}

	function meldungZurueck(v: Vertretung) {
		const umkehr = meldungZurueckziehen(v.id);
		if (umkehr) melden('Abmeldung zurückgezogen.', { rueckgaengig: umkehr });
	}

	function uebernehmenFragen(v: Vertretung, g: PlanGottesdienst) {
		const wer = uebernehmer;
		fragen({
			titel: 'Vertretung übernehmen?',
			text: `${fuerKind ? `${name(wer)} übernimmt` : 'Du übernimmst'} am ${formatTag(g.start)} (${g.titel}) für ${name(v.von)}. Erst wenn die Minis-Verantwortlichen bestätigen, gilt es.`,
			knopf: 'Übernehmen',
			fokus: () =>
				knopfMitNamen(`Übernahme am ${formatTag(g.start)} für ${name(v.von)} zurückziehen`),
			aktion: () => {
				const umkehr = vertretungUebernehmen(v.id, wer);
				if (umkehr)
					melden('Danke! Die Minis-Verantwortlichen bestätigen die Vertretung.', {
						rueckgaengig: umkehr
					});
			}
		});
	}

	function uebernahmeZurueck(v: Vertretung) {
		const umkehr = uebernahmeZurueckziehen(v.id);
		if (umkehr) melden('Übernahme zurückgezogen.', { rueckgaengig: umkehr });
	}

	// Abwesenheiten (Zeiträume) der eigenen Minis.
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);
	const zeitraeumeVon = (kind: string) =>
		demo.zeitraeume.filter((z) => z.miniId === kind).sort((a, b) => a.von.localeCompare(b.von));
	const zeitraumErklaerung = (kind: string) =>
		fuerKind
			? `Urlaub, Skikurs, Prüfungen: In diesen Zeiten wird ${name(kind)} nicht eingeteilt.`
			: 'Urlaub, Skikurs, Prüfungen: In diesen Zeiten wirst du nicht eingeteilt.';

	/*
	 * „Meine Minis“ (P9f2b §0b.3, ersetzt „Mehr“): je Kind Zahlen, Chips und
	 * ⋯-Menü. Der Chip „Abwesenheiten“ öffnet einen Dialog (mittel), „Verlauf“
	 * führt auf die Unterseite (P9f2b §4.2); im Menü „Abwesenheit eintragen“ direkt.
	 */
	const meineMinisListe = $derived(
		meineKinder.map((id): MeinMini => ({
			id,
			name: name(id),
			zahlen: meineMiniZahlen(id),
			kannNicht: zeitraeumeVon(id).length
		}))
	);
	let zeitraeumeKind = $state('');
	let zeitraeumeOffen = $state(false);
	/*
	 * Gewand (P9f2b §1.1): Chip vorne in „Meine Minis“ („Gewand 140“, „Gewand ?“
	 * bzw. „Gewand · gemeldet“), er öffnet den Dialog mit „Gewand wird zu klein“.
	 */
	let gewandKind = $state('');
	let gewandOffen = $state(false);
	function gewandChip(m: MeinMini): MiniChip {
		const g = gewandVon(m.id);
		const gemeldet = !!offeneGewandMeldung(m.id);
		// Review K7: Größe bzw. Stand auch im Namen, nicht nur im sichtbaren Text.
		const stand = gemeldet ? 'gemeldet' : g !== undefined ? String(g) : 'nicht bekannt';
		return {
			id: 'gewand',
			icon: 'shirt',
			text: gemeldet ? 'Gewand · gemeldet' : g !== undefined ? `Gewand ${g}` : 'Gewand ?',
			label: `${fuerKind ? `Gewand von ${m.name}` : 'Mein Gewand'}: ${stand}`,
			onclick: () => {
				gewandKind = m.id;
				gewandOffen = true;
			}
		};
	}
	function gewandMeldenFuer(kind: string) {
		const umkehr = gewandMelden(kind);
		if (umkehr)
			melden('Gemeldet. Die Minis-Verantwortlichen schauen sich das an.', {
				rueckgaengig: umkehr
			});
		else melden('Das war nicht möglich.');
	}
	function gewandZurueckFuer(kind: string) {
		const umkehr = gewandZurueckziehen(kind);
		if (umkehr) melden('Zurückgezogen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/*
	 * Karte „Vor dem Dienst“ (P9f2b §1.2): ab dem Sonntag vor der eigenen
	 * Dienstwoche bis zu ihrem Samstag, in der „Nächsten Dienstwoche“ unter den
	 * Gottesdiensten. Nur wenn die Karte dieselbe Woche zeigt (z. B. nicht bei
	 * „Geschafft“ oder wenn die Karte eine andere Woche zeigt).
	 */
	const vorDienst = $derived(vorDienstJetzt());
	const vorDienstHier = $derived(
		vorDienst && kartenWoche?.id === vorDienst.woche.id ? vorDienst : undefined
	);

	function miniChips(m: MeinMini): MiniChip[] {
		// P9f2b §3.3: Bei Ehemaligen bleibt nur der Blick zurück.
		if (istEhemalig(m.id)) return [verlaufChip(m)];
		const chips: MiniChip[] = [
			gewandChip(m),
			{
				id: 'kann-nicht',
				icon: 'calendar-x',
				text: m.kannNicht
					? `${m.kannNicht} ${m.kannNicht === 1 ? 'Abwesenheit' : 'Abwesenheiten'}`
					: 'Abwesenheit eintragen',
				label: fuerKind ? `Abwesenheiten von ${m.name}` : 'Meine Abwesenheiten',
				onclick: () => {
					zeitraeumeKind = m.id;
					zeitraeumeOffen = true;
				}
			}
		];
		chips.push(verlaufChip(m));
		return chips;
	}
	// P9f2b §4.2: „Verlauf“ als Unterseite (Filter, Suche, Druck) statt „Vergangene Wochen“.
	const verlaufChip = (m: MeinMini): MiniChip => ({
		id: 'verlauf',
		icon: 'history',
		text: 'Verlauf',
		label: fuerKind ? `Verlauf von ${m.name}` : 'Mein Verlauf',
		href: resolve('/minis/verlauf/[kind]', { kind: m.id })
	});
	const miniMenue = (m: MeinMini): MehrEintrag[] => [
		...(istMeinMini(m.id)
			? [{ text: 'Abwesenheit eintragen', aktion: () => zeitraumOeffnen(m.id) }]
			: []),
		...(darfAbschiedMelden(m.id)
			? [{ text: fuerKind ? 'Hört auf' : 'Ich höre auf', aktion: () => abschiedOeffnen(m.id) }]
			: []),
		// P9f2b §3.4: Dankesblatt nach bestätigtem Abschied.
		...(dankesblattDaten(m.id)
			? [
					{
						text: 'Dankesblatt drucken',
						aktion: () => goto(resolve('/minis/danke/[kind]', { kind: m.id }))
					}
				]
			: [])
	];

	/*
	 * Abschied (P9f2b §3.1): „Hört auf“ im ⋯-Menü öffnet den Dialog; danach
	 * steht beim Kind der Stand, solange offen mit „Zurückziehen“. Ehemalige
	 * bleiben mit „Ehemalige*r Mini · danke!“ sichtbar.
	 */
	let abschiedKind = $state('');
	let abschiedOffen = $state(false);
	let abschiedNr = $state(0);
	function abschiedOeffnen(kind: string) {
		abschiedKind = kind;
		abschiedNr += 1;
		abschiedOffen = true;
	}
	function abschiedSpeichern(kind: string, e: { ab: string; grund?: string }): boolean {
		const umkehr = abschiedMelden(kind, e);
		if (umkehr) melden('Abschied gemeldet.', { rueckgaengig: umkehr });
		return !!umkehr;
	}
	function abschiedZurueck(kind: string) {
		const umkehr = abschiedZurueckziehen(kind);
		if (umkehr) melden('Zurückgezogen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/** Stand des Abschieds beim Kind: offen/nachfragen, bestätigt mit Tag, ehemalig. */
	function abschiedStand(kind: string): { ton: 'wartet' | 'gut'; text: string } | undefined {
		if (istEhemalig(kind)) return { ton: 'gut', text: 'Ehemalige*r Mini · danke!' };
		const tag = hoertAuf(kind);
		if (tag) return { ton: 'wartet', text: `Hört auf ab ${tagMonat(tag)}` };
		const a = meinAbschied(kind);
		if (a && (a.stand === 'offen' || a.stand === 'nachfragen'))
			return { ton: 'wartet', text: 'Abschied gemeldet · wartet auf Bestätigung' };
		return undefined;
	}

	function zeitraumLoeschenFragen(id: string, von: string, bis: string) {
		fragen({
			titel: 'Abwesenheit löschen?',
			text: `Die Abwesenheit ${tagKurz(von)} bis ${tagKurz(bis)} wird gelöscht. Abmeldungen, die daraus schon entstanden sind, bleiben stehen.`,
			knopf: 'Löschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = zeitraumLoeschen(id);
				if (umkehr) melden('Abwesenheit gelöscht.', { rueckgaengig: umkehr });
			}
		});
	}

	let zeitraumOffen = $state(false);
	let zeitraumMini = $state('');
	let zeitraumVon = $state('');
	let zeitraumBis = $state('');
	let zeitraumFehler = $state('');
	const zeitraumFuer = $derived(minis.includes(zeitraumMini) ? zeitraumMini : (minis[0] ?? ''));
	const vorschau = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer
			? ersatzVorschau(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);
	/*
	 * Nachtrag F2: Ist das Kind an diesen Tagen bei einem Extra-Dienst schon
	 * bestätigt, sagt der Dialog es vorher. Eintragen geht trotzdem; dann wird
	 * der Platz wieder frei (`zeitraumMitExtras`).
	 */
	const extraKonflikte = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer && zeitraumVon <= zeitraumBis
			? bestaetigteExtrasIm(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);
	/** „Sa., 4. Mai · Begräbnis · 14:00“ für die Rückfragen. */
	const dienstZeile = (s: ExtraSicht) =>
		`${formatTag(s.termin.start)} · ${s.termin.titel} · ${formatUhrzeit(s.termin.start)}`;

	function zeitraumOeffnen(kind = minis[0] ?? '') {
		zeitraumMini = kind;
		zeitraumVon = '';
		zeitraumBis = '';
		zeitraumFehler = '';
		zeitraumOffen = true;
	}
	function zeitraumPruefen(): boolean {
		zeitraumFehler =
			!zeitraumVon || !zeitraumBis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: zeitraumVon > zeitraumBis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitraumFehler;
	}
	/*
	 * Nachtrag F2 mit Rückfrage (User-Wunsch 20.11.): Ist das Kind an den
	 * Tagen schon bei einem Extra-Dienst eingeteilt, fragt ein Dialog nach,
	 * bevor der Platz frei wird. Ohne betroffenen Dienst wie bisher sofort.
	 */
	function zeitraumSpeichern() {
		const konflikte = extraKonflikte;
		if (konflikte.length === 0) return zeitraumWirklichSpeichern();
		const kind = zeitraumFuer;
		const [von, bis] = [zeitraumVon, zeitraumBis];
		fragen({
			titel: fuerKind ? `${name(kind)} ist eingeteilt` : 'Du bist eingeteilt',
			liste: konflikte.map(dienstZeile),
			text: `Trägst du trotzdem ein, ${konflikte.length === 1 ? 'wird der Platz' : 'werden die Plätze'} wieder frei und die Minis-Verantwortlichen bekommen Bescheid.`,
			knopf: 'Trotzdem eintragen',
			aktion: () => zeitraumWirklichSpeichern(kind, von, bis)
		});
	}
	function zeitraumWirklichSpeichern(kind = zeitraumFuer, von = zeitraumVon, bis = zeitraumBis) {
		const ersatz = ersatzVorschau(kind, von, bis).length;
		const frei = bestaetigteExtrasIm(kind, von, bis).length;
		const umkehr = zeitraumMitExtras(kind, von, bis);
		if (umkehr)
			melden(
				`${
					ersatz
						? `Eingetragen. Für ${ersatz === 1 ? '1 Gottesdienst' : `${ersatz} Gottesdienste`} wird Ersatz gesucht.`
						: 'Eingetragen.'
				}${frei ? ' Die Minis-Verantwortlichen bekommen Bescheid.' : ''}`,
				{ rueckgaengig: umkehr }
			);
	}
</script>

<svelte:head><title>Minis · Jungschar-Hub</title></svelte:head>

<!-- Schmaler gemeinsamer Kopf (P9f2b §0b.1), wie im Leitungsraum; der Untertitel ist der Familien-Satz (§0b.3). -->
{#if bereich === 'meine'}
	<!-- P9f2c Teil B: „Meine Wochen“ vor dem Tageshimmel, der Kopf auf Glas. -->
	<Tageshimmel />
{/if}
<MinisKopf
	titel="Minis"
	{untertitel}
	glas={bereich === 'meine'}
	ueberzeile={bereich === 'meine' ? kontextZeile(new Date(uhr), gottesdienste) : null}
>
	{#snippet info()}
		<Erklaerung begriff="minis">
			<dl class="glossar">
				{#each minisGlossar as s (s)}
					<div>
						<dt>{wortschatz[s].name}</dt>
						<dd>{wortschatz[s].erklaerung}</dd>
					</div>
				{/each}
			</dl>
		</Erklaerung>
	{/snippet}
</MinisKopf>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			...(meineKinder.length ? [{ id: 'meine' as const, label: 'Meine Wochen' }] : []),
			{ id: 'plan', label: 'Plan' },
			{ id: 'vertretung', label: `Gesucht (${gesuchtAnzahl})` }
		]}
		bind:wert={bereich}
	/>
</div>

<!-- Status einer Abmeldung: Icon und Farbe, kurz. -->
{#snippet kindStatus(m: MeinMini)}
	{@const stand = abschiedStand(m.id)}
	{#if stand}
		<MinisStatus ton={stand.ton} text={stand.text} />
		{#if darfAbschiedZurueckziehen(m.id)}
			<ErfolgKnopf
				ton="neutral"
				variante="leise"
				ansage="Zurückgezogen"
				aria-label={fuerKind ? `Abschied von ${m.name} zurückziehen` : 'Abschied zurückziehen'}
				pruefen={() => darfAbschiedZurueckziehen(m.id)}
				onaktion={() => abschiedZurueck(m.id)}>Zurückziehen</ErfolgKnopf
			>
		{/if}
	{/if}
{/snippet}

{#snippet status(v: Vertretung)}
	{#if v.bestaetigt}
		<span class="status gut"
			><Icon name="circle-check" groesse="1.1em" /> {name(v.uebernimmt)} übernimmt</span
		>
	{:else if v.uebernimmt}
		<span class="status wartet"
			><Icon name="clock" groesse="1.1em" />
			{name(v.uebernimmt)} übernimmt, wartet auf Bestätigung</span
		>
	{:else}
		<span class="status gesucht"
			><Icon name="triangle-alert" groesse="1.1em" /> Vertretung gesucht</span
		>
	{/if}
{/snippet}

<!--
	Die Gottesdienste einer Woche (D3, Spez. §3.1): je Gottesdienst eine Zeile
	mit Datumsmarke im Ton der Zeit im Kirchenjahr, darunter bzw. daneben je
	eigenem Mini „… kann nicht“ (Umriss) oder der Status mit „Zurückziehen“.
-->
{#snippet woche(w: Dienstwoche, mitKnoepfen: boolean)}
	{@const eigene = eigeneIn(w)}
	<ul class="gottesdienste">
		{#each derWoche(w) as g (g.id)}
			{@const tag = g.start.slice(0, 10)}
			{@const zeilen = eigene.filter(
				(mini) => meldungVon(w, g, mini) || (mitKnoepfen && kommend(g))
			)}
			<li class="gd" class:feiertag={g.feiertag}>
				<div class="gd-zeile">
					<Zeile titel={g.titel} text="{uhrzeit(g.start)} · {g.ort}">
						{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
					</Zeile>
				</div>
				{#if zeilen.length}
					<div class="gd-aktionen">
						{#each zeilen as mini (mini)}
							{@const meldung = meldungVon(w, g, mini)}
							<div class="gd-mini">
								<!-- Der Knopf nennt den Namen schon: dann nur der Kreis. -->
								{#if mehrereMinis}<Namensmarke
										vorname={name(mini)}
										groesse={24}
										mitName={!!meldung}
									/>{/if}
								{#if meldung}
									{@render status(meldung)}
									{#if mitKnoepfen && !meldung.bestaetigt && kommend(g)}
										<Knopf
											variante="leise"
											aria-label="Abmeldung {fuerKind ? `von ${name(mini)} ` : ''}für {formatTag(
												g.start
											)} zurückziehen"
											onclick={() => meldungZurueck(meldung)}>Zurückziehen</Knopf
										>
									{/if}
								{:else}
									{@const text = kannNichtText(mini)}
									<Knopf
										aria-label="{text}: {formatTag(g.start)}"
										onclick={() => kannNichtFragen(w, g, mini)}>{text}</Knopf
									>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</li>
		{:else}
			<li class="leise keine">In dieser Woche stehen keine Gottesdienste im Kalender.</li>
		{/each}
	</ul>
{/snippet}

<!-- Kalender als Knopf mit ⓘ in der Knopfzeile der Bühne (D3, Spez. §3.1; P9f2b: mit Text). -->
{#snippet kalender()}
	{#if kalenderTermine.length}
		<span class="kalender">
			<Knopf variante="neben" onclick={inKalender}
				><Icon name="calendar" groesse={18} />In meinen Kalender</Knopf
			>
			<Erklaerung
				titel="Kalender-Datei"
				text="Der Kalender aktualisiert sich nicht von selbst. Nach einem neuen Plan oder einer Änderung bitte noch einmal übernehmen."
			/>
		</span>
	{/if}
{/snippet}

<!--
	Eine Woche als aufklappbare Zeile (D3, Spez. §3.2): Datumsmarke im Ton der
	Zeit, Zeitraum (bei mehreren Minis mit Namen), darunter Anzahl, Abstand und
	der Name der Zeit. Aufgeklappt folgen die Gottesdienste wie in der Bühne.
-->
{#snippet wochenZeile(w: Dienstwoche, mitKnoepfen: boolean, text: string)}
	{@const auf = offeneWochen.includes(w.id)}
	<li>
		<Zeile titel={wochenTitel(w)} {text} aufgeklappt={auf} onclick={() => wocheUmschalten(w.id)}>
			{#snippet vorne()}
				<!-- Der Zeitraum steht schon im Titel: die Marke nicht doppelt vorlesen. -->
				<span class="marke" aria-hidden="true"
					><Datumsmarke
						von={w.beginn}
						bis={wochenEnde(w.beginn)}
						ton={zeitFarbe[zeitDerWoche(w.beginn)]}
					/></span
				>
			{/snippet}
		</Zeile>
		{#if auf}
			<div class="aufgeklappt">
				{#if w.alle}<p class="leise">Woche für alle: Wir bitten alle Minis zu ministrieren.</p>{/if}
				{@render woche(w, mitKnoepfen && !w.alle)}
			</div>
		{/if}
	</li>
{/snippet}

<!--
	„Danach“ (P9f2a; P9f2b §0b.3): eine Zeile je Woche, bestätigtem
	Extra-Dienst oder Probe mit „Kommt“. Wochen klappen auf (dort „… kann
	nicht“), rechts der Abstand als Chip („in 3 Wo.“) bzw. „alle“.
-->
{#snippet danachZeile(e: DanachEintrag)}
	{#if e.art === 'woche'}
		{@const w = e.w}
		{@const auf = offeneWochen.includes(w.id)}
		<li>
			<button
				type="button"
				class="danach-zeile"
				aria-expanded={auf}
				onclick={() => wocheUmschalten(w.id)}
			>
				<span class="marke klein bereich" aria-hidden="true"
					><Datumsmarke
						von={w.beginn}
						bis={wochenEnde(w.beginn)}
						ton={zeitFarbe[zeitDerWoche(w.beginn)]}
					/></span
				>
				<span class="mitte">
					<span class="titel">{wochenTitel(w)}</span>
					<span class="text">{danachText(w)}</span>
				</span>
				{#if w.alle}<MinisStatus ton="alle" text="alle" />{:else}<span class="chip"
						>{abstand(w.beginn)}</span
					>{/if}
				<span class="pfeil" aria-hidden="true"
					><Icon name={auf ? 'chevron-up' : 'chevron-down'} groesse={18} /></span
				>
			</button>
			{#if auf}
				<div class="aufgeklappt">
					{#if w.alle}<p class="leise">
							Woche für alle: Wir bitten alle Minis zu ministrieren.
						</p>{/if}
					{@render woche(w, !w.alle)}
				</div>
			{/if}
		</li>
	{:else}
		{@const t = e.art === 'extra' ? e.s.termin : e.p.termin}
		{@const abgesagt = e.art === 'extra' ? e.s.abgesagt : e.p.abgesagt}
		{@const art =
			e.art === 'probe' && artWortNoetig(t.titel, e.p.art) ? `${PROBE_WORT[e.p.art]} · ` : ''}
		<li class:mit-aendern={e.art === 'probe' && !abgesagt}>
			<Zeile titel={t.titel} text="{art}{uhrzeit(t.start)} · {t.ort}">
				{#snippet vorne()}<span class="marke klein"
						><Datumsmarke datum={e.tag} ton={zeitFarbe[zeitAm(e.tag)]} /></span
					>{/snippet}
				{#snippet hinten()}{#if abgesagt}<MinisStatus
							ton="abgesagt"
							text="abgesagt"
						/>{:else if e.art === 'extra'}<MinisStatus
							ton="gut"
							text={dabeiText(e.s)}
						/>{:else}<span class="antwort-stand"
							><MinisStatus ton={kommtJemand(t.id) ? 'gut' : 'alle'} text={kommtText(t.id)} /><Knopf
								variante="leise"
								aria-label="Antwort ändern: {t.titel}, {formatTag(t.start)}"
								onclick={() => aendernOeffnen(t.id)}
								><span class="aendern-icon" aria-hidden="true"
									><Icon name="pencil" groesse={18} /></span
								><span class="aendern-wort">Ändern</span></Knopf
							></span
						>{/if}{/snippet}
			</Zeile>
		</li>
	{/if}
{/snippet}

<!-- „Bitte antworten“ (P9f2b §0b.3): die Knöpfe je Sache. -->
{#snippet antwortKnoepfe(s: AntwortSache)}
	{#if s.art === 'ferien' && s.beantwortet}
		<!-- Review W1: bis zur Frist änderbar. -->
		<Knopf variante="leise" aria-label="Ferienwochen ändern" onclick={() => (ferienOffen = true)}
			>Ändern</Knopf
		>
	{:else if s.art === 'ferien'}
		<Knopf
			variante={antwortenOffen > 1 ? 'neben' : 'haupt'}
			aria-label="Antworten"
			onclick={() => (ferienOffen = true)}>Antworten</Knopf
		>
	{:else}
		{@render terminKnoepfe(s)}
	{/if}
{/snippet}

{#snippet terminKnoepfe(s: Exclude<AntwortSache, { art: 'ferien' }>)}
	{@const fuer = fuerKind ? `: ${name(s.miniId)}` : ''}
	{@const wann = `${s.titel}, ${formatTag(s.start)}`}
	{@const variante = antwortSachen.length > 1 ? 'neben' : 'haupt'}
	{#if s.art === 'probe'}
		<div
			class="antwort-paar"
			role="group"
			aria-label="{name(s.miniId)}: kommt zur {PROBE_WORT[s.probeArt]}?"
		>
			<ErfolgKnopf
				{variante}
				ansage="Danke für die Antwort"
				pruefen={() => probeAntwort(s.terminId, s.miniId) === undefined}
				gesperrt={laeuftAntwort === s.id}
				onlaeuft={laeuftIn(s.id)}
				fokusZiel={nachAntwort}
				onaktion={() => probeAntworten(s.terminId, s.miniId, true)}>Kommt</ErfolgKnopf
			>
			<ErfolgKnopf
				variante="neben"
				ton="neutral"
				ansage="Danke für die Antwort"
				pruefen={() => probeAntwort(s.terminId, s.miniId) === undefined}
				gesperrt={laeuftAntwort === s.id}
				onlaeuft={laeuftIn(s.id)}
				fokusZiel={nachAntwort}
				onaktion={() => probeAntworten(s.terminId, s.miniId, false)}>Kommt nicht</ErfolgKnopf
			>
		</div>
	{:else}
		<ErfolgKnopf
			{variante}
			aria-label="Passt{fuer} ({wann})"
			ansage="Danke, eingetragen"
			pruefen={() => darfPassen(s.terminId, s.miniId)}
			gesperrt={laeuftAntwort === s.id}
			onlaeuft={laeuftIn(s.id)}
			fokusZiel={nachAntwort}
			onaktion={() => extraPasstFuer(s.terminId, s.miniId)}>Passt</ErfolgKnopf
		>
		<Knopf
			variante="leise"
			aria-label="Geht nicht{fuer} ({wann})"
			aria-disabled={laeuftAntwort === s.id || undefined}
			onclick={() => {
				if (laeuftAntwort !== s.id) extraGehtNichtFuer(s.terminId, s.miniId);
			}}>Geht nicht</Knopf
		>
	{/if}
{/snippet}

<!-- Mehrere Kinder (P9f2b §0b.3): die übrigen Kinder mit kommender Woche, eingeklappt. -->
{#snippet weitereKinderTeil()}
	<div class="weitere-kinder">
		<button
			type="button"
			class="weitere-knopf"
			aria-expanded={weitereKinderAuf}
			onclick={() => (weitereKinderAuf = !weitereKinderAuf)}
			>Weitere Kinder ({weitereKinder.length})<Icon
				name={weitereKinderAuf ? 'chevron-up' : 'chevron-down'}
				groesse={18}
			/></button
		>
		{#if weitereKinderAuf}
			<ul class="zeilen innen-weiss">
				{#each weitereKinder as k (k.mini)}
					{@render wochenZeile(k.woche, true, `${name(k.mini)} · ${abstand(k.woche.beginn)}`)}
				{/each}
			</ul>
		{/if}
	</div>
{/snippet}

<!-- „Vor dem Dienst“ in der Dienst-Karte (P9f2b §1.2). -->
{#snippet vorDienstTeil()}
	{#if vorDienstHier}
		<VorDemDienst
			text={vorDienstHier.text}
			zeitraum={wochenZeitraumLang(vorDienstHier.woche.beginn)}
			kinder={vorDienstHier.kinder.map((k) => ({ name: name(k.id), gewand: k.gewand }))}
			oberminis={vorDienstHier.oberminis.map(name)}
			{fuerKind}
		/>
	{/if}
{/snippet}

<!-- Obermini: „Wer war da?“ in der Dienst-Karte (P9f1, Spez. §1). -->
{#snippet abhakenTeil()}
	{#if abhakbar.length || eingetragen.length}
		<p class="abhaken-titel" id="abhaken-titel">Schon vorbei: Wer war da?</p>
		<ul class="abhaken" aria-labelledby="abhaken-titel">
			{#each abhakbar as e (e.gottesdienst.id)}
				<li class="abhaken-zeile">
					<span>{wann(e.gottesdienst)} · {e.gottesdienst.titel}</span>
					<Knopf onclick={() => abhakenOeffnen(e.gottesdienst.id)}
						><Icon name="user-check" groesse={18} />Wer war da? Abhaken</Knopf
					>
				</li>
			{/each}
			{#each eingetragen as g (g.id)}
				<li class="abhaken-zeile danke">
					<span>{wann(g)} · {g.titel}</span>
					<span class="danke-marke"><Icon name="check" groesse={16} />Danke, eingetragen</span>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#if bereich === 'meine'}
	<!--
		„Meine Wochen“ (P9f2b §0b.3): am Handy eine Spalte (Bitte antworten,
		Nächste Dienstwoche, Mehr, Danach, Gesucht-Hinweis), ab 1024 px
		Inhaltsbreite zwei Spalten (1,35 : 1). Gemessen wird der Inhalt.
	-->
	<div class="meine-rahmen">
		<div class="meine">
			<div class="spalte">
				<BitteAntworten
					sachen={antwortSachen}
					{name}
					mitNamen={fuerKind}
					zeile={antwortKnoepfe}
					ziel={antwortZiel}
					bind:kopf={antwortenKopf}
				/>
				{#if stand.zustand === 'keine' && !stand.vertretung}
					<Leer
						bild="kalender-leer"
						titel={vergangene.length ? 'Gerade keine Dienstwoche' : 'Noch keine Dienstwoche'}
						text="Sobald der Plan veröffentlicht ist, steht die nächste Woche hier."
					>
						{#snippet aktion()}
							<Knopf variante="leise" onclick={() => (bereich = 'plan')}>Zum Plan</Knopf>
							<!-- Proben und bestätigte Extra-Dienste gibt es auch ohne Dienstwoche. -->
							{@render kalender()}
						{/snippet}
					</Leer>
					<!-- P9f2c Teil B: auch ohne Dienstkarte auf Glas (vor dem Tageshimmel). -->
					<div class="glas-teil">{@render abhakenTeil()}</div>
				{:else}
					<DienstKarte
						kompakt
						dran={stand}
						namen={kartenNamen}
						{mitWem}
						{heute}
						aktionen={kalenderTermine.length ? kalender : undefined}
						weitere={weitereKinder.length ? weitereKinderTeil : undefined}
						team={kartenWoche && !kartenWoche.alle ? teamDerWoche(kartenWoche) : undefined}
						zusatz={vorDienstHier ? vorDienstTeil : undefined}
					>
						{#if kartenWoche}{@render woche(kartenWoche, !kartenWoche.alle)}{/if}
						{@render abhakenTeil()}
					</DienstKarte>
				{/if}
			</div>

			<div class="spalte">
				<MeineMinis
					minis={meineMinisListe}
					{fuerKind}
					chips={miniChips}
					menue={miniMenue}
					status={kindStatus}
				/>

				{#if danachVorne.length}
					<section class="teil" aria-labelledby="danach-titel">
						<div class="ueberzeile-zeile">
							<h2 class="ueberzeile" id="danach-titel" tabindex="-1" bind:this={danachKopf}>
								Danach
							</h2>
							<button type="button" class="link-knopf" onclick={() => (bereich = 'plan')}
								>Ganzer Plan<Icon name="chevron-right" groesse={16} /></button
							>
						</div>
						<ul class="karte zeilen">
							{#each danachVorne as e (danachSchluessel(e))}
								{@render danachZeile(e)}
							{/each}
							{#if danachWochen.length > 2}
								<li>
									<Zeile
										titel="Alle weiteren Wochen ({danachWochen.length - 2})"
										aufgeklappt={alleWeiteren}
										onclick={() => (alleWeiteren = !alleWeiteren)}
									/>
								</li>
								{#if alleWeiteren}
									{#each danachHinten as e (danachSchluessel(e))}
										{@render danachZeile(e)}
									{/each}
								{/if}
							{/if}
						</ul>
					</section>
				{/if}

				<GesuchtHinweis
					anzahl={gesuchtAnzahl}
					kurz={gesuchtKurz}
					onansehen={() => (bereich = 'vertretung')}
				/>
			</div>
		</div>
	</div>
{:else if bereich === 'plan'}
	<!-- P9c: der Plan als Katalog mit Archiv; gedruckt wird die gewählte Ausgabe (P9c2: im „⋯“). -->
	<MinisKatalog
		ausgaben={demo.ausgaben}
		wochen={veroeffentlicht}
		{gottesdienste}
		minis={alle}
		{heute}
		eigeneMinis={minis}
		eigeneText={fuerKind ? 'eure Dienstwoche' : 'deine Dienstwoche'}
		ondrucken={druckAusgabe ? () => window.print() : undefined}
		onkalender={kalenderTermine.length ? inKalender : undefined}
		onwahl={(id) => (gewaehlt = id)}
		ferienwoche={istFerienwocheJetzt}
		geaendert={demo.minisGeaendert}
	/>
	{#if druckAusgabe}
		<PlanDruck
			titel={ausgabeTitelVon(druckAusgabe, veroeffentlicht)}
			gruss={druckAusgabe.gruss}
			wochen={wochenDerAusgabe(druckAusgabe, veroeffentlicht)}
			{gottesdienste}
			{namen}
			{inVorbereitung}
			{oberminis}
		/>
	{/if}
{:else if bereich === 'vertretung'}
	<!--
		Reiter „Gesucht“ (D3, Spez. §4; P9f2a §2.1): eine Liste nach Beginn, je
		Gottesdienst eine Karte mit Datumsmarke, darin je Abmeldung eine Zeile,
		dazwischen die Karten der Extra-Dienste. „… übernimmt“ als Umriss:
		Mehrere gefüllte Knöpfe untereinander wären laut (Designbild „Ein
		gefüllter Knopf je Ansicht“).
	-->
	<div class="vertretung stapel-abschnitte">
		<div class="stapel-karte">
			<InfoBox
				>Hier steht, wo Minis gebraucht werden: Abmeldungen und Extra-Dienste wie Hochzeiten oder
				Begräbnisse. Die Minis-Verantwortlichen bestätigen jede Meldung.</InfoBox
			>
			{#if mehrereMinis && offene.length}
				<div class="wer-wahl">
					<label for="wer-{uid}">Wer übernimmt?</label>
					<select id="wer-{uid}" bind:value={uebernehmerWahl}>
						{#each minis as mini (mini)}
							<option value={mini}>{name(mini)}</option>
						{/each}
					</select>
				</div>
			{/if}
		</div>

		{#if gesuchtListe.length === 0}
			<Leer
				bild="kalender-erledigt"
				titel="Gerade wird niemand gesucht"
				text="Sobald jemand gebraucht wird, steht es hier."
			/>
		{:else}
			<ul class="liste">
				{#each gesuchtListe as e (e.art === 'extra' ? e.s.termin.id : e.gruppe.g.id)}
					{#if e.art === 'extra'}
						{@const s = e.s}
						{@const tag = s.termin.start.slice(0, 10)}
						<li id="extra-{s.termin.id}" tabindex="-1">
							<ExtraKarte
								sicht={s}
								{minis}
								{name}
								{fuerKind}
								darf={(mini) => darfIchMelden(s.termin.id, mini)}
								verhindert={(mini) => verhindertAm(planZeitraeume(), mini, tag)}
								onmelden={(mini) => extraMeldenFuer(s.termin.id, mini)}
								onzurueckziehen={(mini) => extraZurueck(s.termin.id, mini)}
								onpasst={(mini) => extraPasstFuer(s.termin.id, mini)}
								ongehtnicht={(mini) => extraGehtNichtFuer(s.termin.id, mini)}
							/>
						</li>
					{:else}
						{@const gruppe = e.gruppe}
						{@const tag = gruppe.g.start.slice(0, 10)}
						<li class="karte vertretung-karte" class:feiertag-karte={gruppe.g.feiertag}>
							<div class="vk-kopf">
								<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />
								<div class="vk-worte">
									<h2>{gruppe.g.titel}</h2>
									<span class="leise">{uhrzeit(gruppe.g.start)} · {gruppe.g.ort}</span>
								</div>
							</div>
							<ul class="innen">
								{#each gruppe.liste as v (v.id)}
									{@const darf = minis.length > 0 && darfIch(v)}
									<li class="gd mit-marke">
										<div class="gd-zeile">
											<Zeile
												titel="{name(v.von)} kann nicht"
												text={minis.length && !darf
													? 'Schon eingeteilt oder verhindert'
													: undefined}
											>
												{#snippet vorne()}
													<span class="marke" aria-hidden="true"
														><Namensmarke vorname={name(v.von)} mitName={false} /></span
													>
												{/snippet}
											</Zeile>
										</div>
										{#if darf}
											<div class="gd-aktionen">
												<Knopf
													aria-label="{uebernehmenText}: {formatTag(gruppe.g.start)} für {name(
														v.von
													)}"
													onclick={() => uebernehmenFragen(v, gruppe.g)}>{uebernehmenText}</Knopf
												>
											</div>
										{/if}
									</li>
								{/each}
							</ul>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}

		{#if eigeneUebernahmen.length}
			<section class="teil" aria-labelledby="uebernahmen-titel">
				<h2 class="ueberzeile" id="uebernahmen-titel">{uebernahmenTitel}</h2>
				<ul class="karte zeilen">
					{#each eigeneUebernahmen as v (v.id)}
						{@const g = gd(v.gottesdienstId)!}
						{@const tag = g.start.slice(0, 10)}
						<li class="gd">
							<div class="gd-zeile">
								<Zeile titel={g.titel} text="{uhrzeit(g.start)} · für {name(v.von)}">
									{#snippet vorne()}<Datumsmarke
											datum={tag}
											ton={zeitFarbe[zeitAm(tag)]}
										/>{/snippet}
								</Zeile>
							</div>
							<div class="gd-aktionen">
								<div class="gd-mini">
									{@render status(v)}
									{#if !v.bestaetigt && kommend(g)}
										<Knopf
											variante="leise"
											aria-label="Übernahme am {formatTag(g.start)} für {name(v.von)} zurückziehen"
											onclick={() => uebernahmeZurueck(v)}>Zurückziehen</Knopf
										>
									{/if}
								</div>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
{/if}

{#if abhaken}
	{#key abhakenNr}
		<WerWarDa
			bind:offen={abhakenOffen}
			start={abhaken.gottesdienst.start}
			untertitel="{formatUhrzeit(abhaken.gottesdienst.start)} · {abhaken.gottesdienst.titel}"
			eingeteilt={sortiert(abhaken.eingeteilt)}
			{namen}
			onspeichern={abhakenSpeichern}
		/>
	{/key}
{/if}

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		groesse="klein"
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
		fokusZiel={frage.fokus}
	>
		{#if frage.liste?.length}
			<ul class="frage-liste">
				{#each frage.liste as zeile (zeile)}<li>{zeile}</li>{/each}
			</ul>
		{/if}
		<p class="dialog-text">{frage.text}</p>
		{#if frage.hinweis}<InfoBox art="achtung">{frage.hinweis}</InfoBox>{/if}
	</Bestaetigung>
{/if}

<!--
	Review K2: Antwort zu einer Probe ändern (mittel). Je Kind „Kommt“ und
	„Kommt nicht“ mit `aria-pressed`; der Dialog bleibt offen, „Fertig“ schließt.
-->
{#if aendernProbe}
	{@const t = aendernProbe.termin}
	<Bestaetigung
		bind:offen={aendernOffen}
		titel={t.titel}
		groesse="mittel"
		icon={PROBE_ICON[aendernProbe.art]}
		erklaerung="{artWortNoetig(t.titel, aendernProbe.art)
			? `${PROBE_WORT[aendernProbe.art]} · `
			: ''}{formatTag(t.start)} · {uhrzeit(t.start)} · {t.ort}"
		abbrechen={false}
		bestaetigenText="Fertig"
		onbestaetigen={() => {}}
	>
		<div class="aendern">
			{#each beantwortet(t.id).length ? minis : [] as mini (mini)}
				{@const jetzt = probeAntwort(t.id, mini)}
				<div
					class="antwort-paar"
					role="group"
					aria-label="{fuerKind ? name(mini) : 'Ich'}: {fuerKind
						? 'kommt'
						: 'komme'} zur {PROBE_WORT[aendernProbe.art]}?"
				>
					{#if fuerKind}<span class="aendern-name">{name(mini)}</span>{/if}
					<ErfolgKnopf
						variante={jetzt === true ? 'haupt' : 'neben'}
						aria-pressed={jetzt === true}
						ansage="Geändert"
						pruefen={() => jetzt !== true}
						onaktion={() => {
							if (probeAntwort(t.id, mini) !== true) probeAntworten(t.id, mini, true);
						}}>Kommt</ErfolgKnopf
					>
					<ErfolgKnopf
						variante={jetzt === false ? 'haupt' : 'neben'}
						ton="neutral"
						aria-pressed={jetzt === false}
						ansage="Geändert"
						pruefen={() => jetzt !== false}
						onaktion={() => {
							if (probeAntwort(t.id, mini) !== false) probeAntworten(t.id, mini, false);
						}}>Kommt nicht</ErfolgKnopf
					>
				</div>
			{/each}
		</div>
	</Bestaetigung>
{/if}

<!-- P9f2b §2.2: Ferien-Abfrage aus „Bitte antworten“. -->
{#if ferienAbfrage}
	<FerienAbfrageDialog
		bind:offen={ferienOffen}
		abfrage={ferienAbfrage}
		{name}
		{fuerKind}
		darf={darfFerienAntworten}
		darfNirgends={darfNirgendsWeg()}
		onspeichern={ferienSpeichern}
		onnirgends={ferienNirgends}
		onfertig={ferienFertig}
	/>
{/if}

<!-- P9f2b §3.1: „Hört auf“ aus dem ⋯-Menü in „Meine Minis“. -->
{#if abschiedKind}
	{@const kind = abschiedKind}
	{#key abschiedNr}
		<AbschiedDialog
			bind:offen={abschiedOffen}
			name={name(kind)}
			fuer="familie"
			eigenesKonto={!fuerKind}
			{heute}
			onmelden={(e) => abschiedSpeichern(kind, e)}
		/>
	{/key}
{/if}
<!-- P9f2b §1.1: Gewand aus dem Chip in „Meine Minis“. -->
{#if gewandKind}
	{@const kind = gewandKind}
	<GewandDialog
		bind:offen={gewandOffen}
		name={name(kind)}
		{fuerKind}
		gewand={gewandVon(kind)}
		gemeldet={!!offeneGewandMeldung(kind)}
		darfMelden={darfGewandMelden(kind)}
		darfZurueckziehen={darfGewandZurueckziehen(kind)}
		onmelden={() => gewandMeldenFuer(kind)}
		onzurueck={() => gewandZurueckFuer(kind)}
	/>
{/if}
<!-- P9f2b §0b.3: „Abwesenheiten“ aus „Meine Minis“ (Verlauf ist eine Unterseite, §4.2). -->
{#if zeitraeumeKind}
	<ZeitraeumeDialog
		bind:offen={zeitraeumeOffen}
		name={fuerKind ? name(zeitraeumeKind) : ''}
		zeitraeume={zeitraeumeVon(zeitraeumeKind)}
		erklaerung={zeitraumErklaerung(zeitraeumeKind)}
		oneintragen={() => zeitraumOeffnen(zeitraeumeKind)}
		onloeschen={(id) => {
			const z = demo.zeitraeume.find((x) => x.id === id);
			if (z) zeitraumLoeschenFragen(z.id, z.von, z.bis);
		}}
	/>
{/if}

<Bestaetigung
	bind:offen={zeitraumOffen}
	titel="Abwesenheit eintragen"
	groesse="mittel"
	icon="calendar-x"
	erklaerung="Urlaub, Skikurs, Prüfungen: In dieser Zeit wird niemand eingeteilt."
	bestaetigenText="Eintragen"
	pruefen={zeitraumPruefen}
	onbestaetigen={zeitraumSpeichern}
>
	<div class="felder">
		{#if mehrereMinis}
			<label class="feld">
				<span>Für wen?</span>
				<select bind:value={zeitraumMini}>
					{#each minis as mini (mini)}
						<option value={mini}>{name(mini)}</option>
					{/each}
				</select>
			</label>
		{:else if fuerKind}
			<p class="dialog-text">Für {name(minis[0])}</p>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input type="date" bind:value={zeitraumVon} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={zeitraumBis} min={zeitraumVon || heute} />
			</label>
		</div>
		{#if zeitraumFehler}<p class="fehler" role="alert">{zeitraumFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const g = gd(v.gottesdienstId)}
						{#if g}<li>{wann(g)} · {g.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<div class="offiziell">
	<OffiziellLink name="Mini-App der KJSÖ" url="https://einteilung.minis.at" />
</div>

<style>
	/* Betroffene Dienste in einer Rückfrage (Nachtrag 20.11.): eine Zeile je Dienst, fett. */
	.frage-liste {
		margin: 0 0 var(--abstand-2);
		padding-left: 1.2em;
		font-weight: 700;
	}
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		align-items: start;
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	/*
	 * „Meine Wochen“ (P9f2b §0b.3): eine Spalte am Handy, ab 1024 px
	 * Inhaltsbreite zwei Spalten im Verhältnis 1,35 : 1 (Container-Query auf
	 * den Rahmen, nicht das Fenster). Wie „Heute“ im Leitungsraum.
	 */
	.meine-rahmen {
		container-type: inline-size;
	}
	.meine,
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		min-width: 0;
	}
	@container (min-width: 1024px) {
		.meine {
			display: grid;
			grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
			gap: var(--abstand-karten);
			align-items: start;
		}
	}
	/* Überzeile mit Link-Knopf rechts („Ganzer Plan“). */
	.ueberzeile-zeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 24px;
	}
	/*
	 * P9f2c Teil B: In „Meine Wochen“ steht die Seite vor dem Tageshimmel.
	 * Freier Text (Überzeilen, „Ganzer Plan“, Hinweis auf die Mini-App)
	 * bekommt dort Glas, damit er auch abends und nachts lesbar bleibt.
	 */
	.meine-rahmen :global(h2.ueberzeile:not(.ueberzeile-zeile *)) {
		align-self: flex-start;
		padding: 2px var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}
	.meine-rahmen .ueberzeile-zeile {
		padding: 0 var(--abstand-1) 0 var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}
	.glas-teil {
		padding: var(--abstand-3);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
	}
	.glas-teil:empty {
		display: none;
	}
	:global(.rahmen:has(.tageshimmel)) .offiziell {
		align-self: flex-start;
		width: fit-content;
		max-width: 100%;
		box-sizing: border-box;
		padding: var(--abstand-1) var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--glas);
	}
	.link-knopf {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		min-height: 44px;
		margin: -10px 0;
		padding: 0 var(--abstand-1);
		border: 0;
		border-radius: var(--radius-mittel);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.link-knopf:is(:hover, :focus-visible) {
		background: var(--akzent-hell);
	}
	/* Danach: eine Zeile je Woche, ganz klickbar, rechts Chip und Pfeil (wie `Zeile`). */
	.danach-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2);
		border: 0;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.danach-zeile:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.mitte {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.mitte .titel {
		font-weight: 700;
		font-size: 15px;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.mitte .text {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--text-leise);
	}
	/* Abstand als ruhiger Chip (keine Statusaussage, darum kein MinisStatus). */
	.chip {
		flex-shrink: 0;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--farbe-petrol-50);
		color: var(--akzent-dunkel);
		font-size: 11px;
		font-weight: 700;
		white-space: nowrap;
	}
	/* Kompakte Datumsmarke (40 px) in „Danach“, wie in „Bitte erledigen“. */
	.marke.klein :global(.datumsmarke) {
		flex-basis: 40px;
		width: 40px;
		height: 40px;
		border-radius: 10px;
	}
	.marke.klein :global(.datumsmarke .unten) {
		font-size: 15px;
	}
	.marke.klein :global(.datumsmarke .oben) {
		font-size: 10px;
	}
	/* Zeitraum („20–26“) in 40 px: kleinere Ziffern, damit nichts abgeschnitten wird. */
	.marke.bereich :global(.datumsmarke .unten) {
		font-size: 12px;
		letter-spacing: -0.02em;
	}
	/* Mehrere Kinder: „Weitere Kinder (n)“ in der Dienst-Karte. */
	.weitere-kinder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.weitere-knopf {
		display: inline-flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 0;
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.weitere-knopf:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.innen-weiss {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.antwort-paar {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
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
	/* Karte mit Zeilen: Rand statt Schatten, Zeilen mit 4 px Abstand. */
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		gap: var(--abstand-1);
		border: 1px solid var(--farbe-linie);
	}
	.zeilen > li {
		min-width: 0;
	}
	/* Aufgeklappter Inhalt einer Zeile, bündig mit ihrem Text. */
	.aufgeklappt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-2) var(--abstand-3);
	}
	.marke {
		display: inline-flex;
	}
	/* Vorne eine Namensmarke (28 px) statt einer Datumsmarke (48 px). */
	.mit-marke {
		--einzug: 28px;
	}
	.vertretung-karte {
		gap: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
	}
	.vk-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.vk-worte {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.innen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.abhaken-titel {
		margin: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.abhaken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.abhaken-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
	}
	.danke-marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.kalender {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	/* Gottesdienste: weiße innere Fläche in der Bühne bzw. Karte (Spez. §3.1). */
	.gottesdienste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.gd {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.gd:first-child {
		border-top: none;
	}
	.gd-zeile {
		flex: 1;
		min-width: 0;
	}
	/* Knöpfe und Status am Handy unter dem Text, bündig mit ihm (Marke 48 + Abstände). */
	.gd-aktionen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-2) var(--abstand-2)
			calc(var(--einzug, 48px) + var(--abstand-3) + var(--abstand-2));
		min-width: 0;
	}
	@media (min-width: 600px) {
		.gd {
			flex-direction: row;
			align-items: center;
		}
		.gd-aktionen {
			align-items: flex-end;
			padding: 0 var(--abstand-2) 0 0;
			max-width: 50%;
		}
	}
	.gd-mini {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	.keine {
		padding: var(--abstand-2) var(--abstand-3);
	}
	/* Feiertage wie am Papierplan rot hervorgehoben. */
	.feiertag :global(.titel),
	.feiertag-karte h2 {
		color: var(--farbe-wappen-rot);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: 14px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.status.gut {
		color: var(--erfolg);
	}
	.status.wartet {
		color: var(--hinweis-text);
	}
	.status.gesucht {
		color: var(--warnung);
	}
	/* Review K2: Chip und „Ändern“ rechts in der Danach-Zeile, darunter im Dialog je Kind. */
	.antwort-stand {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--abstand-1);
	}
	/*
	 * Block-0-Nachtrag (Handy): In schmalen Zeilen drückten Chip und „Ändern“
	 * den Probentitel zusammen („Minis-/Probe“). Dort steht „Ändern“ nur als
	 * Stift (44 px Ziel, Name bleibt „Antwort ändern: …“).
	 */
	.mit-aendern {
		container-type: inline-size;
	}
	.aendern-icon {
		display: none;
	}
	@container (max-width: 400px) {
		.aendern-icon {
			display: inline-flex;
		}
		.aendern-wort {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.antwort-stand :global(.knopf) {
			min-width: 44px;
			padding: 0;
		}
	}
	.aendern {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.aendern-name {
		flex: 1 1 100%;
		font-weight: 700;
	}

	.wer-wahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.wer-wahl label {
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	select,
	input[type='date'] {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.glossar {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	dt {
		font-weight: 700;
		color: var(--text);
	}
	dd {
		margin: 0;
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
		min-width: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
	.offiziell {
		padding-top: var(--abstand-5);
	}
</style>
