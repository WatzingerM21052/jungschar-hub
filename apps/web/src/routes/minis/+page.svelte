<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import OffiziellLink from '#lib/components/OffiziellLink.svelte';
	import DienstKarte from '#lib/components/minis/DienstKarte.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import ExtraKarte from '#lib/components/minis/extras/ExtraKarte.svelte';
	import ProbenTeil from '#lib/components/minis/extras/ProbenTeil.svelte';
	import WerWarDa from '#lib/components/minis/WerWarDa.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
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
		alleMinis,
		ersatzVorschau,
		jetztLokal,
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
		type Abhaken
	} from '#lib/demo/minisAnwesenheit.svelte.ts';
	import {
		bestaetigteExtrasIm,
		darfIchMelden,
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
		zeitraumMitExtras
	} from '#lib/demo/minisExtras.svelte.ts';
	import { szeneBild, vignetteBild } from '#lib/bilder.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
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
	import { abstandText, dran as dranVon, eigeneDienste, uhrzeit } from '#lib/minis/dran.ts';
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

	const minis = $derived(meineMiniIds());
	const mehrereMinis = $derived(minis.length > 1);
	/*
	 * P9a-Fix W2: Eltern sprechen immer in der 3. Person über ihr Kind („Jonas
	 * kann nicht“), Jugendliche und Mitglieder in „ich/du“. Bei mehreren eigenen
	 * Minis steht immer der Name dabei.
	 */
	const fuerKind = $derived(istElternKonto() || mehrereMinis);
	const alle = $derived(alleMinis());
	const namen = $derived(new Map(alle.map((m) => [m.id, m.name])));
	const name = (id: string | undefined) => (id ? (namen.get(id) ?? 'Unbekannt') : '');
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
	 * (Glocke „Eingeteilt: … – passt das?“, Nachtrag F7), `#extra-<Termin>`
	 * holt dann die Karte des Extra-Dienstes in den Blick und setzt den Fokus
	 * darauf. Sonst ändert die Adresse nichts. Auch wenn die Seite schon offen
	 * ist (Tipp in der Glocke auf /minis), greift es beim Wechsel der Adresse.
	 */
	/*
	 * Review K4: nur auf Parameter + Sprungmarke reagieren (nicht auf jede
	 * URL-Änderung) und beides danach aus der Adresse nehmen. So springt ein
	 * späteres Shallow Routing den Reiter nicht zurück, und ein zweiter Tipp
	 * auf dieselbe Glocken-Meldung führt wieder zur Karte.
	 */
	const sprung = $derived(page.url.search + page.url.hash);
	$effect(() => {
		const url = new URL(sprung, 'http://x');
		if (url.searchParams.get('bereich') !== 'vertretung') return;
		bereich = 'vertretung';
		const ziel = url.hash.slice(1);
		tick().then(() => {
			if (ziel.startsWith('extra-')) {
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
	const kartenNamen = $derived(fuerKind && stand.zustand !== 'keine' ? stand.minis.map(name) : []);
	const weitere = $derived(kommende.filter((w) => w.id !== kartenWoche?.id));
	// D3 (Spez. §3.1): „Mit wem“ – die übrigen Minis der Woche, Namen wie im Plan.
	const mitWem = $derived(
		kartenWoche && !kartenWoche.alle
			? kartenWoche.minis.filter((id) => !minis.includes(id)).map(name)
			: []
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
	const proben = $derived(minis.length ? probenKommend() : []);
	function probeAntworten(terminId: string, mini: string, kommt: boolean) {
		const umkehr = probeBeantworten(terminId, mini, kommt);
		if (umkehr) melden('Danke für die Antwort.', { rueckgaengig: umkehr });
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
	const vergangene = $derived(meineWochen.filter((w) => !offen(w)));
	const eigeneIn = (w: Dienstwoche) => w.minis.filter((id) => minis.includes(id));

	// D3 (Spez. §3.2, §3.4): aufklappbare Wochen in „Danach“ und „Vergangene Wochen“.
	let offeneWochen = $state<string[]>([]);
	let alleWeiteren = $state(false);
	let zeitraumAuf = $state(false);
	let vergangenAuf = $state(false);
	function wocheUmschalten(id: string) {
		offeneWochen = offeneWochen.includes(id)
			? offeneWochen.filter((x) => x !== id)
			: [...offeneWochen, id];
	}
	const wochenTitel = (w: Dienstwoche) =>
		`${wochenZeitraumLang(w.beginn)}${mehrereMinis && !w.alle ? ` · ${eigeneIn(w).map(name).join(', ')}` : ''}`;
	const tageBis = (tag: string) =>
		Math.round((Date.parse(`${tag}T12:00`) - Date.parse(`${heute}T12:00`)) / 864e5);
	/** „ab morgen“, „in 5 Tagen“, „in 1 Woche“, „in 4 Wochen“ (unter 7 Tagen wie die Bühne). */
	function abstand(beginn: string): string {
		const tage = tageBis(beginn);
		if (tage <= 0) return 'diese Woche';
		if (tage < 7) return abstandText(tage);
		return `in ${mehrzahl(Math.round(tage / 7), 'Woche', 'Wochen')}`;
	}
	const anzahlText = (w: Dienstwoche, kommendeWoche = true) => {
		const n = derWoche(w).length;
		if (n) return mehrzahl(n, 'Gottesdienst', 'Gottesdienste');
		return kommendeWoche ? 'Noch keine Gottesdienste' : 'Keine Gottesdienste im Kalender';
	};
	/** Danach: „2 Gottesdienste · in 4 Wochen · Advent“, bei Wochen für alle „Woche für alle“. */
	const danachText = (w: Dienstwoche) =>
		`${w.alle ? 'Woche für alle' : anzahlText(w)} · ${abstand(w.beginn)} · ${zeitKurz[zeitDerWoche(w.beginn)]}`;
	/*
	 * „Danach“ (P9f2a, Spez. §2.2): Wochen und bestätigte Extra-Dienste nach
	 * Datum. Sichtbar bis zur zweiten Woche, der Rest unter „Alle weiteren
	 * Wochen (n)“; n zählt nur Wochen.
	 */
	type DanachEintrag =
		{ art: 'woche'; tag: string; w: Dienstwoche } | { art: 'extra'; tag: string; s: ExtraSicht };
	const nachTag = (liste: DanachEintrag[]) =>
		liste.sort((a, b) => a.tag.localeCompare(b.tag) || (a.art === 'woche' ? -1 : 1));
	const extraTag = (s: ExtraSicht) => s.termin.start.slice(0, 10);
	const danachGrenze = $derived(weitere[2]?.beginn);
	const danachVorne = $derived(
		nachTag([
			...weitere.slice(0, 2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...extrasDabei
				.filter((s) => !danachGrenze || extraTag(s) < danachGrenze)
				.map((s): DanachEintrag => ({ art: 'extra', tag: extraTag(s), s }))
		])
	);
	const danachHinten = $derived(
		nachTag([
			...weitere.slice(2).map((w): DanachEintrag => ({ art: 'woche', tag: w.beginn, w })),
			...extrasDabei
				.filter((s) => !!danachGrenze && extraTag(s) >= danachGrenze)
				.map((s): DanachEintrag => ({ art: 'extra', tag: extraTag(s), s }))
		])
	);
	const dabeiText = (s: ExtraSicht) => {
		const wer = minis.filter((mini) => istDabei(s, mini)).map(name);
		if (!fuerKind) return 'Du bist dabei';
		return `${wer.join(' und ')} ${wer.length > 1 ? 'sind' : 'ist'} dabei`;
	};
	const vergangenText = (w: Dienstwoche) =>
		`${w.alle ? 'Woche für alle' : anzahlText(w, false)} · ${zeitKurz[zeitDerWoche(w.beginn)]}`;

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
			zeitraeume: demo.zeitraeume
		});
	}
	/*
	 * D3 (Spez. §3.3): „Vertretung gesucht“ in „Meine Wochen“ nur, wenn eines
	 * der eigenen Minis die früheste solche offene Vertretung übernehmen darf.
	 */
	const darfEinesDerMinis = (v: Vertretung) => {
		const woche = demo.dienstwochen.find((w) => w.id === v.dienstwocheId);
		const g = gd(v.gottesdienstId);
		return (
			!!woche &&
			!!g &&
			minis.some((miniId) =>
				darfUebernehmen({
					vertretung: v,
					miniId,
					woche,
					gottesdienst: g,
					vertretungen: demo.vertretungen,
					zeitraeume: demo.zeitraeume
				})
			)
		);
	};
	const gesucht = $derived(offene.find(darfEinesDerMinis));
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
				const umkehr = extraGehtNicht(terminId, mini);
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
	};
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

	// Wann ich nicht kann: Zeiträume der eigenen Minis.
	// Mit Leerraum an beiden Seiten (Svelte kürzt Rand-Leerraum am Blockende).
	const TRENNER = ' · ';
	const tagKurz = (tag: string) => formatTag(`${tag}T12:00`);
	const meineZeitraeume = $derived(
		demo.zeitraeume
			.filter((z) => minis.includes(z.miniId))
			.sort((a, b) => a.von.localeCompare(b.von))
	);
	const zeitraumTitel = $derived(
		!fuerKind
			? 'Wann ich nicht kann'
			: mehrereMinis
				? 'Wann unsere Kinder nicht können'
				: `Wann ${name(minis[0])} nicht kann`
	);
	const zeitraumErklaerung = $derived(
		!fuerKind
			? 'Urlaub, Skikurs, Prüfungen: In diesen Zeiten wirst du nicht eingeteilt.'
			: mehrereMinis
				? 'Urlaub, Skikurs, Prüfungen: In diesen Zeiten werden eure Kinder nicht eingeteilt.'
				: `Urlaub, Skikurs, Prüfungen: In diesen Zeiten wird ${name(minis[0])} nicht eingeteilt.`
	);

	function zeitraumLoeschenFragen(id: string, von: string, bis: string) {
		fragen({
			titel: 'Zeitraum löschen?',
			text: `Der Zeitraum ${tagKurz(von)} bis ${tagKurz(bis)} wird gelöscht. Abmeldungen, die daraus schon entstanden sind, bleiben stehen.`,
			knopf: 'Löschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = zeitraumLoeschen(id);
				if (umkehr) melden('Zeitraum gelöscht.', { rueckgaengig: umkehr });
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

	function zeitraumOeffnen() {
		zeitraumMini = minis[0] ?? '';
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

<!-- Kopfband (D3, Spez. §2): ab 600 px die Szene Kirchweg, am Handy trägt die Bühne das Bild. -->
<img
	class="kopfband"
	src={asset(szeneBild('kirchweg'))}
	alt=""
	width="1312"
	height="300"
	loading="lazy"
/>

<SeitenKopf titel="Minis" untertitel="Dienstwochen, Plan und wo Minis gebraucht werden.">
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
</SeitenKopf>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			...(minis.length ? [{ id: 'meine' as const, label: 'Meine Wochen' }] : []),
			{ id: 'plan', label: 'Plan' },
			{ id: 'vertretung', label: `Gesucht (${offene.length + extrasOffen.length})` }
		]}
		bind:wert={bereich}
	/>
</div>

<!-- Status einer Abmeldung: Icon und Farbe, kurz. -->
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

<!-- Kalender als Icon-Knopf mit ⓘ in der Knopfzeile der Bühne (D3, Spez. §3.1). -->
{#snippet kalender()}
	{#if kalenderTermine.length}
		<span class="kalender">
			<button
				type="button"
				class="icon-knopf umriss"
				aria-label="In meinen Kalender"
				title="In meinen Kalender"
				onclick={inKalender}><Icon name="calendar" groesse={20} /></button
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

<!-- „Danach“ (P9f2a): eine Woche oder ein bestätigter Extra-Dienst der eigenen Kinder. -->
{#snippet danachZeile(e: DanachEintrag)}
	{#if e.art === 'woche'}
		{@render wochenZeile(e.w, true, danachText(e.w))}
	{:else}
		{@const tag = extraTag(e.s)}
		<li>
			<Zeile titel={e.s.termin.titel} text="{uhrzeit(e.s.termin.start)} · {e.s.termin.ort}">
				{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
				{#snippet hinten()}{#if e.s.abgesagt}<MinisStatus
							ton="abgesagt"
							text="abgesagt"
						/>{:else}<MinisStatus ton="gut" text={dabeiText(e.s)} />{/if}{/snippet}
			</Zeile>
		</li>
	{/if}
{/snippet}

<!-- Vorne in „Mehr“: Icon-Kachel in Sand (D3, Spez. §3.4). -->
{#snippet kachelZeitraum()}
	<span class="kachel"><Icon name="calendar-days" groesse={20} /></span>
{/snippet}
{#snippet kachelVergangen()}
	<span class="kachel"><Icon name="clock" groesse={20} /></span>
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
	<div class="meine stapel-abschnitte">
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
			{@render abhakenTeil()}
		{:else}
			<div class="haupt-karte">
				<DienstKarte
					dran={stand}
					namen={kartenNamen}
					{mitWem}
					{heute}
					aktionen={kalenderTermine.length ? kalender : undefined}
				>
					{#if kartenWoche}{@render woche(kartenWoche, !kartenWoche.alle)}{/if}
					{@render abhakenTeil()}
				</DienstKarte>
			</div>
		{/if}

		{#if danachVorne.length}
			<section class="teil" aria-labelledby="danach-titel">
				<h2 class="ueberzeile" id="danach-titel">Danach</h2>
				<ul class="karte zeilen">
					{#each danachVorne as e (e.art === 'woche' ? e.w.id : e.s.termin.id)}
						{@render danachZeile(e)}
					{/each}
					{#if weitere.length > 2}
						<li>
							<Zeile
								titel="Alle weiteren Wochen ({weitere.length - 2})"
								aufgeklappt={alleWeiteren}
								onclick={() => (alleWeiteren = !alleWeiteren)}
							/>
						</li>
						{#if alleWeiteren}
							{#each danachHinten as e (e.art === 'woche' ? e.w.id : e.s.termin.id)}
								{@render danachZeile(e)}
							{/each}
						{/if}
					{/if}
				</ul>
			</section>
		{/if}

		<ProbenTeil
			{proben}
			{minis}
			{name}
			{fuerKind}
			antwort={probeAntwort}
			onantwort={probeAntworten}
		/>

		{#if gesucht}
			{@const v = gesucht}
			{@const g = gd(v.gottesdienstId)!}
			<section class="teil" aria-labelledby="gesucht-titel">
				<h2 class="ueberzeile" id="gesucht-titel">Vertretung gesucht</h2>
				<div class="karte gesucht">
					<div class="gesucht-kopf">
						<img
							class="glocke"
							src={asset(vignetteBild('altarglocke'))}
							alt=""
							width="64"
							height="64"
						/>
						<p class="gesucht-worte">
							<strong>{wann(g)}</strong>
							<span>{g.titel} · {name(v.von)} kann nicht</span>
						</p>
					</div>
					{#if mehrereMinis}
						<!-- Bei mehreren eigenen Minis wählt man im Reiter „Gesucht“, wer übernimmt. -->
						<div class="gesucht-aktion">
							<Knopf variante="haupt" onclick={() => (bereich = 'vertretung')}>Wer übernimmt?</Knopf
							>
						</div>
					{:else}
						<div class="gesucht-aktion">
							<Knopf
								variante="haupt"
								aria-label="{uebernehmenText}: {formatTag(g.start)} für {name(v.von)}"
								onclick={() => uebernehmenFragen(v, g)}>{uebernehmenText}</Knopf
							>
						</div>
					{/if}
					{#if offene.length > 1}
						<Zeile
							titel="Alle Vertretungen ({offene.length})"
							onclick={() => (bereich = 'vertretung')}
						/>
					{/if}
				</div>
			</section>
		{/if}

		<section class="teil" aria-labelledby="mehr-titel">
			<h2 class="ueberzeile" id="mehr-titel">Mehr</h2>
			<ul class="karte zeilen">
				<li>
					<Zeile
						titel={zeitraumTitel}
						text={meineZeitraeume.length
							? mehrzahl(meineZeitraeume.length, 'Zeitraum', 'Zeiträume')
							: 'Noch kein Zeitraum eingetragen'}
						aufgeklappt={zeitraumAuf}
						onclick={() => (zeitraumAuf = !zeitraumAuf)}
						vorne={kachelZeitraum}
					/>
					{#if zeitraumAuf}
						<div class="aufgeklappt zeitraeume">
							<p class="leise">
								{zeitraumErklaerung} Trifft ein Zeitraum eine schon geplante Woche, wird für diese Gottesdienste
								Ersatz gesucht.
							</p>
							{#if meineZeitraeume.length}
								<ul class="zeitraum-liste">
									{#each meineZeitraeume as z (z.id)}
										<li>
											<span>
												{#if mehrereMinis}<strong>{name(z.miniId)}</strong>{TRENNER}{/if}{tagKurz(
													z.von
												)} bis {tagKurz(z.bis)}
											</span>
											<button
												type="button"
												class="icon-knopf"
												aria-label="Zeitraum {tagKurz(z.von)} bis {tagKurz(z.bis)} löschen"
												onclick={() => zeitraumLoeschenFragen(z.id, z.von, z.bis)}
												><Icon name="x" groesse={18} /></button
											>
										</li>
									{/each}
								</ul>
							{/if}
							<div>
								<Knopf onclick={zeitraumOeffnen}>Zeitraum eintragen</Knopf>
							</div>
						</div>
					{/if}
				</li>
				{#if vergangene.length}
					<li>
						<Zeile
							titel="Vergangene Wochen"
							text={mehrzahl(vergangene.length, 'Dienstwoche', 'Dienstwochen')}
							aufgeklappt={vergangenAuf}
							onclick={() => (vergangenAuf = !vergangenAuf)}
							vorne={kachelVergangen}
						/>
						{#if vergangenAuf}
							<!-- Vergangenes ohne Knöpfe, die jüngste Woche zuerst. -->
							<ul class="zeilen eingerueckt">
								{#each [...vergangene].reverse() as w (w.id)}
									{@render wochenZeile(w, false, vergangenText(w))}
								{/each}
							</ul>
						{/if}
					</li>
				{/if}
			</ul>
		</section>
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
								verhindert={(mini) => verhindertAm(demo.zeitraeume, mini, tag)}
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
			eingeteilt={abhaken.eingeteilt}
			{namen}
			onspeichern={abhakenSpeichern}
		/>
	{/key}
{/if}

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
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

<Bestaetigung
	bind:offen={zeitraumOffen}
	titel="Zeitraum eintragen"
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
	 * „Meine Wochen“ (D3, Spez. §3): Bühne, Danach, Vertretung gesucht, Mehr
	 * mit 32 px Abstand (.stapel-abschnitte), eine Spalte bis 720 px.
	 */
	.meine {
		max-width: 720px;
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
	.eingerueckt {
		list-style: none;
		margin: 0;
		padding: 0 0 0 var(--abstand-3);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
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
	.kopfband {
		display: none;
	}
	@media (min-width: 600px) {
		.kopfband {
			display: block;
			width: 100%;
			height: 160px;
			object-fit: cover;
			border-radius: var(--radius-gross);
			margin-bottom: var(--abstand-4);
		}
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
	.kachel {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: 12px;
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.gesucht {
		border: 1px solid var(--farbe-linie);
		gap: var(--abstand-3);
	}
	/* Am Handy füllt der Knopf die Breite (Vorlage), am PC so breit wie sein Text. */
	.gesucht-aktion {
		display: flex;
		flex-direction: column;
	}
	@media (min-width: 600px) {
		.gesucht-aktion {
			align-items: flex-start;
		}
	}
	.gesucht-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.glocke {
		flex: 0 0 64px;
		width: 64px;
		height: 64px;
		object-fit: contain;
		background: var(--farbe-petrol-50);
		border-radius: var(--radius-mittel);
	}
	.gesucht-worte {
		margin: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.gesucht-worte span {
		font-size: 14px;
		color: var(--text-leise);
		overflow-wrap: anywhere;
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
	.zeitraum-liste {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeitraum-liste li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeitraum-liste li:first-child {
		border-top: none;
	}
	.icon-knopf {
		min-width: 44px;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.icon-knopf:hover,
	.icon-knopf:focus-visible {
		background: var(--zweit-flaeche);
		color: var(--text);
	}
	/* Kalender: Icon-Knopf als Umriss, 44 px (wie Knopf „neben“). */
	.icon-knopf.umriss {
		width: 44px;
		height: 44px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.icon-knopf.umriss:is(:hover, :focus-visible) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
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
