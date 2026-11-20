<script lang="ts">
	import { asset } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Buehne from '#lib/components/Buehne.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MinisPflegen from '#lib/components/minis/MinisPflegen.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import ExtraDialog from '#lib/components/minis/extras/ExtraDialog.svelte';
	import ExtrasLeitung from '#lib/components/minis/extras/ExtrasLeitung.svelte';
	import ProbeDialog from '#lib/components/minis/extras/ProbeDialog.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import NeuerPlan from '#lib/components/minis/NeuerPlan.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { entwurfsWochen, wochenZeitraumLang, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { ausgabeBeschriften } from '#lib/demo/minisPlanAktionen.svelte.ts';
	import {
		abhakenFuer,
		anwesenheitSpeichern,
		offeneErfassungen,
		vorschlaegeFuer,
		type Abhaken
	} from '#lib/demo/minisAnwesenheit.svelte.ts';
	import { vorschlagGrund } from '#lib/minis/gerechtigkeit.ts';
	import WerWarDa from '#lib/components/minis/WerWarDa.svelte';
	import type { WocheAbhaken } from '#lib/components/minis/katalog/text.ts';
	import {
		alleGottesdienste,
		alleMinis,
		eintragenHinderung,
		jetztLokal,
		uebernahmeAblehnen,
		vertretungBestaetigen,
		vertretungEintragen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		darfAblehnen,
		darfAbsprungQuittieren,
		darfBestaetigen,
		extraAblehnen,
		extraAbsagen,
		extraAbsageZuruecknehmen,
		extraAbsprungQuittieren,
		extraAendern,
		extraBestaetigen,
		extraEintragen,
		extrasKommend,
		extraVon,
		extraVorschlaege,
		offeneExtraAbsprunge,
		offeneExtraMeldungen,
		probeAbsagen,
		probeAbsageZuruecknehmen,
		probeAendern,
		probeAnsetzen,
		probenKommend,
		probenStandFuer,
		type ExtraEingabe,
		type ExtraSicht,
		type ProbeEingabe,
		type ProbeSicht
	} from '#lib/demo/minisExtras.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { offeneVertretungen, wartendeVertretungen } from '#lib/leitung.ts';
	import { szeneBild, vignetteBild } from '#lib/bilder.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		dientBei,
		gottesdiensteDerWoche,
		minisZahl,
		wochenEnde,
		wochenHinweise,
		zielGroesse,
		type Ausgabe,
		type Dienstwoche,
		type Vertretung,
		type WochenHinweis,
		verhindertAm
	} from '#lib/minis/dienstwochen.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { besetzt, extraBei, PROBE_WORT } from '#lib/minis/extras.ts';
	import {
		ausgabeTitelVon,
		GRUSS_MAX,
		katalog,
		TITEL_MAX,
		wochenDerAusgabe
	} from '#lib/minis/katalog.ts';
	import { ausgabeTitel, zeitAm, zeitDerWoche, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import {
		bitteErledigen,
		dieseWoche,
		erledigenSchluessel,
		lageSatz,
		minisDerWoche,
		naechsteWochen,
		planEnde,
		tagKurz,
		teamsImPlan,
		wochenGeplant,
		wochenStatus,
		wochenStatusText,
		type WochenStatus
	} from '#lib/minis/leitung.ts';
	import { darfMinisFuehren } from '#lib/verwaltung/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis-Plan im Leitungsraum (Rework P9a/P9b, D4): Reiter Heute, Plan,
	 * Neuer Plan und Minis. „Heute“ sagt zuerst, was zu tun ist (Vertretungen
	 * bestätigen oder eintragen), daneben diese Woche und den Überblick. Dazu
	 * der veröffentlichte Plan lesend mit Hinweisen je Woche, ein neuer Plan
	 * zum Vorschlagen, Umstellen und Veröffentlichen, und die Minis.
	 */
	const jetzt = jetztLokal();
	const heute = jetzt.slice(0, 10);
	const uid = $props.id();

	type Bereich = 'heute' | 'plan' | 'neu' | 'minis';
	let bereich = $state<Bereich>('heute');

	const minis = $derived(alleMinis());
	const namen = $derived(new Map(minis.map((m) => [m.id, m.name])));
	const name = (id: string | undefined) => (id ? (namen.get(id) ?? 'Unbekannt') : '');
	const inVorbereitung = $derived(new Set(minis.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(minis.filter((m) => m.obermini).map((m) => m.id)));
	const fixeAnzahl = $derived(minis.filter((m) => !m.inVorbereitung).length);
	const gottesdienste = $derived(alleGottesdienste());
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;
	const nachBeginn = (a: Vertretung, b: Vertretung) =>
		(gd(a.gottesdienstId)?.start ?? '').localeCompare(gd(b.gottesdienstId)?.start ?? '');

	// Nur Vertretungen zu Gottesdiensten, die es (noch) im Kalender gibt.
	const wartend = $derived(
		// Nur kommende Gottesdienste: Vergangenes lässt sich nicht mehr bestätigen.
		wartendeVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn)
	);
	const ohne = $derived(
		offeneVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn)
	);

	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));

	// D4 (Spez. §1): offene Punkte = „Bitte erledigen“; dieselbe Zahl im Satz und im Reiter.
	// P9f1 (Spez. §1): dazu „Wer war da?“ für Gottesdienste der letzten 7 Tage ohne Erfassung.
	// P9f2a (Spez. §3.1): dazu unbestätigte Meldungen zu Extra-Diensten.
	// Nachtrag F2/F7: dazu bestätigte Minis, die doch nicht können („kann doch nicht“).
	const alsSache = (m: ReturnType<typeof offeneExtraMeldungen>[number]) => ({
		terminId: m.termin.id,
		miniId: m.miniId,
		extraArt: m.extra.art,
		gottesdienst: {
			id: m.termin.id,
			start: m.termin.start,
			titel: m.termin.titel,
			ort: m.termin.ort
		}
	});
	const extraMeldungen = $derived(offeneExtraMeldungen().map(alsSache));
	const extraAbsprunge = $derived(offeneExtraAbsprunge().map(alsSache));
	const erledigen = $derived(
		bitteErledigen(
			wartend,
			ohne,
			gottesdienste,
			offeneErfassungen(),
			extraMeldungen,
			extraAbsprunge
		)
	);
	const offenAnzahl = $derived(erledigen.length);
	// Svelte kürzt Leerraum am Rand von Blöcken: Leerzeichen als Ausdruck.
	const LEER = ' ';
	const satz = $derived(lageSatz(offenAnzahl, planEnde(veroeffentlicht, heute)));

	// Bühne „Diese Woche“ (D4, Spez. §2.1): Minis, wie sie dienen (bestätigte Vertretungen eingerechnet).
	const diese = $derived(dieseWoche(veroeffentlicht, heute));
	const dieseMinis = $derived(
		diese && !diese.alle ? minisDerWoche(diese, gottesdienste, demo.vertretungen) : []
	);
	const buehneText = $derived.by(() => {
		if (!diese) return '';
		if (diese.alle) return 'Woche für alle';
		const n = gottesdiensteDerWoche(gottesdienste, diese.beginn).length;
		return `${mehrzahl(n, 'Gottesdienst', 'Gottesdienste')} · ${minisZahl(dieseMinis.length)}`;
	});

	// „Die nächsten Wochen“ (Spez. §2.3): Status zählt nur Abmeldungen ohne Vertretung (`ohne`).
	const naechste = $derived(naechsteWochen(veroeffentlicht, heute));
	let offeneWochen = $state<string[]>([]);
	function wocheUmschalten(id: string) {
		offeneWochen = offeneWochen.includes(id)
			? offeneWochen.filter((x) => x !== id)
			: [...offeneWochen, id];
	}
	const statusTon = (s: WochenStatus) =>
		s.art === 'alle' ? 'alle' : s.art === 'vollstaendig' ? 'gut' : 'fehlt';
	const namenDerWoche = (w: Dienstwoche) => w.minis.map(name).join(', ');

	// „Auf einen Blick“ (Spez. §2.4): aktueller Plan wie im Katalog (`katalog().aktuell`).
	const aktuelle = $derived(katalog({ ausgaben: demo.ausgaben, heute }).aktuell);
	const teamAnzahl = $derived(
		aktuelle ? teamsImPlan(wochenDerAusgabe(aktuelle, veroeffentlicht)) : 0
	);
	const geplant = $derived(wochenGeplant(veroeffentlicht, heute));
	// Ziel je Woche wie im Vorschlag (`zielGroesse`, E-P9-8): 5, der Rest als Sechste.
	// Gezählt wird je Ausgabe ab 0 (P9c), so wie jeder Plan für sich vorgeschlagen wurde.
	const hinweise = $derived(
		Object.fromEntries(
			demo.ausgaben
				.flatMap((a) =>
					wochenDerAusgabe(a, veroeffentlicht)
						.filter((w) => !w.alle)
						.map((w, n): [string, WochenHinweis[]] => [
							w.id,
							wochenHinweise(w, minis, zielGroesse(fixeAnzahl, n))
						])
				)
				.filter(([, liste]) => liste.length > 0)
		)
	);

	// P9c: Entwurf im Regal (schraffiert), gewählte Ausgabe für den Druck.
	const entwurf = $derived.by(() => {
		const e = demo.minisEntwurf;
		if (!e || e.wochen.length === 0) return null;
		const wochen = entwurfsWochen(e, demo.zeitraeume);
		const beginnTage = wochen.map((w) => w.beginn).sort();
		const text = demo.minisEntwurfText;
		return {
			beginn: beginnTage[0],
			ende: wochenEnde(beginnTage[beginnTage.length - 1]),
			titel: text.titel?.trim() || ausgabeTitel(beginnTage),
			...(text.gruss?.trim() ? { gruss: text.gruss.trim() } : {}),
			wochen
		};
	});
	let gewaehlt = $state<string | null>(null);
	// Im Reiter „Heute“ druckt „Plan drucken“ die aktuelle Ausgabe (D4, Spez. §2.4).
	const druckId = $derived(bereich === 'heute' ? (aktuelle?.id ?? null) : gewaehlt);
	const druck = $derived.by(() => {
		if (druckId === 'entwurf' && entwurf)
			return { titel: `Entwurf: ${entwurf.titel}`, gruss: entwurf.gruss, wochen: entwurf.wochen };
		const a = demo.ausgaben.find((x) => x.id === druckId);
		return a
			? {
					titel: ausgabeTitelVon(a, veroeffentlicht),
					gruss: a.gruss,
					wochen: wochenDerAusgabe(a, veroeffentlicht)
				}
			: null;
	});

	// Dialog „Titel und Gruß ändern“ (P9c) mit Rückgängig über die Umkehr.
	let beschriftenFuer = $state<Ausgabe | null>(null);
	let beschriftenOffen = $state(false);
	let titelEingabe = $state('');
	let grussEingabe = $state('');
	let beschriftenFehler = $state('');
	const autoTitel = $derived(
		beschriftenFuer
			? ausgabeTitel(wochenDerAusgabe(beschriftenFuer, veroeffentlicht).map((w) => w.beginn))
			: ''
	);
	function beschriftenOeffnen(a: Ausgabe) {
		beschriftenFuer = a;
		titelEingabe = a.titel ?? '';
		grussEingabe = a.gruss ?? '';
		beschriftenFehler = '';
		beschriftenOffen = true;
	}
	function beschriftenPruefen(): boolean {
		beschriftenFehler =
			grussEingabe.trim().length > GRUSS_MAX ? `Der Gruß hat höchstens ${GRUSS_MAX} Zeichen.` : '';
		return !beschriftenFehler;
	}
	function beschriften() {
		if (!beschriftenFuer) return;
		const umkehr = ausgabeBeschriften(beschriftenFuer.id, {
			titel: titelEingabe,
			gruss: grussEingabe
		});
		if (umkehr) melden('Titel und Gruß geändert.', { rueckgaengig: umkehr });
		else melden('Nichts geändert.');
	}

	// Ein Dialog für „Bestätigen“ und „Ablehnen“.
	type Frage = {
		titel: string;
		text: string;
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

	function bestaetigenFragen(v: Vertretung, g: PlanGottesdienst) {
		const wer = name(v.uebernimmt);
		fragen({
			titel: 'Vertretung bestätigen?',
			text: `${wer} übernimmt am ${formatTag(g.start)} (${g.titel}) für ${name(v.von)}. Ab dann gilt die Vertretung für diesen Gottesdienst.`,
			knopf: 'Bestätigen',
			aktion: () => {
				const umkehr = vertretungBestaetigen(v.id);
				if (umkehr) melden(`Bestätigt: ${wer} übernimmt.`, { rueckgaengig: umkehr });
			}
		});
	}

	function ablehnenFragen(v: Vertretung, g: PlanGottesdienst) {
		fragen({
			titel: 'Übernahme ablehnen?',
			text: `${name(v.von)} bleibt am ${formatTag(g.start)} (${g.titel}) abgemeldet, die Abmeldung ist wieder für alle offen. ${name(v.uebernimmt)} übernimmt dann nicht.`,
			knopf: 'Ablehnen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = uebernahmeAblehnen(v.id);
				if (umkehr) melden('Abgelehnt, die Abmeldung ist wieder offen.', { rueckgaengig: umkehr });
			}
		});
	}

	// Vertretung von Hand (P9b Spez. §4): nur Minis, die einspringen können.
	let eintragenFuer = $state<Vertretung | null>(null);
	let eintragenOffen = $state(false);
	let eintragenWer = $state('');
	let eintragenFehlt = $state(false);
	function eintragenOeffnen(v: Vertretung) {
		eintragenFuer = v;
		eintragenWer = '';
		eintragenFehlt = false;
		eintragenOffen = true;
	}
	function eintragenPruefen(): boolean {
		eintragenFehlt = !eintragenWer;
		return !eintragenFehlt;
	}
	function eintragen() {
		const v = eintragenFuer;
		if (!v) return;
		const wer = eintragenWer;
		const umkehr = vertretungEintragen(v.id, wer);
		if (umkehr)
			melden(`Eingetragen und bestätigt: ${name(wer)} übernimmt für ${name(v.von)}.`, {
				rueckgaengig: umkehr
			});
	}

	/*
	 * „Wer war da?“ (P9f1, Spez. §1): aus „Bitte erledigen“ und aus dem Plan.
	 * Der Dialog wird je Öffnen neu angelegt (`{#key}`). Zahl und Namen
	 * werden vor dem Speichern gelesen: Danach verschwindet die Zeile.
	 */
	let abhaken = $state<Abhaken | null>(null);
	let abhakenOffen = $state(false);
	let abhakenNr = $state(0);
	function abhakenOeffnen(gottesdienstId: string) {
		const a = abhakenFuer(gottesdienstId);
		if (!a) return;
		abhaken = a;
		abhakenNr += 1;
		abhakenOffen = true;
	}
	// Im Plan je Woche die begonnenen Gottesdienste, die die Leitung abhaken darf.
	const abhakenJeWoche = $derived.by(() => {
		const liste: Record<string, WocheAbhaken[]> = {};
		for (const w of veroeffentlicht)
			for (const g of gottesdiensteDerWoche(gottesdienste, w.beginn)) {
				if (g.start > jetzt) continue;
				const a = abhakenFuer(g.id);
				if (!a) continue;
				const erfasst = a.bestehend
					? {
							da: a.bestehend.length,
							gesamt: new Set([...a.eingeteilt, ...a.bestehend]).size
						}
					: undefined;
				(liste[w.id] ??= []).push({
					gottesdienstId: g.id,
					start: g.start,
					...(erfasst ? { erfasst } : {})
				});
			}
		return liste;
	});
	function abhakenSpeichern(da: string[], gesamt: number) {
		const a = abhaken;
		if (!a) return;
		const umkehr = anwesenheitSpeichern(a.gottesdienst.id, da);
		if (umkehr) melden(`Eingetragen: ${da.length} von ${gesamt} da.`, { rueckgaengig: umkehr });
	}

	// Svelte kürzt Leerraum am Rand von Elementen: der Trenner als Ausdruck.
	const TRENNER = ' · ';

	/*
	 * Extra-Dienste & Proben (P9f2a, Spez. §3): Meldungen direkt bestätigen
	 * oder ablehnen (mit Rückgängig), Absagen nach Rückfrage.
	 */
	const extras = $derived(extrasKommend());
	const proben = $derived(probenKommend());
	const istBesetzt = (terminId: string) => {
		const s = extraVon(terminId);
		return !!s && besetzt(s.extra);
	};
	function extraMeldungBestaetigen(terminId: string, miniId: string) {
		const s = extraVon(terminId);
		const umkehr = extraBestaetigen(terminId, miniId);
		if (umkehr && s) {
			const bei = extraBei(s.extra.art, s.termin.titel, 'dabei');
			melden(`Bestätigt: ${name(miniId)} ist ${bei} dabei.`, { rueckgaengig: umkehr });
		} else melden('Das war nicht möglich.');
	}
	function extraMeldungAblehnen(terminId: string, miniId: string) {
		const umkehr = extraAblehnen(terminId, miniId);
		if (umkehr) melden('Abgelehnt.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/*
	 * Review W2/K6: Zeigt ein ErfolgKnopf einer Extra-Zeile seinen Haken, ist
	 * der Nachbar derselben Zeile gesperrt. Verschwindet die Zeile danach,
	 * kommt der Fokus auf die Überschrift „Bitte erledigen“.
	 */
	let laeuftSache = $state<string | null>(null);
	const laeuftIn = (key: string) => (an: boolean) => {
		laeuftSache = an ? key : laeuftSache === key ? null : laeuftSache;
	};
	let erledigenKopf = $state<HTMLElement>();
	// Nachtrag F2/F7: „kann doch nicht“ zur Kenntnis nehmen.
	function extraAbsprungVerstanden(terminId: string, miniId: string) {
		const umkehr = extraAbsprungQuittieren(terminId, miniId);
		if (umkehr) melden('Erledigt.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}
	/*
	 * Dialoge Eintragen/Ansetzen/Bearbeiten (P9f2a, Spez. §3.3): je Öffnen
	 * neu angelegt (`{#key}`), damit die Felder frisch vorbelegt sind.
	 */
	let extraVorlage = $state<ExtraSicht | undefined>();
	let extraOffen = $state(false);
	let extraNr = $state(0);
	let extraVorschlagListe = $state<ReturnType<typeof extraVorschlaege>>([]);
	let probeVorlage = $state<ProbeSicht | undefined>();
	let probeOffen = $state(false);
	let probeNr = $state(0);
	function extraOeffnen(vorlage?: ExtraSicht) {
		extraVorlage = vorlage;
		extraVorschlagListe = vorlage ? [] : extraVorschlaege();
		extraNr += 1;
		extraOffen = true;
	}
	function probeOeffnen(vorlage?: ProbeSicht) {
		probeVorlage = vorlage;
		probeNr += 1;
		probeOffen = true;
	}
	function bearbeiten(terminId: string) {
		const p = proben.find((x) => x.termin.id === terminId);
		if (p) probeOeffnen(p);
		else {
			const x = extras.find((y) => y.termin.id === terminId);
			if (x) extraOeffnen(x);
		}
	}
	function extraSpeichern(e: ExtraEingabe): boolean {
		const vorlage = extraVorlage;
		if (!vorlage) {
			const neu = extraEintragen(e);
			if (!neu) return false;
			melden('Extra-Dienst eingetragen.', { rueckgaengig: neu.umkehr });
			return true;
		}
		const umkehr = extraAendern(vorlage.termin.id, e);
		if (!umkehr) return false;
		melden('Gespeichert.', { rueckgaengig: umkehr });
		return true;
	}
	function probeSpeichern(e: ProbeEingabe): boolean {
		const vorlage = probeVorlage;
		if (!vorlage) {
			const neu = probeAnsetzen(e);
			if (!neu) return false;
			melden(`${PROBE_WORT[e.art]} angesetzt.`, { rueckgaengig: neu.umkehr });
			return true;
		}
		const umkehr = probeAendern(vorlage.termin.id, e);
		if (!umkehr) return false;
		melden('Gespeichert.', { rueckgaengig: umkehr });
		return true;
	}

	function absagenFragen(terminId: string) {
		const probe = proben.find((p) => p.termin.id === terminId);
		const istProbe = !!probe;
		fragen({
			titel: probe ? `${PROBE_WORT[probe.art]} absagen?` : 'Extra-Dienst absagen?',
			text: 'Die Familien sehen „abgesagt“.',
			knopf: 'Absagen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = istProbe ? probeAbsagen(terminId) : extraAbsagen(terminId);
				if (umkehr) melden('Abgesagt.', { rueckgaengig: umkehr });
				else melden('Das war nicht möglich.');
			}
		});
	}

	// Gesamt-Review M5: ohne Rückfrage, mit Rückgängig.
	function absageZuruecknehmen(terminId: string) {
		const istProbe = proben.some((p) => p.termin.id === terminId);
		const umkehr = istProbe
			? probeAbsageZuruecknehmen(terminId)
			: extraAbsageZuruecknehmen(terminId);
		if (umkehr) melden('Absage zurückgenommen.', { rueckgaengig: umkehr });
		else melden('Das war nicht möglich.');
	}

	// P0b: Den Plan führen nur Minis-Verantwortliche und die Verwaltung.
	const darf = $derived(darfMinisFuehren(ich()));
</script>

<svelte:head><title>{wortschatz.minisDienstplan.name} · Leitung · Jungschar-Hub</title></svelte:head
>

<!-- Kopfband (D4, Spez. §1): ab 600 px die Szene Kirchweg wie auf /minis. -->
<img
	class="kopfband"
	src={asset(szeneBild('kirchweg'))}
	alt=""
	width="1312"
	height="300"
	loading="lazy"
/>

<!-- Der Satz fasst die Lage zusammen (D4, Spez. §1); ohne Recht bleibt der bisherige. -->
<SeitenKopf
	titel={wortschatz.minisDienstplan.name}
	untertitel={darf
		? satz
		: 'Vertretungen bestätigen, den Plan im Blick behalten und neue Pläne erstellen.'}
/>

{#if !darf}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Den Minis-Plan führen nur Minis-Verantwortliche, Jungschar-Verantwortliche und Admin."
	/>
{:else}
	<div class="werkzeug">
		<Umschalter
			bezeichnung="Bereich"
			optionen={[
				// D4 (Spez. §1): „Heute“ mit der Zahl offener Punkte, wie bisher „Vertretung (n)“.
				{ id: 'heute', label: `Heute (${offenAnzahl})` },
				{ id: 'plan', label: 'Plan' },
				{ id: 'neu', label: 'Neuer Plan' },
				{ id: 'minis', label: 'Minis' }
			]}
			bind:wert={bereich}
		/>
	</div>

	{#if bereich === 'heute'}
		<!--
			Reiter „Heute“ (D4, Spez. §2): ab genug Breite zwei Spalten, links die
			Arbeit, rechts Bühne und Überblick (klebt oben, wie im Leitungsraum P7).
		-->
		<div class="heute-rahmen">
			<div class="heute">
				<div class="arbeit">
					<!--
						„Bitte erledigen“ (D4, Spez. §2.2): beide bisherigen Listen in einer
						Karte, nach Datum. Jede Sache ist eine Zeile (ein <li>) mit
						Datumsmarke, Titel, Text, Status und Knöpfen.
					-->
					<section class="teil platz-erledigen" aria-labelledby="erledigen-{uid}">
						<div class="ueberzeile-zeile">
							<h2 class="ueberzeile" id="erledigen-{uid}" tabindex="-1" bind:this={erledigenKopf}>
								Bitte erledigen · {erledigen.length}
							</h2>
							<Erklaerung
								titel="Vertretungen"
								text="Eine Vertretung gilt erst, wenn ihr sie bestätigt. So ist immer klar, wer kommt. Abmeldungen ohne Vertretung gehen an alle Minis; wer am Telefon oder persönlich zusagt, tragt ihr selbst ein. Dazu kommen Meldungen für Extra-Dienste wie Hochzeiten oder Begräbnisse. Nach jedem Gottesdienst hakt ihr ab, wer da war; das zählt für einen gerechten nächsten Plan."
							/>
						</div>
						{#if erledigen.length === 0}
							<Leer
								bild="kalender-erledigt"
								titel="Alles erledigt"
								text="Gerade wartet nichts auf euch."
							/>
						{:else}
							<ul class="karte zeilen sachen">
								{#each erledigen as e (erledigenSchluessel(e))}
									{@const g = e.gottesdienst}
									{@const tag = g.start.slice(0, 10)}
									{#if e.art === 'werWarDa'}
										<li class="sache" class:feiertag={g.feiertag}>
											<span class="marke" aria-hidden="true"
												><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
											>
											<div class="sache-worte">
												<h3 class="sache-titel">Wer war da?</h3>
												<p class="sache-text">
													{formatTag(g.start)} · {formatUhrzeit(g.start)} ·
													<span class="gd-titel"
														>{#if g.feiertag}<span aria-hidden="true">✦</span><span class="vorlesen"
																>Feiertag:</span
															>{LEER}{/if}{g.titel}</span
													>
												</p>
												<span class="sache-status">
													<MinisStatus ton="wartet" text="noch offen" />
												</span>
											</div>
											<div class="sache-knoepfe">
												<Knopf
													variante="haupt"
													aria-label="Abhaken: Wer war da am {formatTag(g.start)}?"
													onclick={() => abhakenOeffnen(g.id)}>Abhaken</Knopf
												>
											</div>
										</li>
									{:else if e.art === 'extra'}
										{@const wer = name(e.miniId)}
										{@const bei = extraBei(e.extraArt, g.titel)}
										{@const voll = istBesetzt(e.terminId)}
										<li class="sache">
											<span class="marke" aria-hidden="true"
												><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
											>
											<div class="sache-worte">
												<h3 class="sache-titel">{`${wer} kann ${bei}`}</h3>
												<p class="sache-text">
													{tagKurz(tag)} · {formatUhrzeit(g.start)} · {g.ort}
												</p>
												{#if voll}
													<p class="sache-text">
														Ablehnen oder unter Bearbeiten mehr Minis suchen.
													</p>
												{/if}
												<span class="sache-status">
													{#if voll}
														<MinisStatus ton="alle" text="Schon besetzt" />
													{:else}
														<MinisStatus ton="wartet" text="wartet auf Bestätigung" />
													{/if}
												</span>
											</div>
											<!-- Ist der Dienst schon besetzt, bleibt nur „Ablehnen“. -->
											<div class="sache-knoepfe">
												{#if !voll}
													<ErfolgKnopf
														variante="haupt"
														aria-label="Bestätigen: {wer} {bei} am {formatTag(g.start)}"
														ansage="Bestätigt"
														pruefen={() => darfBestaetigen(e.terminId, e.miniId)}
														gesperrt={laeuftSache === erledigenSchluessel(e)}
														onlaeuft={laeuftIn(erledigenSchluessel(e))}
														fokusZiel={() => erledigenKopf}
														onaktion={() => extraMeldungBestaetigen(e.terminId, e.miniId)}
														>Bestätigen</ErfolgKnopf
													>
												{/if}
												<ErfolgKnopf
													ton="neutral"
													aria-label="Ablehnen: {wer} {bei} am {formatTag(g.start)}"
													ansage="Abgelehnt"
													pruefen={() => darfAblehnen(e.terminId, e.miniId)}
													gesperrt={laeuftSache === erledigenSchluessel(e)}
													onlaeuft={laeuftIn(erledigenSchluessel(e))}
													fokusZiel={() => erledigenKopf}
													onaktion={() => extraMeldungAblehnen(e.terminId, e.miniId)}
													>Ablehnen</ErfolgKnopf
												>
											</div>
										</li>
									{:else if e.art === 'extraAbsprung'}
										<!-- Nachtrag F2/F7: bestätigt, kann aber doch nicht; der Platz ist wieder frei. -->
										{@const wer = name(e.miniId)}
										<li class="sache">
											<span class="marke" aria-hidden="true"
												><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
											>
											<div class="sache-worte">
												<h3 class="sache-titel">{`${wer} kann doch nicht`}</h3>
												<p class="sache-text">
													{tagKurz(tag)} · {g.titel} · {formatUhrzeit(g.start)} · {g.ort}
												</p>
												<span class="sache-status">
													<MinisStatus ton="fehlt" text="Platz wieder frei" />
												</span>
											</div>
											<div class="sache-knoepfe">
												<ErfolgKnopf
													aria-label="Verstanden: {wer} kann am {formatTag(
														g.start
													)} doch nicht ({g.titel})"
													ansage="Erledigt"
													pruefen={() => darfAbsprungQuittieren(e.terminId, e.miniId)}
													fokusZiel={() => erledigenKopf}
													onaktion={() => extraAbsprungVerstanden(e.terminId, e.miniId)}
													>Verstanden</ErfolgKnopf
												>
											</div>
										</li>
									{:else}
										{@const v = e.vertretung}
										<li class="sache" class:feiertag={g.feiertag}>
											<!-- Das Datum steht im Text: die Marke nicht doppelt vorlesen. -->
											<span class="marke" aria-hidden="true"
												><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
											>
											<div class="sache-worte">
												<h3 class="sache-titel">
													{e.art === 'wartet'
														? `${name(v.uebernimmt)} übernimmt für ${name(v.von)}`
														: `${name(v.von)} kann nicht`}
												</h3>
												<p class="sache-text">
													{tagKurz(tag)} · {formatUhrzeit(g.start)} ·
													<span class="gd-titel"
														>{#if g.feiertag}<span aria-hidden="true">✦</span><span class="vorlesen"
																>Feiertag:</span
															>{LEER}{/if}{g.titel}</span
													>
												</p>
												{#if e.art === 'ohne' && v.automatisch}
													<p class="sache-text">Aus einem Zeitraum „kann nicht“.</p>
												{/if}
												<span class="sache-status">
													{#if e.art === 'wartet'}
														<MinisStatus ton="wartet" text="wartet auf Bestätigung" />
													{:else}
														<MinisStatus ton="gesucht" text="noch ohne Vertretung" />
													{/if}
												</span>
											</div>
											<!--
											Nur „Bestätigen“ ist gefüllt, alles andere hat einen Umriss.
											Ausnahme von „ein gefüllter Knopf je Ansicht“ (Designbild §2):
											Stehen mehrere Vertretungen an, hat jede Zeile genau einen
											gefüllten Knopf, die erwartete Hauptaktion (Spez. §2.2).
										-->
											<div class="sache-knoepfe">
												{#if e.art === 'wartet'}
													<Knopf
														variante="haupt"
														aria-label="Bestätigen: {name(v.uebernimmt)} übernimmt am {formatTag(
															g.start
														)} für {name(v.von)}"
														onclick={() => bestaetigenFragen(v, g)}>Bestätigen</Knopf
													>
													<Knopf
														aria-label="Ablehnen: {name(v.uebernimmt)} am {formatTag(
															g.start
														)} für {name(v.von)}"
														onclick={() => ablehnenFragen(v, g)}>Ablehnen</Knopf
													>
												{:else}
													<Knopf
														aria-label="Jemanden eintragen für {name(v.von)} am {formatTag(
															g.start
														)}"
														onclick={() => eintragenOeffnen(v)}>Jemanden eintragen</Knopf
													>
												{/if}
											</div>
										</li>
									{/if}
								{/each}
							</ul>
						{/if}
					</section>

					<!--
						„Die nächsten Wochen“ (Spez. §2.3): drei Zeilen, die aufklappen.
						Die Namen stehen hier bewusst als Text, damit die Zeile kompakt bleibt.
					-->
					<section class="teil platz-wochen" aria-labelledby="wochen-{uid}">
						<h2 class="ueberzeile" id="wochen-{uid}">Die nächsten Wochen</h2>
						{#if naechste.length === 0}
							<Leer
								bild="kalender-leer"
								titel="Noch keine weiteren Wochen"
								text="Einen neuen Plan erstellt ihr im Reiter „Neuer Plan“."
							>
								{#snippet aktion()}
									<Knopf onclick={() => (bereich = 'neu')}>Zum neuen Plan</Knopf>
								{/snippet}
							</Leer>
						{:else}
							<div class="karte zeilen">
								<ul class="wochen-liste">
									{#each naechste as w (w.id)}
										{@const status = wochenStatus(w, ohne)}
										{@const auf = offeneWochen.includes(w.id)}
										<li>
											<button
												type="button"
												class="woche-zeile"
												aria-expanded={auf}
												onclick={() => wocheUmschalten(w.id)}
											>
												<!-- Der Zeitraum steht im Titel: die Marke nicht doppelt vorlesen. -->
												<span class="marke" aria-hidden="true"
													><Datumsmarke
														von={w.beginn}
														bis={wochenEnde(w.beginn)}
														ton={zeitFarbe[zeitDerWoche(w.beginn)]}
													/></span
												>
												<span class="woche-worte">
													<span class="woche-titel">{wochenZeitraumLang(w.beginn)}</span>
													<span class="woche-text"
														>{w.alle
															? 'Wir bitten alle Minis zu ministrieren.'
															: namenDerWoche(w) || 'Niemand eingeteilt'}</span
													>
												</span>
												<span class="woche-status"
													><MinisStatus
														ton={statusTon(status)}
														text={wochenStatusText(status)}
													/></span
												>
												<span class="pfeil" aria-hidden="true"
													><Icon name={auf ? 'chevron-up' : 'chevron-down'} groesse={18} /></span
												>
											</button>
											{#if auf}
												<ul class="gottesdienste">
													{#each gottesdiensteDerWoche(gottesdienste, w.beginn) as g (g.id)}
														{@const tag = g.start.slice(0, 10)}
														<li class:feiertag={g.feiertag}>
															<Zeile
																titel={g.titel}
																text="{uhrzeit(g.start)} · {w.alle
																	? 'alle Minis'
																	: dientBei(w, g.id, demo.vertretungen).map(name).join(', ')}"
															>
																{#snippet vorne()}<Datumsmarke
																		datum={tag}
																		ton={zeitFarbe[zeitAm(tag)]}
																	/>{/snippet}
															</Zeile>
														</li>
													{:else}
														<li class="leise">
															In dieser Woche stehen keine Gottesdienste im Kalender.
														</li>
													{/each}
												</ul>
											{/if}
										</li>
									{/each}
								</ul>
								<div class="ganzer-plan">
									<Knopf variante="leise" onclick={() => (bereich = 'plan')}
										>Ganzen Plan ansehen</Knopf
									>
								</div>
							</div>
						{/if}
					</section>

					<!-- P9f2a (Spez. §3.2): nach „Die nächsten Wochen“, am Handy vor „Auf einen Blick“. -->
					<div class="platz-extras">
						<ExtrasLeitung
							{extras}
							{proben}
							{name}
							stand={probenStandFuer}
							oneintragen={() => extraOeffnen()}
							onansetzen={() => probeOeffnen()}
							onbearbeiten={bearbeiten}
							onabsagen={absagenFragen}
							onzuruecknehmen={absageZuruecknehmen}
						/>
					</div>
				</div>

				<!--
					Rechts Bühne und Überblick. Am Handy stehen sie über bzw. unter der
					Arbeit (`order`, Spez. §2): Bühne zuerst, „Auf einen Blick“ zuletzt.
					Die Lesereihenfolge bleibt die des Codes (Arbeit zuerst), die Bühne
					enthält nur ohne Plan einen Knopf.
				-->
				<div class="ueberblick">
					<div class="platz-buehne">
						{#if diese}
							<Buehne
								ueber="Diese Woche"
								ueberIcon="calendar-clock"
								titel={wochenZeitraumLang(diese.beginn)}
								text={buehneText}
								bild={vignetteBild('kalender-dran')}
								bildGroesse="klein"
							>
								{#if dieseMinis.length}
									<ul class="marken" aria-label="Minis dieser Woche">
										{#each dieseMinis as id (id)}
											<li><Namensmarke vorname={name(id)} /></li>
										{/each}
									</ul>
								{/if}
							</Buehne>
						{:else}
							<Leer
								bild="kalender-leer"
								titel="Diese Woche"
								text="Für diese Woche gibt es noch keinen Plan."
							>
								{#snippet aktion()}
									<Knopf onclick={() => (bereich = 'neu')}>Zum neuen Plan</Knopf>
								{/snippet}
							</Leer>
						{/if}
					</div>

					<section class="karte blick platz-blick" aria-labelledby="blick-{uid}">
						<h2 class="blick-titel" id="blick-{uid}">Auf einen Blick</h2>
						<dl class="kacheln">
							<div class="kachel">
								<dt>Minis</dt>
								<dd class="zahl">{fixeAnzahl}</dd>
								{#if inVorbereitung.size}
									<dd class="zusatz">+ {inVorbereitung.size} in Vorbereitung</dd>
								{/if}
							</div>
							<div class="kachel">
								<dt>Teams</dt>
								<dd class="zahl">{teamAnzahl}</dd>
							</div>
							<div class="kachel">
								<dt>Wochen geplant</dt>
								<dd class="zahl">{geplant}</dd>
							</div>
						</dl>
						{#if druck}
							<Knopf onclick={() => window.print()}>Plan drucken</Knopf>
						{/if}
					</section>
				</div>
			</div>
		</div>
	{:else if bereich === 'plan'}
		<InfoBox>
			Der veröffentlichte Plan ändert sich hier nicht. Einen neuen Plan erstellt ihr im Reiter
			„Neuer Plan“.
		</InfoBox>
		<div class="plan">
			<MinisKatalog
				ausgaben={demo.ausgaben}
				wochen={veroeffentlicht}
				{gottesdienste}
				{minis}
				heute={jetzt.slice(0, 10)}
				{entwurf}
				{hinweise}
				beschriften={beschriftenOeffnen}
				ondrucken={druck ? () => window.print() : undefined}
				onwahl={(id) => (gewaehlt = id)}
				abhaken={abhakenJeWoche}
				onabhaken={abhakenOeffnen}
				suche
				vertretungen={demo.vertretungen}
			/>
		</div>
	{:else if bereich === 'neu'}
		<NeuerPlan />
	{:else if bereich === 'minis'}
		<MinisPflegen />
	{/if}

	<!-- Druckansicht: in „Plan“ die gewählte, in „Heute“ die aktuelle Ausgabe. -->
	{#if druck && (bereich === 'plan' || bereich === 'heute')}
		<PlanDruck
			titel={druck.titel}
			gruss={druck.gruss}
			wochen={druck.wochen}
			{gottesdienste}
			{namen}
			{inVorbereitung}
			{oberminis}
		/>
	{/if}

	{#if abhaken}
		{#key abhakenNr}
			<WerWarDa
				bind:offen={abhakenOffen}
				start={abhaken.gottesdienst.start}
				untertitel="{formatUhrzeit(abhaken.gottesdienst.start)} · {abhaken.gottesdienst.titel}"
				eingeteilt={abhaken.eingeteilt}
				weitere={abhaken.weitere}
				bestehend={abhaken.bestehend}
				{namen}
				onspeichern={abhakenSpeichern}
			/>
		{/key}
	{/if}

	{#key extraNr}
		{#if extraNr}
			<ExtraDialog
				bind:offen={extraOffen}
				vorlage={extraVorlage}
				vorschlaege={extraVorschlagListe}
				verhindert={(id, tag) => verhindertAm(demo.zeitraeume, id, tag)}
				{name}
				onspeichern={extraSpeichern}
			/>
		{/if}
	{/key}
	{#key probeNr}
		{#if probeNr}
			<ProbeDialog bind:offen={probeOffen} vorlage={probeVorlage} onspeichern={probeSpeichern} />
		{/if}
	{/key}

	{#if eintragenFuer}
		{@const v = eintragenFuer}
		{@const g = gd(v.gottesdienstId)}
		<Bestaetigung
			bind:offen={eintragenOffen}
			titel="Wer übernimmt für {name(v.von)}?"
			bestaetigenText="Eintragen und bestätigen"
			pruefen={eintragenPruefen}
			onbestaetigen={eintragen}
		>
			<p class="dialog-text">
				{g ? `${wann(g)} · ${g.titel}. ` : ''}Für Absprachen am Telefon oder persönlich: Die
				Vertretung gilt damit sofort.
			</p>
			{@const vorschlaege = vorschlaegeFuer(v.id).filter(
				(x) => !eintragenHinderung(v.id, x.miniId)
			)}
			{#if vorschlaege.length}
				<fieldset class="wahl-liste vorschlaege">
					<legend class="wahl-titel">Vorschläge</legend>
					{#each vorschlaege as x (x.miniId)}
						<label class="wahl">
							<input type="radio" name="eintragen" value={x.miniId} bind:group={eintragenWer} />
							<span>{name(x.miniId)}<span class="grund">{TRENNER}{vorschlagGrund(x)}</span></span>
						</label>
					{/each}
				</fieldset>
			{/if}
			<fieldset class="wahl-liste">
				<legend class={vorschlaege.length ? 'wahl-titel' : 'vorlesen'}
					>{vorschlaege.length ? 'Alle anderen' : 'Mini auswählen'}</legend
				>
				{#each [...minis]
					.filter((m) => !vorschlaege.some((x) => x.miniId === m.id))
					.sort((a, b) => a.name.localeCompare(b.name, 'de')) as m (m.id)}
					{@const grund = eintragenHinderung(v.id, m.id)}
					<label class="wahl" class:aus={!!grund}>
						<input
							type="radio"
							name="eintragen"
							value={m.id}
							disabled={!!grund}
							bind:group={eintragenWer}
						/>
						<span
							>{m.name}{#if grund}<span class="grund">{TRENNER}{grund}</span>{/if}</span
						>
					</label>
				{/each}
			</fieldset>
			{#if eintragenFehlt}<p class="fehler" role="alert">Bitte einen Mini auswählen.</p>{/if}
		</Bestaetigung>
	{/if}

	{#if beschriftenFuer}
		<Bestaetigung
			bind:offen={beschriftenOffen}
			titel="Titel und Gruß ändern"
			bestaetigenText="Speichern"
			pruefen={beschriftenPruefen}
			onbestaetigen={beschriften}
		>
			<div class="felder">
				<div class="feld">
					<label for="titel-{uid}">Titel</label>
					<input
						id="titel-{uid}"
						type="text"
						bind:value={titelEingabe}
						placeholder={autoTitel}
						maxlength={TITEL_MAX}
						aria-describedby="titel-hilfe-{uid}"
					/>
					<span class="hilfe" id="titel-hilfe-{uid}"
						>Leer lassen: „{autoTitel}“ aus dem Kirchenjahr.</span
					>
				</div>
				<div class="feld">
					<label for="gruss-{uid}">Gruß an die Familien</label>
					<textarea
						id="gruss-{uid}"
						bind:value={grussEingabe}
						maxlength={GRUSS_MAX}
						rows="3"
						aria-describedby="gruss-hilfe-{uid}"></textarea>
					<span class="hilfe" id="gruss-hilfe-{uid}"
						>Keine Gesundheits- oder Familiendaten. {grussEingabe.length}/{GRUSS_MAX} Zeichen.</span
					>
				</div>
				{#if beschriftenFehler}<p class="fehler" role="alert">{beschriftenFehler}</p>{/if}
			</div>
		</Bestaetigung>
	{/if}

	{#if frage}
		<Bestaetigung
			bind:offen={frageOffen}
			titel={frage.titel}
			bestaetigenText={frage.knopf}
			gefaehrlich={frage.gefaehrlich}
			onbestaetigen={frage.aktion}
		>
			{frage.text}
		</Bestaetigung>
	{/if}
{/if}

<style>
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
	/*
	 * „Heute“ (D4, Spez. §2): eine Spalte am Handy, ab rund 840 px
	 * Inhaltsbreite (Fenster ab etwa 1100 px, die Seitenleiste zwackt etwas
	 * ab) zwei Spalten im Verhältnis 2 : 1. Gemessen wird die Inhaltsbreite,
	 * nicht das Fenster, wie im Leitungsraum (P7).
	 */
	.heute-rahmen {
		container-type: inline-size;
	}
	.heute {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-6);
	}
	/*
	 * Am Handy eine Spalte: Bühne, Bitte erledigen, Die nächsten Wochen,
	 * Extra-Dienste & Proben (P9f2a), Auf einen Blick. Am PC stehen die
	 * Extra-Dienste links unter den Wochen (in `.arbeit`).
	 */
	.arbeit,
	.ueberblick {
		display: contents;
	}
	.platz-buehne {
		order: 1;
	}
	.platz-erledigen {
		order: 2;
	}
	.platz-wochen {
		order: 3;
	}
	.platz-extras {
		order: 4;
		min-width: 0;
	}
	.platz-blick {
		order: 5;
	}
	@container (min-width: 840px) {
		.heute {
			display: grid;
			grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
			gap: var(--abstand-karten);
			align-items: start;
		}
		.arbeit {
			display: flex;
			flex-direction: column;
			gap: var(--abstand-6);
			min-width: 0;
		}
		/* Klebt unter der Kopfleiste am PC (56 px hoch, `Kopfleiste.svelte`). */
		.ueberblick {
			display: flex;
			flex-direction: column;
			gap: var(--abstand-karten);
			min-width: 0;
			position: sticky;
			top: calc(56px + var(--abstand-4));
			/* Bühne beginnt auf einer Linie mit der Karte „Bitte erledigen“ (unter deren Überzeile). */
			margin-top: calc(24px + var(--abstand-2));
		}
	}
	.werkzeug {
		padding-bottom: var(--abstand-4);
		overflow-x: auto;
		scrollbar-width: none;
	}
	/* Abschnitt: Überzeile und eine Karte (Designbild §3), 8 px dazwischen. */
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		height: 24px;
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
	/* Karte mit Zeilen: weiß, feine Linie, kein Schatten (Designbild §2). */
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		display: flex;
		flex-direction: column;
	}
	/*
	 * Eine Sache: Marke, Worte, Knöpfe. Am Handy stehen die Knöpfe unter dem
	 * Text, bündig mit ihm (lange Status bei 390 px, wie in D3); ab 560 px
	 * Kartenbreite rechts daneben.
	 */
	.sachen {
		container-type: inline-size;
	}
	.sache {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr);
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.sache:first-child {
		border-top: none;
	}
	.marke {
		display: inline-flex;
		align-self: start;
	}
	.sache-worte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		min-width: 0;
	}
	.sache-titel {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.sache-text {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.sache-status {
		display: inline-flex;
		margin-top: var(--abstand-1);
	}
	.sache-knoepfe {
		grid-column: 2;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	@container (min-width: 560px) {
		.sache {
			grid-template-columns: 48px minmax(0, 1fr) auto;
			align-items: center;
		}
		.sache-knoepfe {
			grid-column: 3;
			justify-content: flex-end;
		}
	}
	/* Bühne: Namensmarken der Woche, umbrechend. */
	.marken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/*
	 * „Die nächsten Wochen“: Zeile als Aufklapper, ab 44 px hoch; Hover nur
	 * als Hintergrund, nie mit `transform` (wie `Zeile`).
	 */
	.wochen-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		container-type: inline-size;
	}
	.woche-zeile {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) auto;
		grid-template-areas:
			'marke worte pfeil'
			'marke status pfeil';
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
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
	.woche-zeile:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.woche-zeile .marke {
		grid-area: marke;
		align-self: center;
	}
	.woche-worte {
		grid-area: worte;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.woche-titel {
		font-weight: 700;
		font-size: 15px;
		line-height: 1.3;
	}
	.woche-text {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.woche-status {
		grid-area: status;
		display: inline-flex;
	}
	.pfeil {
		grid-area: pfeil;
		display: flex;
		color: var(--text-leise);
	}
	/* Ab 520 px Kartenbreite steht der Status rechts in der Zeile (Vorlage). */
	@container (min-width: 520px) {
		.woche-zeile {
			grid-template-columns: 48px minmax(0, 1fr) auto auto;
			grid-template-areas: 'marke worte status pfeil';
		}
	}
	.gottesdienste {
		list-style: none;
		margin: 0 0 var(--abstand-2);
		padding: 0 0 0 calc(48px + var(--abstand-3));
		display: flex;
		flex-direction: column;
	}
	.gottesdienste .leise {
		padding: var(--abstand-2);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.ganzer-plan {
		display: flex;
		justify-content: center;
		border-top: 1px solid var(--farbe-linie);
		padding-top: var(--abstand-1);
		margin-top: var(--abstand-1);
	}
	/* „Auf einen Blick“: drei gleich breite Kacheln, darunter „Plan drucken“. */
	.blick {
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.blick-titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 22px;
		line-height: 1.15;
	}
	.kacheln {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
	}
	.kachel {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-1);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		text-align: center;
		min-width: 0;
	}
	.kachel dt {
		order: 2;
		font-size: var(--text-etikett);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.kachel dd {
		margin: 0;
	}
	.kachel .zahl {
		order: 1;
		font-family: var(--schrift-anzeige);
		font-size: 26px;
		line-height: 1;
	}
	.kachel .zusatz {
		order: 3;
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	/* Feiertage wie am Papierplan rot, mit ✦ (P9a). */
	.feiertag :global(.titel),
	.feiertag .gd-titel {
		color: var(--farbe-wappen-rot);
		font-weight: 600;
	}
	.plan {
		margin-top: var(--abstand-3);
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		min-width: 0;
	}
	.feld input,
	.feld textarea {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.hilfe {
		font-weight: 400;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	/* P9f1 (Spez. §3): Vorschläge oben, abgesetzt von allen anderen. */
	.vorschlaege {
		padding-bottom: var(--abstand-2);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.wahl-titel {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.wahl input {
		width: 20px;
		height: 20px;
		flex: none;
		accent-color: var(--akzent);
	}
	.wahl.aus {
		color: var(--text-leise);
		cursor: default;
	}
	.grund {
		font-size: 14px;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
