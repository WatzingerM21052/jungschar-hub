<script lang="ts">
	import { untrack } from 'svelte';
	import { familieErfaehrt } from '#lib/echt/minis.svelte.ts';
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import type { RueckArt } from '#lib/rueckmeldung.ts';
	import { miniName } from '#lib/minis/namen.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Buehne from '#lib/components/Buehne.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import { idsSortiert } from '#lib/minis/sortierung.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { afterNavigate, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import MinisKopf, { type Fakt } from '#lib/components/minis/MinisKopf.svelte';
	import Demnaechst from '#lib/components/minis/Demnaechst.svelte';
	import DemnaechstDialog from '#lib/components/minis/DemnaechstDialog.svelte';
	import BitteErledigen from '#lib/components/minis/BitteErledigen.svelte';
	import EintragenDialog from '#lib/components/minis/EintragenDialog.svelte';
	import { minisErledigen } from '#lib/demo/minisErledigen.svelte.ts';
	import MinisPflegen from '#lib/components/minis/MinisPflegen.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import { kontextZeile } from '#lib/tageszeit.ts';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import ExtraDialog from '#lib/components/minis/extras/ExtraDialog.svelte';
	import WochenordnungDialog from '#lib/components/minis/WochenordnungDialog.svelte';
	import { nachWochenordnungSehen, neueWochenordnung } from '#lib/echt/wochenordnung.svelte.ts';
	import ProbeDialog from '#lib/components/minis/extras/ProbeDialog.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import NeuerPlan from '#lib/components/minis/NeuerPlan.svelte';
	import MinisKatalog from '#lib/components/minis/katalog/MinisKatalog.svelte';
	import PlanDruck from '#lib/components/minis/PlanDruck.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import { entwurfsWochen, wochenZeitraumLang, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { ausgabeBeschriften, istFerienwocheJetzt } from '#lib/demo/minisPlanAktionen.svelte.ts';
	import {
		aenderbareWochen,
		ausgabeZurueckziehen,
		letzteAusgabe,
		veroeffentlichteWocheAendern,
		veroeffentlichteWocheEntfernen,
		wocheAenderbar
	} from '#lib/demo/minisPlanAendern.svelte.ts';
	import WocheAendernDialog from '#lib/components/minis/WocheAendernDialog.svelte';
	import {
		abhakenFuer,
		anwesenheitSpeichern,
		type Abhaken
	} from '#lib/demo/minisAnwesenheit.svelte.ts';
	import WerWarDa from '#lib/components/minis/WerWarDa.svelte';
	import type { WocheAbhaken } from '#lib/components/minis/katalog/text.ts';
	import {
		alleGottesdienste,
		alleMinis,
		alleMinisMitEhemaligen,
		darfPlanFuehren,
		jetztLokal,
		planZeitraeume,
		uebernahmeAblehnen,
		vertretungBestaetigen
	} from '#lib/demo/minisAktionen.svelte.ts';
	import {
		extraAbsagen,
		extraAbsageZuruecknehmen,
		extraAendern,
		extraEintragen,
		extrasKommend,
		extraVorschlaege,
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
	import { offeneVertretungen } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		dientBei,
		gottesdiensteDerWoche,
		minisZahl,
		teamNummern,
		wochenEnde,
		wochenHinweise,
		zielGroesse,
		type Ausgabe,
		type Dienstwoche,
		type Vertretung,
		type WochenHinweis,
		verhindertAm,
		verhindertInWoche
	} from '#lib/minis/dienstwochen.ts';
	import { demnaechst, type DemnaechstEintrag } from '#lib/minis/demnaechst.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { PROBE_WORT } from '#lib/minis/extras.ts';
	import {
		ausgabeTitelVon,
		GRUSS_MAX,
		katalog,
		TITEL_MAX,
		wochenDerAusgabe
	} from '#lib/minis/katalog.ts';
	import { ausgabeTitel, zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import {
		dieseWoche,
		lageSatz,
		minisDerWoche,
		planEnde,
		teamsImPlan,
		wochenGeplant,
		wochenStatus,
		wochenStatusText,
		type AbschiedZuErledigen,
		type WochenStatus
	} from '#lib/minis/leitung.ts';
	import {
		abschiedBestaetigen,
		abschiedDochNicht,
		abschiedFolgenJetzt
	} from '#lib/demo/minisAbschied.svelte.ts';
	import { abschiedFolgenText } from '#lib/minis/abschied.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Minis-Plan im Leitungsraum (Rework P9a/P9b, D4): Reiter Heute, Plan,
	 * Neuer Plan und Minis. „Heute“ sagt zuerst, was zu tun ist (Vertretungen
	 * bestätigen oder eintragen), daneben diese Woche und den Überblick. Dazu
	 * der veröffentlichte Plan lesend mit Hinweisen je Woche, ein neuer Plan
	 * zum Vorschlagen, Umstellen und Veröffentlichen, und die Minis.
	 */
	const jetzt = jetztLokal();
	// Die Zeile über dem Titel („in 1¾ Std. Gottesdienst“) geht mit der Uhr mit,
	// wie der Himmel (Review #145); der Rest der Seite rechnet mit dem Ladezeitpunkt.
	let uhr = $state(jetzt);
	$effect(() => {
		const takt = setInterval(() => (uhr = jetztLokal()), 60_000);
		return () => clearInterval(takt);
	});
	const heute = jetzt.slice(0, 10);
	const uid = $props.id();

	type Bereich = 'heute' | 'plan' | 'neu' | 'minis';
	let bereich = $state<Bereich>('heute');
	/*
	 * Review Block 3 (K5): `?bereich=minis` (z. B. „Zurück“ vom Dankesblatt)
	 * öffnet den Reiter; danach nimmt `replaceState` den Parameter wieder
	 * aus der Adresse (wie auf /minis).
	 */
	afterNavigate(({ to }) => {
		// User 30.11.: Extra-Dienste und Proben aus dem Kalender-Detail direkt bearbeiten.
		const bearbeitenId = to?.url.searchParams.get('bearbeiten');
		if (bearbeitenId) {
			bearbeiten(bearbeitenId);
			try {
				replaceState(resolve('/leitung/minis'), {});
			} catch {
				// Router noch nicht bereit: Die Adresse bleibt, sonst ändert sich nichts.
			}
			return;
		}
		const wahl = to?.url.searchParams.get('bereich');
		if (wahl !== 'minis' && wahl !== 'plan') return;
		bereich = wahl;
		try {
			replaceState(resolve('/leitung/minis'), {});
		} catch {
			// Router noch nicht bereit: Die Adresse bleibt, sonst ändert sich nichts.
		}
	});

	// P9f2b §3.3: Auswahl und Zahlen aus den aktiven Minis, Namen auch für Ehemalige.
	const minis = $derived(alleMinis());
	const namen = $derived(new Map(alleMinisMitEhemaligen().map((m) => [m.id, m.name])));
	// Review Block 4 W1: Gelöschte Kinder stehen in fremden Vertretungen als Platzhalter.
	const name = (id: string | undefined) => miniName(namen, id);
	const inVorbereitung = $derived(new Set(minis.filter((m) => m.inVorbereitung).map((m) => m.id)));
	const oberminis = $derived(new Set(minis.filter((m) => m.obermini).map((m) => m.id)));
	const fixeAnzahl = $derived(minis.filter((m) => !m.inVorbereitung).length);
	const gottesdienste = $derived(alleGottesdienste());
	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const nachBeginn = (a: Vertretung, b: Vertretung) =>
		(gd(a.gottesdienstId)?.start ?? '').localeCompare(gd(b.gottesdienstId)?.start ?? '');

	// Nur Vertretungen zu Gottesdiensten, die es (noch) im Kalender gibt.
	const ohne = $derived(
		offeneVertretungen(demo.vertretungen, gottesdienste, jetzt).sort(nachBeginn)
	);

	const veroeffentlicht = $derived(demo.dienstwochen.filter((w) => w.veroeffentlicht));

	// D4 (Spez. §1): offene Punkte = „Bitte erledigen“; dieselbe Zahl im Satz und im Reiter.
	// F1: dieselbe Liste zählen Leitungsraum und Glocke (`minisErledigen`).
	const erledigen = $derived(minisErledigen(jetzt));
	const offenAnzahl = $derived(erledigen.length);
	// Zustand von `BitteErledigen`, der den Reiterwechsel übersteht.
	let alleSachen = $state(false);
	let neueGroessen = $state<Record<string, string>>({});
	const satz = $derived(lageSatz(offenAnzahl, planEnde(veroeffentlicht, heute)));

	// Bühne „Diese Woche“ (D4, Spez. §2.1): Minis, wie sie dienen (bestätigte Vertretungen eingerechnet).
	const diese = $derived(dieseWoche(veroeffentlicht, heute));
	// P9f2b §0b.2: Team-Nummer je veröffentlichter Woche, je Ausgabe ab 1 gezählt.
	const teams = $derived(
		new Map(
			demo.ausgaben.flatMap((a) => [...teamNummern(wochenDerAusgabe(a, veroeffentlicht)).entries()])
		)
	);
	const dieseTeam = $derived(diese ? teams.get(diese.id) : undefined);
	const dieseMinis = $derived(
		// P9f2c: Obermini → Minis → Neulinge, je alphabetisch.
		diese && !diese.alle
			? idsSortiert(minisDerWoche(diese, gottesdienste, demo.vertretungen), minis)
			: []
	);
	const buehneText = $derived.by(() => {
		if (!diese) return '';
		if (diese.alle) return 'Woche für alle';
		const n = gottesdiensteDerWoche(gottesdienste, diese.beginn).length;
		return `${mehrzahl(n, 'Gottesdienst', 'Gottesdienste')} · ${minisZahl(dieseMinis.length)}`;
	});

	// Status einer Woche in der Wochenansicht (Dialog aus „Demnächst“): nur Abmeldungen ohne Vertretung.
	const statusTon = (s: WochenStatus) =>
		s.art === 'alle' ? 'alle' : s.art === 'vollstaendig' ? 'gut' : 'fehlt';

	// „Auf einen Blick“ (Spez. §2.4): aktueller Plan wie im Katalog (`katalog().aktuell`).
	const aktuelle = $derived(katalog({ ausgaben: demo.ausgaben, heute }).aktuell);
	const teamAnzahl = $derived(
		aktuelle ? teamsImPlan(wochenDerAusgabe(aktuelle, veroeffentlicht)) : 0
	);
	const geplant = $derived(wochenGeplant(veroeffentlicht, heute));
	// P9f2b §0b.1: die Zahlen als Chips im Kopf.
	const fakten = $derived<Fakt[]>([
		{
			zahl: fixeAnzahl,
			wort: 'Minis',
			...(inVorbereitung.size ? { zusatz: `+${inVorbereitung.size} neu` } : {})
		},
		{ zahl: teamAnzahl, wort: 'Teams' },
		{ zahl: geplant, wort: 'Wochen geplant' }
	]);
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
		const wochen = entwurfsWochen(e, planZeitraeume());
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
		/** Rückmeldung am Bestätigen-Knopf, passend zur Handlung. */
		art: RueckArt;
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
			art: 'tauschen',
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
			art: 'ablehnen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = uebernahmeAblehnen(v.id);
				if (umkehr) melden('Abgelehnt, die Abmeldung ist wieder offen.', { rueckgaengig: umkehr });
			}
		});
	}

	// Vertretung von Hand (P9b Spez. §4), siehe `EintragenDialog`.
	let eintragenDialog = $state<ReturnType<typeof EintragenDialog>>();
	const eintragenOeffnen = (v: Vertretung) => eintragenDialog?.oeffnen(v);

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

	/*
	 * Extra-Dienste & Proben (P9f2a, Spez. §3): Meldungen direkt bestätigen
	 * oder ablehnen (mit Rückgängig), Absagen nach Rückfrage.
	 */
	const extras = $derived(extrasKommend());
	const proben = $derived(probenKommend());
	/*
	 * „Demnächst“ (P9f2b §0b.2): Gottesdienste, Extra-Dienste und Proben der
	 * nächsten drei Wochen; ein Klick öffnet die Details als Dialog.
	 */
	const naechsteTermine = $derived(
		demnaechst({
			heute,
			wochen: veroeffentlicht,
			gottesdienste,
			vertretungen: demo.vertretungen,
			teams,
			extras,
			proben: proben.map((p) => ({
				...p,
				kommen: probenStandFuer(p.termin.id)?.kommen.length ?? 0
			}))
		})
	);
	let demnaechstEintrag = $state<DemnaechstEintrag>();
	let demnaechstAuf = $state(false);
	function demnaechstOeffnen(e: DemnaechstEintrag) {
		demnaechstEintrag = e;
		demnaechstAuf = true;
	}
	/*
	 * Abschied (P9f2b §3.2): „Bestätigen“ fragt mit den Folgen nach (ab dem
	 * Tag, nie vor heute), „Doch nicht“ fragt nach und schickt der Familie
	 * eine Glocke („Nachfragen“ in `BitteErledigen`).
	 */
	function abschiedBestaetigenFragen(e: AbschiedZuErledigen) {
		const wer = name(e.miniId);
		const f = abschiedFolgenJetzt(e.miniId, e.ab < heute ? heute : e.ab);
		fragen({
			titel: 'Abschied bestätigen?',
			text: f ? abschiedFolgenText(wer, f) : '',
			knopf: 'Abschied bestätigen',
			art: 'verlassen',
			aktion: () => {
				const umkehr = abschiedBestaetigen(e.abschiedId);
				if (umkehr) melden('Abschied bestätigt.', { rueckgaengig: umkehr });
				else melden('Das war nicht möglich.');
			}
		});
	}
	function abschiedDochNichtFragen(e: AbschiedZuErledigen) {
		fragen({
			titel: 'Abschied gilt nicht?',
			text: `${name(e.miniId)} bleibt Mini. ${familieErfaehrt()}`,
			knopf: 'Doch nicht',
			art: 'aufnehmen',
			aktion: () => {
				const umkehr = abschiedDochNicht(e.abschiedId);
				if (umkehr) melden('Abschied gilt nicht.', { rueckgaengig: umkehr });
				else melden('Das war nicht möglich.');
			}
		});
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
	let ordnungOffen = $state(false);
	let ordnungNr = $state(0);
	function ordnungOeffnen() {
		ordnungNr += 1;
		ordnungOffen = true;
	}
	$effect(() => {
		if (darf) untrack(() => void nachWochenordnungSehen());
	});
	function probeOeffnen(vorlage?: ProbeSicht) {
		probeVorlage = vorlage;
		probeNr += 1;
		probeOffen = true;
	}
	/*
	 * Review W1: Nach „Bearbeiten“ aus „Demnächst“ kommt der Fokus beim
	 * Schließen des Formulars auf die Zeile des Termins zurück.
	 */
	let zurueckZu = $state<string | null>(null);
	$effect(() => {
		if (!zurueckZu || extraOffen || probeOffen) return;
		const id = zurueckZu;
		zurueckZu = null;
		setTimeout(() =>
			document.querySelector<HTMLElement>(`[data-eintrag="${CSS.escape(id)}"]`)?.focus()
		);
	});
	function bearbeiten(terminId: string) {
		zurueckZu = terminId;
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
			art: 'absagen',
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
	const darf = $derived(darfPlanFuehren());

	/*
	 * P9f2c (#145): veröffentlichten Plan nachträglich ändern. Nur Wochen, die
	 * noch nicht begonnen haben; „Ausgabe zurückziehen“ nur für die letzte
	 * Ausgabe (sonst bliebe eine Lücke, die kein neuer Plan füllen kann).
	 */
	let aendernWoche = $state<Dienstwoche | null>(null);
	let aendernOffen = $state(false);
	let aendernNr = $state(0);
	function wocheAendernOeffnen(w: Dienstwoche) {
		aendernWoche = w;
		aendernNr += 1;
		aendernOffen = true;
	}
	function wocheAendern(auswahl: string[], alle: boolean) {
		if (!aendernWoche) return;
		const wann = wochenZeitraumLang(aendernWoche.beginn);
		const umkehr = veroeffentlichteWocheAendern(aendernWoche.id, auswahl, alle);
		if (umkehr) melden(`Woche ${wann} geändert.`, { rueckgaengig: umkehr });
		else melden('Nichts geändert.');
	}
	function wocheEntfernenFragen(w: Dienstwoche) {
		const wann = wochenZeitraumLang(w.beginn);
		const letzte = !veroeffentlicht.some((x) => x.beginn > w.beginn);
		fragen({
			titel: `Woche ${wann} entfernen?`,
			text: `Die Woche verschwindet aus dem Plan, Vertretungen darin gelten nicht mehr. Die Familien der eingeteilten Minis bekommen eine Meldung.${letzte ? '' : ' Diese Woche bleibt danach leer: Ein neuer Plan schließt erst nach der letzten Woche an.'}`,
			knopf: 'Entfernen',
			art: 'loeschen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = veroeffentlichteWocheEntfernen(w.id);
				if (umkehr) melden(`Woche ${wann} entfernt.`, { rueckgaengig: umkehr });
				else melden('Das war nicht möglich.');
			}
		});
	}
	const wochenAktionen = (w: Dienstwoche) =>
		darf && wocheAenderbar(w)
			? [
					{ text: 'Woche ändern …', aktion: () => wocheAendernOeffnen(w) },
					{ text: 'Woche entfernen …', aktion: () => wocheEntfernenFragen(w), gefahr: true }
				]
			: [];
	function zurueckziehenFragen(a: Ausgabe) {
		const wochen = aenderbareWochen(a.id);
		const ab = wochenZeitraumLang(wochen[0].beginn);
		fragen({
			titel: 'Ausgabe zurückziehen?',
			text: `${wochen.length === 1 ? `Die Woche ${ab} fällt` : `${mehrzahl(wochen.length, 'Woche', 'Wochen')} ab ${ab} fallen`} weg, Vertretungen darin gelten nicht mehr. Laufende und vergangene Wochen bleiben. Alle Minis-Familien bekommen eine Meldung. Danach lässt sich ab dieser Woche neu planen.`,
			knopf: 'Zurückziehen',
			art: 'zurueckziehen',
			gefaehrlich: true,
			aktion: () => {
				const umkehr = ausgabeZurueckziehen(a.id);
				if (umkehr) melden('Ausgabe zurückgezogen.', { rueckgaengig: umkehr });
				else melden('Das war nicht möglich.');
			}
		});
	}
	const ausgabeAktionen = (a: Ausgabe) =>
		darf && letzteAusgabe()?.id === a.id && aenderbareWochen(a.id).length
			? [
					{
						text: 'Ausgabe zurückziehen …',
						aktion: () => zurueckziehenFragen(a),
						gefahr: true
					}
				]
			: [];
</script>

<svelte:head><title>{wortschatz.minisDienstplan.name} · Leitung · Jungschar-Hub</title></svelte:head
>

<!--
	Schmaler gemeinsamer Kopf (P9f2b §0b.1) auf allen Reitern: der Satz fasst
	die Lage zusammen (D4), die Zahlen der bisherigen Karte „Auf einen Blick“
	stehen als Chips daneben, dazu „Plan drucken“. Ohne Recht nur der Titel.
-->
{#if darf && bereich === 'minis'}
	<!-- P9f2c Teil B: Reiter „Minis“ vor dem Tageshimmel, der Kopf auf Glas. -->
	<Tageshimmel />
{/if}
<MinisKopf
	titel={wortschatz.minisDienstplan.name}
	glas={darf && bereich === 'minis'}
	ueberzeile={darf && bereich === 'minis' ? kontextZeile(new Date(uhr), gottesdienste) : null}
	untertitel={darf
		? satz
		: 'Vertretungen bestätigen, den Plan im Blick behalten und neue Pläne erstellen.'}
	fakten={darf ? fakten : []}
>
	{#snippet aktionen()}
		{#if darf && druck && (bereich === 'heute' || bereich === 'plan')}
			<Knopf class="nur-icon" aria-label="Plan drucken" onclick={() => window.print()}
				><Icon name="printer" groesse={20} /></Knopf
			>
		{/if}
	{/snippet}
</MinisKopf>

{#if !darf}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Den Minis-Plan führen nur Minis-Verantwortliche, Jungschar-Verantwortliche und Admin."
	/>
{:else}
	<div {@attach randVerlauf} class="werkzeug">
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
			Reiter „Heute“ (P9f2b §0b.2, Review W4): am Handy eine Spalte (Bitte
			erledigen, Diese Woche, Demnächst), ab 1024 px Inhaltsbreite zwei
			Spalten (1,35 : 1): links „Bitte erledigen“ und darunter „Diese
			Woche“, rechts nur die Zeitleiste „Demnächst“.
		-->
		<div class="heute-rahmen">
			<div class="heute">
				<div class="links">
					<!-- „Bitte erledigen“ (D4, Spez. §2.2; P9f2b §0b.2), siehe `BitteErledigen`. -->
					<BitteErledigen
						{erledigen}
						{name}
						onabhaken={abhakenOeffnen}
						oneintragen={eintragenOeffnen}
						onbestaetigen={bestaetigenFragen}
						onablehnen={ablehnenFragen}
						onabschiedBestaetigen={abschiedBestaetigenFragen}
						onabschiedDochNicht={abschiedDochNichtFragen}
						bind:alleSachen
						bind:neueGroessen
					/>

					<!--
					„Diese Woche“ (P9f2b §0b.2): kompakt ohne Bild, Team aus
					`teamNummern`, Oberminis mit Stern; links unter „Bitte erledigen“.
				-->
					<div class="platz-buehne">
						{#if diese}
							<Buehne
								ueber={dieseTeam ? `Diese Woche · Team ${dieseTeam}` : 'Diese Woche'}
								ueberIcon="calendar-clock"
								titel={wochenZeitraumLang(diese.beginn)}
								text={buehneText}
							>
								{#if dieseMinis.length}
									<ul class="marken" aria-label="Minis dieser Woche">
										{#each dieseMinis as id (id)}
											<li><Namensmarke vorname={name(id)} obermini={oberminis.has(id)} /></li>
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
				</div>

				<div class="rechts">
					<!--
						„Demnächst“ (P9f2b §0b.2): die nächsten drei Wochen als Zeitleiste,
						ersetzt „Die nächsten Wochen“ und „Extra-Dienste & Proben“. Ein Klick
						öffnet die Details als Dialog, „Neu“ die Dialoge zum Eintragen.
					-->
					<Demnaechst
						gruppen={naechsteTermine}
						onoeffnen={demnaechstOeffnen}
						oneintragen={() => extraOeffnen()}
						onansetzen={() => probeOeffnen()}
						onwochenordnung={ordnungOeffnen}
						neueWochenordnung={neueWochenordnung()}
						onganzerPlan={() => (bereich = 'plan')}
					/>
				</div>
			</div>
		</div>
	{:else if bereich === 'plan'}
		<!-- User 30.11.: Erklärung hinter ⓘ statt als Kasten. -->
		<div class="erklaer-zeile">
			<Erklaerung
				titel="Plan ändern"
				label="Plan ändern"
				text="Wochen, die noch nicht begonnen haben, ändert ihr über die drei Punkte an der Woche. Die Familien bekommen dann eine Meldung. Einen neuen Plan erstellt ihr im Reiter „Neuer Plan“."
			/>
		</div>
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
				ferienwoche={istFerienwocheJetzt}
				geaendert={demo.minisGeaendert}
				{wochenAktionen}
				{ausgabeAktionen}
				darstellung={design('minisplan')}
				kopf={design('plankopf')}
				besetzen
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

	<!-- Details zu „Demnächst“ (P9f2b §0b.2); die Wochenansicht wie bisher aufgeklappt. -->
	{#snippet wocheAnsicht(wocheId: string)}
		{@const w = veroeffentlicht.find((x) => x.id === wocheId)}
		{#if w}
			{@const status = wochenStatus(w, ohne)}
			<div class="woche-ansicht">
				<p class="woche-kopf">
					<span class="woche-zeitraum">{wochenZeitraumLang(w.beginn)}</span>
					<MinisStatus ton={statusTon(status)} text={wochenStatusText(status)} />
				</p>
				<ul class="gottesdienste" aria-label="Gottesdienste der Woche">
					{#each gottesdiensteDerWoche(gottesdienste, w.beginn) as g (g.id)}
						{@const tag = g.start.slice(0, 10)}
						<li class:feiertag={g.feiertag}>
							<Zeile
								titel={g.titel}
								text="{uhrzeit(g.start)} · {w.alle
									? 'alle Minis'
									: idsSortiert(dientBei(w, g.id, demo.vertretungen), minis)
											.map(name)
											.join(', ')}"
							>
								{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
							</Zeile>
						</li>
					{:else}
						<li class="leise">In dieser Woche stehen keine Gottesdienste im Kalender.</li>
					{/each}
				</ul>
			</div>
		{/if}
	{/snippet}
	<DemnaechstDialog
		bind:offen={demnaechstAuf}
		eintrag={demnaechstEintrag}
		woche={wocheAnsicht}
		extra={demnaechstEintrag?.art === 'extra'
			? extras.find((x) => x.termin.id === demnaechstEintrag?.id)
			: undefined}
		probe={demnaechstEintrag?.art === 'probe'
			? proben.find((x) => x.termin.id === demnaechstEintrag?.id)
			: undefined}
		{name}
		ordnen={(ids) => idsSortiert(ids, minis)}
		stand={probenStandFuer}
		onbearbeiten={bearbeiten}
		onabsagen={absagenFragen}
		onzuruecknehmen={absageZuruecknehmen}
	/>

	{#if abhaken}
		{#key abhakenNr}
			<WerWarDa
				bind:offen={abhakenOffen}
				start={abhaken.gottesdienst.start}
				untertitel="{formatUhrzeit(abhaken.gottesdienst.start)} · {abhaken.gottesdienst.titel}"
				eingeteilt={idsSortiert(abhaken.eingeteilt, minis)}
				weitere={abhaken.weitere}
				bestehend={abhaken.bestehend}
				{namen}
				onspeichern={abhakenSpeichern}
			/>
		{/key}
	{/if}

	{#key ordnungNr}
		{#if ordnungNr}<WochenordnungDialog bind:offen={ordnungOffen} {jetzt} />{/if}
	{/key}
	{#key extraNr}
		{#if extraNr}
			<ExtraDialog
				bind:offen={extraOffen}
				vorlage={extraVorlage}
				vorschlaege={extraVorschlagListe}
				verhindert={(id, tag) => verhindertAm(planZeitraeume(), id, tag)}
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

	<EintragenDialog bind:this={eintragenDialog} {minis} {gottesdienste} {name} />

	{#if beschriftenFuer}
		<Bestaetigung
			bind:offen={beschriftenOffen}
			rueckmeldung="speichern"
			titel="Titel und Gruß ändern"
			groesse="mittel"
			icon="pencil"
			erklaerung="Steht auf dem Titelblatt des Plans."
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

	{#if aendernWoche}
		{@const w = aendernWoche}
		{#key aendernNr}
			<WocheAendernDialog
				bind:offen={aendernOffen}
				woche={w}
				titel="Woche {wochenZeitraumLang(w.beginn)} ändern"
				{minis}
				abwesend={(id) => verhindertInWoche(planZeitraeume(), id, w.beginn)}
				onuebernehmen={wocheAendern}
			/>
		{/key}
	{/if}

	{#if frage}
		<Bestaetigung
			bind:offen={frageOffen}
			rueckmeldung={frage.art}
			titel={frage.titel}
			groesse="klein"
			bestaetigenText={frage.knopf}
			gefaehrlich={frage.gefaehrlich}
			onbestaetigen={frage.aktion}
		>
			{frage.text}
		</Bestaetigung>
	{/if}
{/if}

<style>
	/*
	 * „Heute“ (P9f2b §0b.2): eine Spalte am Handy (Bitte erledigen, Diese
	 * Woche, dann der Rest), ab 1024 px Inhaltsbreite zwei Spalten im
	 * Verhältnis 1,35 : 1. Gemessen wird die Inhaltsbreite, nicht das Fenster.
	 */
	.heute-rahmen {
		container-type: inline-size;
	}
	.heute {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
	}
	.links,
	.rechts {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		min-width: 0;
	}
	@container (min-width: 1024px) {
		.heute {
			display: grid;
			grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
			gap: var(--abstand-karten);
			align-items: start;
		}
	}
	.werkzeug {
		overflow-x: auto;
		/* Platz für den Fokusring (3 px + Abstand), sonst schneidet der Scroll-
		   Bereich ihn ab; der negative Rand hält den Inhalt an seiner Stelle. */
		padding: 6px 0 var(--abstand-4);
		margin-top: -6px;
		scrollbar-width: none;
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
	/* Wochenansicht im Dialog aus „Demnächst“. */
	.woche-ansicht {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		color: var(--text);
	}
	.woche-kopf {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.woche-zeitraum {
		font-weight: 700;
	}
	.gottesdienste {
		list-style: none;
		margin: 0;
		padding: 0;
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
	/* Feiertage wie am Papierplan rot, mit ✦ (P9a). */
	.feiertag :global(.titel) {
		color: var(--farbe-wappen-rot);
		font-weight: 700;
	}
	.plan {
		margin-top: var(--abstand-3);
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

	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	/* Bündig mit der rechten Kante der Plan-Karte (max. 960 px). */
	.erklaer-zeile {
		display: flex;
		justify-content: flex-end;
		max-width: 960px;
		margin-bottom: var(--abstand-2);
	}
</style>
