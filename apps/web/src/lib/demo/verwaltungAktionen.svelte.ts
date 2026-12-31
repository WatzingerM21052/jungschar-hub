/**
 * Heikle Verwaltungsaktionen (Paket 5a, Spez. §1.1, §2.3, §5): GL ernennen
 * und entfernen, Rollen ändern, Gruppen löschen und auflösen, Kinder löschen
 * und wiederherstellen, Massen-Löschung. Eigenes Modul, damit
 * `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder dieses Modul (siehe dort), die Aktionen hier
 * dürfen beides importieren.
 *
 * Task 2: Löschen und Papierkorb. Task 3: Gruppen anlegen/löschen/auflösen,
 * Massen-Löschung, GL ernennen/entfernen, Personen/Rollen.
 */
import { neueKennung } from '../kennung';
import {
	darfGruppeVerwalten,
	ich,
	offeneAufloesungen,
	offeneLoeschanfragen,
	ungeseheneMassenHinweise
} from './auswahl.svelte';
import { verwaltungAnfragen } from '../leitung';
import {
	ausGruppeNehmen,
	demo,
	glRechtFehlt,
	melden,
	nichtMehrDabei,
	protokollieren
} from './zustand.svelte';
import { begruendungFehler, papierkorbAbgelaufen } from '../verwaltung/loeschen';
import { gruppeEingabeFehler, type GruppeBearbeitenEingabe } from '../verwaltung/gruppen';
import { istAdmin, istVerwaltung } from '../verwaltung/rechte';
import { minisDatenEntfernen, minisDatenWiederherstellen } from './minisLoeschen.svelte';
import { passwortStimmt } from './passwort';
import { sondergruppen } from './termine';
import {
	heuteDemo,
	offeneUebergabe,
	offeneUebergabenZurueckziehen
} from './uebergabeAktionen.svelte';
import type {
	Aufloesungsanfrage,
	AufloesungsWahl,
	Kind,
	KindSchnappschuss,
	Loeschanfrage,
	Papierkorbeintrag,
	Verwaltungsgruppe
} from '../verwaltung/modell';
import { STUFE_TEXT } from '../verwaltung/modell';

/** Verantwortliche oder Admin, nur in der Leitungsansicht (nie als Eltern/Jugend-Rolle). */
function darfVerwalten(): boolean {
	return demo.rolle === 'leitung' && istVerwaltung(ich());
}

/**
 * Nur der Admin, in der Leitungsansicht: Wiederherstellen (egal wer gelöscht
 * hat), eine Gruppe auflösen/samt Kindern löschen und Stufen ändern (global
 * constraints).
 */
function nurAdmin(): boolean {
	return demo.rolle === 'leitung' && istAdmin(ich());
}

/** GL dieser Gruppe oder Verwaltung, nur in der Leitungsansicht. */
function darfGruppeOderVerwaltung(gruppeId: string): boolean {
	return demo.rolle === 'leitung' && darfGruppeVerwalten(gruppeId);
}

const vonAngemeldeter = () => {
	const vonId = demo.ichId;
	const vonName = demo.personen.find((p) => p.id === vonId)?.name ?? vonId;
	return { vonId, vonName };
};

/**
 * Baut den Schnappschuss eines Kindes (für den Papierkorb) und entfernt es
 * danach restlos aus dem Zustand: `demo.kinder`, `demo.abzeichen`, jeder
 * `demo.anwesenheit`-Liste, jedem `termine[].fuer`, `demo.einladungen`,
 * `demo.wechsel`, `demo.loeschanfragen` und jedem `demo.einteilungen[].kinder`,
 * dazu alle Minis-Daten (`minisDatenEntfernen`, Review P9f2b Block 4 W1).
 * Unbekanntes Kind ergibt `null`, ohne etwas zu ändern. Intern: Task 3 nutzt
 * diese Hilfe für die Massen-Löschung mit.
 */
function kindEntfernen(kindId: string): KindSchnappschuss | null {
	const index = demo.kinder.findIndex((k) => k.id === kindId);
	if (index < 0) return null;

	const schnappschuss: KindSchnappschuss = structuredClone(
		$state.snapshot({
			kind: demo.kinder[index],
			abzeichen: demo.abzeichen[kindId] ?? [],
			anwesenheit: Object.entries(demo.anwesenheit)
				.filter(([, kinder]) => kinder.includes(kindId))
				.map(([terminId]) => terminId),
			fuer: demo.termine.filter((t) => t.fuer?.includes(kindId)).map((t) => t.id),
			einladungen: demo.einladungen.filter((e) => e.kindId === kindId),
			wechsel: demo.wechsel.filter((w) => w.kindId === kindId),
			einteilungen: demo.einteilungen.filter((e) => e.kinder.includes(kindId)).map((e) => e.id)
		})
	);
	// D5 (Prüfliste F5): Das Foto zum Erkennen gilt bis zum Austritt und kommt
	// nicht in den Papierkorb. Beim Wiederherstellen fehlt es, die Familie
	// kann es neu hochladen.
	delete schnappschuss.kind.erkennungsFoto;

	demo.kinder.splice(index, 1);
	delete demo.abzeichen[kindId];
	for (const terminId of schnappschuss.anwesenheit) {
		demo.anwesenheit[terminId] = demo.anwesenheit[terminId].filter((id) => id !== kindId);
	}
	for (const t of demo.termine) {
		if (t.fuer) t.fuer = t.fuer.filter((id) => id !== kindId);
	}
	demo.einladungen = demo.einladungen.filter((e) => e.kindId !== kindId);
	demo.wechsel = demo.wechsel.filter((w) => w.kindId !== kindId);
	demo.loeschanfragen = demo.loeschanfragen.filter((l) => l.kindId !== kindId);
	for (const e of demo.einteilungen) {
		e.kinder = e.kinder.filter((id) => id !== kindId);
	}
	// Review P9f2b Block 4 W1: Löschrecht geht vor Archiv, alle Minis-Daten gehen mit.
	schnappschuss.minis = minisDatenEntfernen(kindId);
	// Archiv (28.11.): auch aus gelöschten Terminen (Art. 17 geht vor).
	schnappschuss.archivTermine = [];
	for (const g of demo.termineGeloescht) {
		const fuer = !!g.termin.fuer?.includes(kindId);
		const da = !!g.anwesenheit?.includes(kindId);
		if (!fuer && !da) continue;
		schnappschuss.archivTermine.push({ terminId: g.termin.id, fuer, da });
		if (g.termin.fuer) g.termin.fuer = g.termin.fuer.filter((id) => id !== kindId);
		if (g.anwesenheit) g.anwesenheit = g.anwesenheit.filter((id) => id !== kindId);
	}

	return schnappschuss;
}

/** Einen Papierkorbeintrag für genau ein gelöschtes Kind anlegen. */
function papierkorbEintragen(stichtag: string, schnappschuss: KindSchnappschuss): void {
	const { vonId, vonName } = vonAngemeldeter();
	demo.papierkorb.push({
		id: neueKennung('pk'),
		art: 'kind',
		geloeschtAm: stichtag,
		vonId,
		vonName,
		kinder: [schnappschuss],
		gesehenVon: []
	});
}

/**
 * Verantwortliche oder Admin löschen ein Kind (mit Rückfrage in der
 * Oberfläche). Protokolliert wird vor dem Entfernen, damit der Schnappschuss
 * den Namen noch findet (global constraints). Unbekanntes Kind oder falsche
 * Rolle: `false`, nichts ändert sich, kein Protokoll.
 */
export function kindLoeschen(kindId: string, stichtag: string): boolean {
	if (!darfVerwalten()) return false;
	if (!demo.kinder.some((k) => k.id === kindId)) return false;
	protokollieren('kind-geloescht', { kindId });
	const schnappschuss = kindEntfernen(kindId)!;
	papierkorbEintragen(stichtag, schnappschuss);
	return true;
}

/**
 * Verantwortliche oder Admin bestätigen eine Löschanfrage: wie `kindLoeschen`,
 * aber mit der Aktion `'loeschung-bestaetigt'`. Die Anfrage verschwindet
 * dabei (sie gehört zum Kind und wird in `kindEntfernen` mitentfernt).
 * Hat die Familie es verlangt, ist es sofort endgültig (Entscheidung 0034).
 */
export function loeschanfrageBestaetigen(id: string, stichtag: string): boolean {
	if (!darfVerwalten()) return false;
	const anfrage = demo.loeschanfragen.find((a) => a.id === id);
	if (!anfrage) return false;
	const kind = demo.kinder.find((k) => k.id === anfrage.kindId);
	if (!kind) return false;
	const vorname = kind.vorname;
	protokollieren('loeschung-bestaetigt', { kindId: anfrage.kindId });
	const schnappschuss = kindEntfernen(anfrage.kindId)!;
	if (anfrage.grund !== 'eltern') papierkorbEintragen(stichtag, schnappschuss);
	loeschungMelden(anfrage, vorname, 'bestätigt', '/mehr/kinder');
	return true;
}

/**
 * Verantwortliche oder Admin lehnen eine Löschanfrage ab (Spez. §5,
 * Entscheidung 19.10.): bei `grund: 'eltern'` nur mit gültiger Begründung
 * (sonst `false`, nichts ändert sich), die das Kind im Stammblatt „Mein
 * Kind“ sieht. Bei `grund: 'nicht-mehr-dabei'` entsperrt es das Kind (die
 * Begründung wird dabei ignoriert). Die Anfrage verschwindet in beiden
 * Fällen, Protokoll `'loeschung-abgelehnt'`.
 */
export function loeschanfrageAblehnen(id: string, stichtag: string, begruendung?: string): boolean {
	if (!darfVerwalten()) return false;
	const index = demo.loeschanfragen.findIndex((a) => a.id === id);
	if (index < 0) return false;
	const anfrage = demo.loeschanfragen[index];
	const kind = demo.kinder.find((k) => k.id === anfrage.kindId);
	if (!kind) return false;

	const warGesperrt = kind.status === 'gesperrt';

	if (anfrage.grund === 'eltern') {
		const text = begruendung ?? '';
		if (begruendungFehler(text)) return false;
		const { vonName } = vonAngemeldeter();
		kind.loeschAblehnung = {
			am: stichtag,
			vonName,
			begruendung: text.trim(),
			antragVom: anfrage.datum
		};
		// Wurde das Kind inzwischen als „nicht mehr dabei“ gemeldet, hängt es
		// sonst gesperrt ohne Gruppe und ohne Anfrage fest (Gesamt-Review F2):
		// entsperren, es steht dann unter „Nicht zugeordnet“.
		if (warGesperrt) kind.status = 'aktiv';
	} else {
		kind.status = 'aktiv';
	}
	// Wird das Kind dabei aktiv und hat keine Gruppe, ist es „ohne Gruppe“ im
	// Sinn des Hinweises (Paket 5b Task 4). War es schon aktiv (kein echtes
	// Entsperren hier), bleibt ein bestehendes ohneGruppeSeit unverändert.
	if (warGesperrt && kind.gruppen.length === 0) kind.ohneGruppeSeit = stichtag;

	demo.loeschanfragen.splice(index, 1);
	protokollieren('loeschung-abgelehnt', { kindId: anfrage.kindId });
	loeschungMelden(anfrage, kind.vorname, 'abgelehnt', `/mehr/kinder/${kind.id}`);
	return true;
}

/**
 * Glocke (Rework P5): Wer die Löschanfrage gestellt hat, erfährt die
 * Entscheidung. Eltern-Anträge führen zu „Meine Kinder“, Anträge einer GL
 * („nicht mehr dabei“) zur Gruppe.
 */
function loeschungMelden(
	anfrage: Loeschanfrage,
	vorname: string,
	ergebnis: 'bestätigt' | 'abgelehnt',
	elternPfad: string
): void {
	melden({
		id: `loeschung:${anfrage.id}`,
		art: 'anfrage',
		text: `Deine Löschanfrage für ${vorname} wurde ${ergebnis}`,
		pfad: anfrage.grund === 'eltern' ? elternPfad : '/leitung/gruppe',
		an: [anfrage.vonId]
	});
}

/** Ein wiederhergestelltes Kind einfügen, mit allen Abhängigkeiten, die noch passen. */
function kindWiederherstellen(schnappschuss: KindSchnappschuss, stichtag: string): void {
	const gruppenIds = demo.gruppen.map((g) => g.id);
	// Sondergruppen (minis/pfarre/aktion, termine.ts) sind keine
	// `Verwaltungsgruppe` und stehen nie in `demo.gruppen` — sie kommen aber
	// trotzdem zurück (Block-Review Fix L2). Nur eine echte Wechselanfrage
	// bleibt unten auf `demo.gruppen` beschränkt.
	const gruppen = schnappschuss.kind.gruppen.filter(
		(g) => gruppenIds.includes(g) || Object.hasOwn(sondergruppen, g)
	);
	const kind: Kind = {
		...schnappschuss.kind,
		gruppen,
		status: 'aktiv',
		// Paket 5b Task 4: hat das Kind jetzt eine Gruppe, zählt ein alter
		// (überholter) Schnappschuss-Wert nicht mehr; ohne Gruppe gilt der Tag
		// des Wiederherstellens als neuer Anfang.
		ohneGruppeSeit: gruppen.length === 0 ? stichtag : undefined
	};
	demo.kinder.push(kind);

	if (schnappschuss.abzeichen.length > 0) demo.abzeichen[kind.id] = schnappschuss.abzeichen;

	for (const terminId of schnappschuss.anwesenheit) {
		if (!demo.anwesenheit[terminId]) demo.anwesenheit[terminId] = [];
		if (!demo.anwesenheit[terminId].includes(kind.id)) demo.anwesenheit[terminId].push(kind.id);
	}

	for (const terminId of schnappschuss.fuer) {
		const termin = demo.termine.find((t) => t.id === terminId);
		if (!termin) continue;
		if (!termin.fuer) termin.fuer = [];
		if (!termin.fuer.includes(kind.id)) termin.fuer.push(kind.id);
	}
	for (const a of schnappschuss.archivTermine ?? []) {
		const g = demo.termineGeloescht.find((x) => x.termin.id === a.terminId);
		if (!g) continue;
		if (a.fuer && !g.termin.fuer?.includes(kind.id))
			g.termin.fuer = [...(g.termin.fuer ?? []), kind.id];
		if (a.da && !g.anwesenheit?.includes(kind.id))
			g.anwesenheit = [...(g.anwesenheit ?? []), kind.id];
	}

	// Die Einladung hat keine eigene Gruppen-Angabe: Sie kommt nur zurück, wenn
	// das Kind danach noch einer bestehenden Gruppe angehört (sonst „Nicht
	// zugeordnet“, eine neue Einladung macht dann keinen Sinn mehr).
	if (kind.gruppen.length > 0) {
		for (const einladung of schnappschuss.einladungen) demo.einladungen.push(einladung);
	}

	// Ein Wechsel kommt nur zurück, wenn Ursprungs- und Zielgruppe noch existieren.
	for (const wechsel of schnappschuss.wechsel) {
		if (gruppenIds.includes(wechsel.vonGruppe) && gruppenIds.includes(wechsel.nachGruppe)) {
			demo.wechsel.push(wechsel);
		}
	}

	for (const einteilungId of schnappschuss.einteilungen) {
		const einteilung = demo.einteilungen.find((e) => e.id === einteilungId);
		if (einteilung && !einteilung.kinder.includes(kind.id)) einteilung.kinder.push(kind.id);
	}

	if (schnappschuss.minis) minisDatenWiederherstellen(kind.id, schnappschuss.minis);
}

/**
 * Nur der Admin stellt einen Papierkorbeintrag wieder her (global
 * constraints), egal wer gelöscht hat. Abgelaufen oder unbekannt: `false`.
 * Ist eine der wiederherzustellenden IDs (Gruppe oder Kind) schon vergeben,
 * ändert sich nichts (`false`): Erst wird alles geprüft, erst danach etwas
 * verändert. Bei `art: 'gruppe'` kommt zuerst die Gruppe zurück (nur noch
 * bestehende Personen in `leitung`), danach die Kinder einer Massen-Löschung
 * — so behalten sie die gerade wiederhergestellte Gruppe in `kind.gruppen`.
 */
export function wiederherstellen(eintragId: string, stichtag: string): boolean {
	if (!nurAdmin()) return false;
	const index = demo.papierkorb.findIndex((e) => e.id === eintragId);
	if (index < 0) return false;
	const eintrag = demo.papierkorb[index];
	if (papierkorbAbgelaufen(eintrag, stichtag)) return false;

	if (eintrag.art === 'gruppe' && eintrag.gruppe) {
		if (demo.gruppen.some((g) => g.id === eintrag.gruppe!.id)) return false;
	}
	if (eintrag.kinder.some((s) => demo.kinder.some((k) => k.id === s.kind.id))) return false;

	if (eintrag.art === 'gruppe' && eintrag.gruppe) {
		const personenIds = demo.personen.map((p) => p.id);
		const gruppe: Verwaltungsgruppe = {
			...eintrag.gruppe,
			leitung: eintrag.gruppe.leitung.filter((id) => personenIds.includes(id))
		};
		demo.gruppen.push(gruppe);
	}

	for (const schnappschuss of eintrag.kinder) kindWiederherstellen(schnappschuss, stichtag);

	// Massen-Löschung: Kinder, die noch in einer weiteren Gruppe waren, wurden
	// nur herausgenommen. Sie kommen zurück in die Gruppe, wenn es sie noch gibt
	// und sie aktiv sind (ein inzwischen gesperrtes Kind bekäme sonst still eine
	// Gruppe zurück). Gruppen-Codes und wartende Anmeldungen kommen bewusst
	// nicht zurück: Ein Code läuft ohnehin ab, eine Anmeldung stellt man neu.
	if (eintrag.art === 'gruppe' && eintrag.gruppe) {
		const gruppeId = eintrag.gruppe.id;
		for (const kindId of eintrag.herausgenommen ?? []) {
			const kind = demo.kinder.find((k) => k.id === kindId);
			if (kind && kind.status === 'aktiv' && !kind.gruppen.includes(gruppeId)) {
				kind.gruppen.push(gruppeId);
				// Block-Review Fix L4: hat die Gruppe zurück, ein altes
				// ohneGruppeSeit zählt nicht mehr.
				kind.ohneGruppeSeit = undefined;
			}
		}
	}

	demo.papierkorb.splice(index, 1);
	protokollieren('wiederhergestellt', {
		gruppeId: eintrag.gruppe?.id,
		kindId: eintrag.kinder.length === 1 ? eintrag.kinder[0].kind.id : undefined
	});
	return true;
}

/** Höchstens so viele Zeichen für den Namen einer neu angelegten Person (Spez. §1.1). */
const PERSON_NAME_MAX = 40;

/**
 * Großbuchstaben/Umlaute/Sonderzeichen raus: Kleinbuchstaben, `ä/ö/ü` als
 * `ae/oe/ue`, `ß` als `ss`, alles andere (auch Leerzeichen) wird zu `-`.
 * Bleibt nichts übrig (z. B. ein reiner Emoji-Name), gilt „gruppe“ als Basis.
 */
function gruppenSlug(name: string): string {
	const slug = name
		.trim()
		.toLowerCase()
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'gruppe';
}

/**
 * Schon vergeben: eine bestehende Gruppe, eine Sondergruppe (minis usw.),
 * eine Gruppe im Papierkorb (auch eine schon abgelaufene, solange sie noch
 * im Zustand steht) oder eine Wechselanfrage, die noch auf diese ID zeigt
 * (`vonGruppe`/`nachGruppe`, z. B. nach einer Auflösung mit „verschieben“).
 * Sonst würde eine neu angelegte Gruppe mit demselben Namen wie eine
 * verschwundene fremde Wechsel „erben“ (Sichtbarkeits-Leck) oder eine
 * spätere Wiederherstellung aus dem Papierkorb blockieren.
 */
function gruppenIdVergeben(id: string): boolean {
	return (
		demo.gruppen.some((g) => g.id === id) ||
		Object.hasOwn(sondergruppen, id) ||
		demo.papierkorb.some((e) => e.gruppe?.id === id) ||
		demo.wechsel.some((w) => w.vonGruppe === id || w.nachGruppe === id)
	);
}

/** Erste freie ID aus dem Namen, sonst mit `-2`, `-3` usw. */
function eindeutigeGruppenId(name: string): string {
	const basis = gruppenSlug(name);
	if (!gruppenIdVergeben(basis)) return basis;
	let n = 2;
	while (gruppenIdVergeben(`${basis}-${n}`)) n++;
	return `${basis}-${n}`;
}

/**
 * Verantwortliche oder Admin legen eine neue Gruppe an (Spez. §2). Dieselbe
 * Prüfung wie beim Bearbeiten (`gruppeEingabeFehler`): ungültige Eingabe
 * ergibt `null`, nichts ändert sich. Die ID kommt aus dem Namen, Kollisionen
 * (auch mit Sondergruppen wie `minis`) bekommen `-2`, `-3` usw. angehängt.
 * Die neue Gruppe hat noch keine Leitung.
 */
export function gruppeAnlegen(eingabe: GruppeBearbeitenEingabe): string | null {
	if (!darfVerwalten()) return null;
	if (Object.keys(gruppeEingabeFehler(eingabe)).length) return null;
	const id = eindeutigeGruppenId(eingabe.name);
	const gruppe: Verwaltungsgruppe = {
		id,
		name: eingabe.name.trim(),
		symbol: eingabe.symbol?.trim() || undefined,
		alterVon: eingabe.alterVon!,
		alterBis: eingabe.alterBis!,
		leitung: []
	};
	demo.gruppen.push(gruppe);
	protokollieren('gruppe-angelegt', { gruppeId: id });
	return id;
}

/**
 * Eine Gruppe entfernen und einen Papierkorbeintrag dafür anlegen: Codes,
 * wartende Anmeldungen, Wechsel von oder zu dieser Gruppe und eine offene
 * Auflösungsanfrage verschwinden mit. Setzt voraus, dass kein Kind mehr
 * `gruppeId` in `gruppen` hat (vom Aufrufer sichergestellt) — sonst würden
 * diese Kinder beim nächsten Blick auf eine verschwundene Gruppe zeigen.
 */
function gruppeEntfernen(
	gruppeId: string,
	stichtag: string,
	aktion: 'gruppe-geloescht' | 'aufloesung-bestaetigt' | 'massen-loeschung',
	kinder: KindSchnappschuss[] = [],
	gesehenVon: string[] = [],
	herausgenommen: string[] = []
): void {
	const index = demo.gruppen.findIndex((g) => g.id === gruppeId);
	const gruppe: Verwaltungsgruppe = structuredClone($state.snapshot(demo.gruppen[index]));
	protokollieren(aktion, { gruppeId });
	demo.gruppen.splice(index, 1);
	demo.gruppenCodes = demo.gruppenCodes.filter((c) => c.gruppeId !== gruppeId);
	demo.wartend = demo.wartend.filter((w) => w.gruppeId !== gruppeId);
	demo.wechsel = demo.wechsel.filter((w) => w.vonGruppe !== gruppeId && w.nachGruppe !== gruppeId);
	demo.aufloesungen = demo.aufloesungen.filter((a) => a.gruppeId !== gruppeId);
	const { vonId, vonName } = vonAngemeldeter();
	demo.papierkorb.push({
		id: neueKennung('pk'),
		art: 'gruppe',
		geloeschtAm: stichtag,
		vonId,
		vonName,
		kinder,
		gruppe,
		gesehenVon,
		...(herausgenommen.length > 0 ? { herausgenommen } : {})
	});
}

/**
 * Verantwortliche oder Admin löschen eine leere Gruppe (mit Rückfrage in der
 * Oberfläche, global constraints). „Leer“ heißt: kein Kind hat diese Gruppe
 * in `gruppen`, auch kein gesperrtes. Unbekannte Gruppe oder eine mit
 * Kindern: `false`, nichts ändert sich.
 */
export function leereGruppeLoeschen(gruppeId: string, stichtag: string): boolean {
	if (!darfVerwalten()) return false;
	if (!demo.gruppen.some((g) => g.id === gruppeId)) return false;
	if (demo.kinder.some((k) => k.gruppen.includes(gruppeId))) return false;
	gruppeEntfernen(gruppeId, stichtag, 'gruppe-geloescht');
	return true;
}

/**
 * Die GL dieser Gruppe oder die Verwaltung beantragen, eine Gruppe mit
 * Kindern aufzulösen (Spez. §2.3). Die Gruppe muss Kinder haben, bei
 * `verschieben` muss `zielGruppe` existieren und darf nicht die Gruppe
 * selbst sein, und es darf noch keine offene Anfrage für diese Gruppe geben
 * (höchstens eine, global constraints).
 */
export function aufloesungBeantragen(
	gruppeId: string,
	wahl: AufloesungsWahl,
	datum: string
): boolean {
	if (!darfGruppeOderVerwaltung(gruppeId)) return false;
	if (glRechtFehlt('herausnehmen')) return false;
	if (!demo.gruppen.some((g) => g.id === gruppeId)) return false;
	if (!demo.kinder.some((k) => k.gruppen.includes(gruppeId))) return false;
	if (wahl.art === 'verschieben') {
		if (wahl.zielGruppe === gruppeId) return false;
		if (!demo.gruppen.some((g) => g.id === wahl.zielGruppe)) return false;
	}
	if (demo.aufloesungen.some((a) => a.gruppeId === gruppeId)) return false;
	const { vonId, vonName } = vonAngemeldeter();
	demo.aufloesungen.push({ id: neueKennung('a'), gruppeId, wahl, vonId, vonName, datum });
	protokollieren('aufloesung-beantragt', { gruppeId });
	// Keine gespeicherte Glocken-Meldung: Der Admin sieht die Auflösung schon als
	// abgeleitete Aufgabe im Leitungsraum und in der Glocke (Review P5).
	return true;
}

/** Wer eine Auflösungsanfrage zurückziehen darf: wer sie gestellt hat, oder die Verwaltung. */
function darfAufloesungZurueckziehen(anfrage: Aufloesungsanfrage): boolean {
	if (demo.rolle !== 'leitung') return false;
	const person = ich();
	return person.id === anfrage.vonId || istVerwaltung(person);
}

/** Wer beantragt hat, oder die Verwaltung, ziehen eine Auflösungsanfrage zurück. */
export function aufloesungZurueckziehen(id: string): boolean {
	const anfrage = demo.aufloesungen.find((a) => a.id === id);
	if (!anfrage) return false;
	if (!darfAufloesungZurueckziehen(anfrage)) return false;
	demo.aufloesungen = demo.aufloesungen.filter((a) => a.id !== id);
	protokollieren('aufloesung-zurueckgezogen', { gruppeId: anfrage.gruppeId });
	return true;
}

/**
 * „Rückgängig“ nach `aufloesungZurueckziehen`: legt genau diese Anfrage
 * (mit ursprünglicher Antragstellerin und Datum) wieder hin, wenn die Gruppe
 * noch Kinder hat und keine andere Anfrage offen ist. Protokolliert als neue
 * Anfrage der handelnden Person.
 */
export function aufloesungWiederherstellen(anfrage: Aufloesungsanfrage): boolean {
	if (!darfAufloesungZurueckziehen(anfrage)) return false;
	if (!demo.gruppen.some((g) => g.id === anfrage.gruppeId)) return false;
	if (!demo.kinder.some((k) => k.gruppen.includes(anfrage.gruppeId))) return false;
	if (demo.aufloesungen.some((a) => a.gruppeId === anfrage.gruppeId)) return false;
	demo.aufloesungen.push({ ...anfrage });
	protokollieren('aufloesung-beantragt', { gruppeId: anfrage.gruppeId });
	return true;
}

/**
 * Setzt die gewählte Auflösung einer Gruppe mit Kindern um (Spez. §2.3).
 * `verschieben`: Jedes Kind verlässt die Gruppe; ist es noch nicht in der
 * Zielgruppe, entsteht danach eine Wechselanfrage mit der Verwaltung als
 * Absender und dem alten Gruppennamen als Schnappschuss (die Gruppe
 * existiert ja danach nicht mehr) — ein schon offener Wechsel des Kindes
 * wird dabei ersetzt. `herausnehmen`/`nicht-mehr-dabei` nutzen die
 * bestehenden `ausGruppeNehmen`/`nichtMehrDabei` (ein Kind, das noch in einer
 * weiteren Gruppe wie `minis` steht, bleibt dort). Danach verschwindet die
 * Gruppe wie bei `leereGruppeLoeschen`, mit Protokoll `'aufloesung-bestaetigt'`.
 * Die Wechselanfragen entstehen erst NACH diesem Schritt, damit das
 * allgemeine Aufräumen der Wechsel „von oder zu dieser Gruppe“ sie nicht
 * gleich wieder entfernt.
 */
function gruppeAufloesen(gruppeId: string, wahl: AufloesungsWahl, stichtag: string): void {
	const gruppenName = demo.gruppen.find((g) => g.id === gruppeId)!.name;
	const kindIds = demo.kinder.filter((k) => k.gruppen.includes(gruppeId)).map((k) => k.id);

	if (wahl.art === 'verschieben') {
		for (const kindId of kindIds) {
			const kind = demo.kinder.find((k) => k.id === kindId)!;
			// Fix 5a-Review „Protokoll je Kind beim Verschieben“: protokollieren,
			// bevor die Gruppe aus `kind.gruppen` verschwindet, damit der
			// Schnappschuss noch den alten Gruppennamen enthält.
			protokollieren('aus-gruppe-genommen', { kindId, gruppeId });
			kind.gruppen = kind.gruppen.filter((g) => g !== gruppeId);
			// „verschieben“ geht nicht über ausGruppeNehmen, die allgemeine Regel
			// gilt trotzdem: ein aktives Kind ohne Gruppe (bis die Wechselanfrage
			// unten angenommen wird) ist „ohne Gruppe“ (Paket 5b Task 4).
			if (kind.gruppen.length === 0) kind.ohneGruppeSeit = stichtag;
		}
	} else if (wahl.art === 'herausnehmen') {
		for (const kindId of kindIds) ausGruppeNehmen(kindId, gruppeId, stichtag);
	} else {
		for (const kindId of kindIds) nichtMehrDabei(kindId, gruppeId, stichtag);
	}

	gruppeEntfernen(gruppeId, stichtag, 'aufloesung-bestaetigt');

	if (wahl.art === 'verschieben') {
		const { vonId, vonName } = vonAngemeldeter();
		for (const kindId of kindIds) {
			const kind = demo.kinder.find((k) => k.id === kindId);
			if (!kind || kind.gruppen.includes(wahl.zielGruppe)) continue;
			demo.wechsel = demo.wechsel.filter((w) => w.kindId !== kindId);
			demo.wechsel.push({
				id: neueKennung('x'),
				kindId,
				vonGruppe: gruppeId,
				vonGruppeName: gruppenName,
				nachGruppe: wahl.zielGruppe,
				vonId,
				vonName,
				datum: stichtag
			});
			protokollieren('wechsel-vorgeschlagen', { kindId, gruppeId: wahl.zielGruppe });
		}
	}
}

/**
 * Der Admin bestätigt eine Auflösungsanfrage in einem Schritt (Spez. §2.3).
 * Die Anfrage verschwindet dabei (sie gehört zur Gruppe und wird beim
 * Aufräumen in `gruppeEntfernen` mitentfernt).
 */
export function aufloesungBestaetigen(id: string, stichtag: string): boolean {
	if (!nurAdmin()) return false;
	const anfrage = demo.aufloesungen.find((a) => a.id === id);
	if (!anfrage) return false;
	if (!demo.gruppen.some((g) => g.id === anfrage.gruppeId)) return false;
	const wahl = anfrage.wahl;
	// Zwischen Antrag und Bestätigung kann die Zielgruppe verschwunden sein
	// (z. B. inzwischen selbst gelöscht): dann lieber `false` als Kinder mit
	// einer Wechselanfrage in eine nicht mehr existierende Gruppe.
	if (wahl.art === 'verschieben' && !demo.gruppen.some((g) => g.id === wahl.zielGruppe))
		return false;
	gruppeAufloesen(anfrage.gruppeId, wahl, stichtag);
	return true;
}

/**
 * Der Admin selbst führt die Auflösung nach Rückfrage direkt aus (Spez.
 * §2.3): wie Beantragen und Bestätigen in einem Schritt, ohne liegen
 * bleibende Anfrage. Dieselben Prüfungen wie `aufloesungBeantragen`, außer
 * der schon offenen Anfrage (die räumt `gruppeEntfernen` ohnehin mit auf).
 */
export function gruppeAufloesenDirekt(
	gruppeId: string,
	wahl: AufloesungsWahl,
	stichtag: string
): boolean {
	if (!nurAdmin()) return false;
	if (!demo.gruppen.some((g) => g.id === gruppeId)) return false;
	if (!demo.kinder.some((k) => k.gruppen.includes(gruppeId))) return false;
	if (wahl.art === 'verschieben') {
		if (wahl.zielGruppe === gruppeId) return false;
		if (!demo.gruppen.some((g) => g.id === wahl.zielGruppe)) return false;
	}
	gruppeAufloesen(gruppeId, wahl, stichtag);
	return true;
}

/**
 * Nur der Admin löscht eine Gruppe samt allen Kindern (Spez. §5, global
 * constraints „Massen-Löschung“): der abgetippte Gruppenname muss genau
 * stimmen und das eigene Passwort muss eingegeben sein (Entscheidung 0004), sonst
 * `false` ohne jede Änderung. Kinder nur in dieser Gruppe werden gelöscht
 * (wie `kindLoeschen`, Protokoll vor dem Entfernen), Kinder mit weiteren
 * Gruppen (z. B. `minis`) nur herausgenommen. Danach wie `leereGruppeLoeschen`,
 * aber ein einziger Papierkorbeintrag mit allen gelöschten Kindern und
 * `gesehenVon: [ich().id]` — alle anderen sehen den Hinweis erst, wenn sie
 * ihn zur Kenntnis genommen haben (`massenHinweisGesehen`).
 */
export function gruppeSamtKindernLoeschen(
	gruppeId: string,
	bestaetigung: { gruppenname: string; passwort: string },
	stichtag: string
): boolean {
	if (!nurAdmin()) return false;
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!gruppe) return false;
	if (bestaetigung.gruppenname.trim() !== gruppe.name) return false;
	if (!passwortStimmt(bestaetigung.passwort)) return false;

	const kindIds = demo.kinder.filter((k) => k.gruppen.includes(gruppeId)).map((k) => k.id);
	const schnappschuesse: KindSchnappschuss[] = [];
	const herausgenommen: string[] = [];
	for (const kindId of kindIds) {
		const kind = demo.kinder.find((k) => k.id === kindId)!;
		if (kind.gruppen.length === 1) {
			protokollieren('kind-geloescht', { kindId });
			schnappschuesse.push(kindEntfernen(kindId)!);
		} else {
			ausGruppeNehmen(kindId, gruppeId, stichtag);
			herausgenommen.push(kindId);
		}
	}

	gruppeEntfernen(
		gruppeId,
		stichtag,
		'massen-loeschung',
		schnappschuesse,
		[ich().id],
		herausgenommen
	);
	return true;
}

/** Verantwortliche oder Admin nehmen einen Massen-Löschungs-Hinweis zur Kenntnis. */
export function massenHinweisGesehen(eintragId: string): boolean {
	if (!darfVerwalten()) return false;
	const eintrag = demo.papierkorb.find((e) => e.id === eintragId);
	if (!eintrag) return false;
	if (!eintrag.gesehenVon.includes(ich().id)) eintrag.gesehenVon.push(ich().id);
	return true;
}

/**
 * Verantwortliche oder Admin legen eine neue Person mit Leitungsrolle an
 * (Spez. §1.1): Name getrimmt, 1–`PERSON_NAME_MAX` Zeichen, sonst `null`.
 * Startet immer als GL. In der Testversion gibt es keine Einladung per Mail
 * (das kommt erst mit dem echten Backend, #38).
 */
export function personAnlegen(name: string, stufe: 'gl' | 'minis' = 'gl'): string | null {
	if (!darfVerwalten()) return null;
	const n = name.trim();
	if (!n || n.length > PERSON_NAME_MAX) return null;
	const id = neueKennung('p');
	demo.personen.push({ id, name: n, stufe });
	protokollieren('person-angelegt', { zielPersonId: id });
	return id;
}

/**
 * Dieselbe Grenze wie in `rolleNehmen` und im Menü der Oberfläche: nicht
 * sich selbst, nie einen Admin (Paket 7), eine Verantwortliche nur durch den
 * Admin. Eine nicht (mehr) vorhandene Person darf man austragen.
 */
function darfLeitungAendern(personId: string): boolean {
	if (personId === ich().id) return false;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person) return true;
	if (person.stufe === 'admin') return false;
	if (person.stufe === 'verantwortlich' && !istAdmin(ich())) return false;
	return true;
}

/**
 * Verantwortliche oder Admin geben bzw. entziehen die Zusatzrolle
 * „Minis-Verantwortliche“ (P0b, Spez. 2026-11-06 §3). Dieselbe Grenze wie
 * `darfLeitungAendern`. Bei der Stufe `minis` gibt es nichts zu ändern (die
 * Person entfernt man über `rolleNehmen`). Ändert sich nichts: `false`.
 */
export function minisVergeben(personId: string): boolean {
	return minisSetzen(personId, true);
}

export function minisEntziehen(personId: string): boolean {
	return minisSetzen(personId, false);
}

function minisSetzen(personId: string, wert: boolean): boolean {
	if (!darfVerwalten()) return false;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person || person.stufe === 'minis') return false;
	if (!darfLeitungAendern(personId)) return false;
	if (!!person.minis === wert) return false;
	if (wert) person.minis = true;
	else delete person.minis;
	protokollieren(wert ? 'minis-vergeben' : 'minis-entzogen', { zielPersonId: personId });
	return true;
}

/**
 * Verantwortliche oder Admin ernennen eine Person zur GL einer Gruppe (Spez.
 * §1.1): Eine GL kann keine weiteren GL holen (das prüft schon
 * `darfVerwalten`, da das nur in der Leitungsansicht als Verwaltung geht).
 * Unbekannte Person/Gruppe, schon GL dieser Gruppe oder ein Ziel außerhalb
 * von `darfLeitungAendern` (selbst, Admin, Verantwortliche ohne Admin): `false`.
 */
export function glErnennen(personId: string, gruppeId: string): boolean {
	if (!darfVerwalten()) return false;
	const person = demo.personen.find((p) => p.id === personId);
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!person || !gruppe) return false;
	if (!darfLeitungAendern(personId)) return false;
	if (gruppe.leitung.includes(personId)) return false;
	// P0b: Aus „nur Minis“ wird GL, die Minis-Verantwortung bleibt.
	if (person.stufe === 'minis') {
		person.stufe = 'gl';
		person.minis = true;
	}
	gruppe.leitung.push(personId);
	protokollieren('gl-ernannt', { gruppeId, zielPersonId: personId });
	return true;
}

/**
 * Verantwortliche oder Admin entfernen eine GL aus einer Gruppe. Die letzte
 * GL einer Gruppe zu entfernen ist erlaubt, die Gruppe steht dann als „ohne
 * Leitung“ da (`gruppeOhneLeitung`). War die Person gar nicht GL dieser
 * Gruppe oder liegt sie außerhalb von `darfLeitungAendern`: `false`.
 */
export function glEntfernen(personId: string, gruppeId: string): boolean {
	if (!darfVerwalten()) return false;
	const gruppe = demo.gruppen.find((g) => g.id === gruppeId);
	if (!gruppe) return false;
	const index = gruppe.leitung.indexOf(personId);
	if (index < 0) return false;
	if (!darfLeitungAendern(personId)) return false;
	gruppe.leitung.splice(index, 1);
	protokollieren('gl-entfernt', { gruppeId, zielPersonId: personId });
	return true;
}

/**
 * Verantwortliche oder Admin nehmen jemandem die Leitungsrolle ganz weg
 * (Spez. §1.2): nicht sich selbst, nie einem Admin (Paket 7), und eine
 * Verantwortliche nur durch den Admin. Die Person verschwindet aus jeder
 * `leitung`, aus `demo.einteilungen` und aus `demo.personen`; ein offener
 * Admin-Übergabe-Antrag, an dem sie hängt, wird zurückgezogen. Protokolliert
 * wird zuerst, damit der Schnappschuss den Namen noch findet (global
 * constraints).
 */
export function rolleNehmen(personId: string, stichtag: string = heuteDemo()): boolean {
	if (!darfVerwalten()) return false;
	if (personId === ich().id) return false;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person) return false;
	if (person.stufe === 'admin') return false;
	if (person.stufe === 'verantwortlich' && !istAdmin(ich())) return false;
	// Paket 7: Ein offener Admin-Übergabe-Antrag, an dem sie hängt, endet mit.
	offeneUebergabenZurueckziehen(personId, stichtag);
	protokollieren('rolle-genommen', { zielPersonId: personId });
	for (const g of demo.gruppen) {
		const index = g.leitung.indexOf(personId);
		if (index >= 0) g.leitung.splice(index, 1);
	}
	demo.einteilungen = demo.einteilungen.filter((e) => e.personId !== personId);
	demo.personen = demo.personen.filter((p) => p.id !== personId);
	return true;
}

/**
 * Nur der Admin ändert die Stufe einer Person zwischen GL und Verantwortliche
 * (Spez. §1.2): nicht sich selbst, nie einen Admin (Paket 7). Ändert sich
 * nichts, gibt es `false` ohne Protokoll (anders als bei `gruppeBearbeiten`).
 * Wird sie Verantwortliche, verliert sie Einschränkung und Einteilungen
 * (Zustandskette Z4, Gesamt-Review F6): Beides lebt sonst nach dem
 * Zurückstufen still wieder auf. Protokolliert wird jeweils vor dem Entfernen.
 */
export function stufeSetzen(
	personId: string,
	stufe: 'gl' | 'verantwortlich',
	stichtag: string = heuteDemo()
): boolean {
	if (!nurAdmin()) return false;
	if (personId === ich().id) return false;
	const person = demo.personen.find((p) => p.id === personId);
	if (!person) return false;
	if (person.stufe === 'admin') return false;
	if (person.stufe === stufe) return false;
	protokollieren('stufe-geaendert', {
		zielPersonId: personId,
		aenderung: `${STUFE_TEXT[person.stufe]} → ${STUFE_TEXT[stufe]}`
	});
	if (stufe === 'verantwortlich') {
		for (const e of demo.einteilungen.filter((x) => x.personId === personId)) {
			protokollieren('einteilung-entfernt', { zielPersonId: personId });
			demo.einteilungen = demo.einteilungen.filter((x) => x.id !== e.id);
		}
		person.eingeschraenkt = undefined;
	}
	person.stufe = stufe;
	// Paket 7: Wer nicht mehr Verantwortliche ist, kann an keinem offenen
	// Admin-Übergabe-Antrag mehr hängen (als Ziel, Antragstellerin oder
	// Bestätigerin): Er wird zurückgezogen, damit niemand über einen alten
	// Antrag Admin wird (auch nicht nach einem erneuten Hochstufen).
	if (stufe === 'gl') offeneUebergabenZurueckziehen(personId, stichtag);
	return true;
}

/**
 * Offene Anfragen der Verwaltung für die aktuelle Person (Fix-Runde 1, I1):
 * dieselbe Zahl auf der Leitungsraum-Karte und auf `/organisation`.
 * Massen-Hinweise nur für Verantwortliche und Admin.
 */
export function verwaltungAnfragenAnzahl(stichtag: string): number {
	return verwaltungAnfragen({
		loeschanfragen: offeneLoeschanfragen().length,
		aufloesungen: offeneAufloesungen().length,
		massenHinweise: istVerwaltung(ich()) ? ungeseheneMassenHinweise(stichtag).length : 0,
		uebergabeOffen: !!offeneUebergabe()
	});
}

/** Papierkorb ohne abgelaufene Einträge, neueste zuerst. */
export function sichtbarerPapierkorb(stichtag: string): Papierkorbeintrag[] {
	return [...demo.papierkorb].reverse().filter((e) => !papierkorbAbgelaufen(e, stichtag));
}
