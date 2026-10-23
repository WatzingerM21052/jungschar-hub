/**
 * Heikle Verwaltungsaktionen (Paket 5a, Spez. §1.1, §2.3, §5): GL ernennen
 * und entfernen, Rollen ändern, Gruppen löschen und auflösen, Kinder löschen
 * und wiederherstellen, Massen-Löschung. Eigenes Modul, damit
 * `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder dieses Modul (siehe dort), die Aktionen hier
 * dürfen beides importieren.
 *
 * Task 2: Löschen und Papierkorb. Weitere Aktionen (GL ernennen, Gruppe
 * auflösen, Massen-Löschung) folgen in den Tasks 3–5.
 */
import { ich } from './auswahl.svelte';
import { demo, neueId, protokollieren } from './zustand.svelte';
import { begruendungFehler, papierkorbAbgelaufen } from '../verwaltung/loeschen';
import { istAdmin, istVerwaltung } from '../verwaltung/rechte';
import type {
	Kind,
	KindSchnappschuss,
	Papierkorbeintrag,
	Verwaltungsgruppe
} from '../verwaltung/modell';

/** Verantwortliche oder Admin, nur in der Leitungsansicht (nie als Eltern/Jugend-Rolle). */
function darfVerwalten(): boolean {
	return demo.rolle === 'leitung' && istVerwaltung(ich());
}

/** Wiederherstellen darf nur der Admin, egal wer gelöscht hat (global constraints). */
function darfWiederherstellen(): boolean {
	return demo.rolle === 'leitung' && istAdmin(ich());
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
 * `demo.wechsel`, `demo.loeschanfragen` und jedem `demo.einteilungen[].kinder`.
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

	return schnappschuss;
}

/** Einen Papierkorbeintrag für genau ein gelöschtes Kind anlegen. */
function papierkorbEintragen(stichtag: string, schnappschuss: KindSchnappschuss): void {
	const { vonId, vonName } = vonAngemeldeter();
	demo.papierkorb.push({
		id: neueId('pk'),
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
 */
export function loeschanfrageBestaetigen(id: string, stichtag: string): boolean {
	if (!darfVerwalten()) return false;
	const anfrage = demo.loeschanfragen.find((a) => a.id === id);
	if (!anfrage) return false;
	if (!demo.kinder.some((k) => k.id === anfrage.kindId)) return false;
	protokollieren('loeschung-bestaetigt', { kindId: anfrage.kindId });
	const schnappschuss = kindEntfernen(anfrage.kindId)!;
	papierkorbEintragen(stichtag, schnappschuss);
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

	if (anfrage.grund === 'eltern') {
		const text = begruendung ?? '';
		if (begruendungFehler(text)) return false;
		const { vonName } = vonAngemeldeter();
		kind.loeschAblehnung = { am: stichtag, vonName, begruendung: text.trim() };
	} else {
		kind.status = 'aktiv';
	}

	demo.loeschanfragen.splice(index, 1);
	protokollieren('loeschung-abgelehnt', { kindId: anfrage.kindId });
	return true;
}

/** Ein wiederhergestelltes Kind einfügen, mit allen Abhängigkeiten, die noch passen. */
function kindWiederherstellen(schnappschuss: KindSchnappschuss): void {
	const gruppenIds = demo.gruppen.map((g) => g.id);
	const kind: Kind = {
		...schnappschuss.kind,
		gruppen: schnappschuss.kind.gruppen.filter((g) => gruppenIds.includes(g)),
		status: 'aktiv'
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
	if (!darfWiederherstellen()) return false;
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

	for (const schnappschuss of eintrag.kinder) kindWiederherstellen(schnappschuss);

	demo.papierkorb.splice(index, 1);
	protokollieren('wiederhergestellt', {
		gruppeId: eintrag.gruppe?.id,
		kindId: eintrag.kinder.length === 1 ? eintrag.kinder[0].kind.id : undefined
	});
	return true;
}

/** Papierkorb ohne abgelaufene Einträge, neueste zuerst. */
export function sichtbarerPapierkorb(stichtag: string): Papierkorbeintrag[] {
	return [...demo.papierkorb].reverse().filter((e) => !papierkorbAbgelaufen(e, stichtag));
}
