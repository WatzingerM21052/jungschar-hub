/**
 * Papier-Erklärungen ohne Eltern-Konto (Paket 5b Task 1, Spez. §4.4). Eigenes
 * Modul, damit `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder eines der `*Aktionen.svelte.ts`-Module, die
 * Aktionen hier dürfen beides importieren.
 *
 * Task 2 ergänzt die Prüfung auf das GL-Recht `'stammblatt'` bei
 * `papierHochladen`/`papierErsetzen`/`papierLoeschen`.
 */
import { ich } from './auswahl.svelte';
import {
	demo,
	glRechtFehlt,
	letztenWiderrufMerken,
	neueId,
	protokollieren
} from './zustand.svelte';
import { istAdmin, istVerwaltung, leitetGruppeVon } from '../verwaltung/rechte';
import {
	papierDarfVerwalten,
	papierDateiFehler,
	papierErlaubt,
	papierFotoSeite,
	papierVorWiderruf,
	papierZielfeld
} from '../verwaltung/papier';
import { widerrufWirksamAb } from '../verwaltung/einwilligung';
import { fotosBereinigt, fotoSeiteSetzen } from '../verwaltung/fotos';
import type { FotoPunkt, Kind, PapierArt, PapierNachweis } from '../verwaltung/modell';

/** JJJJ-MM-TT, wie `<input type="date">` liefert. */
const DATUM_MUSTER = /^\d{4}-\d{2}-\d{2}$/;

/** Nur der Admin, in der Leitungsansicht (global constraints: „Ohne Konto …“ nur der Admin). */
function nurAdmin(): boolean {
	return demo.rolle === 'leitung' && istAdmin(ich());
}

/** Verantwortliche oder Admin, nur in der Leitungsansicht. */
function darfVerwalten(): boolean {
	return demo.rolle === 'leitung' && istVerwaltung(ich());
}

/**
 * Verwaltung oder die GL einer Gruppe des Kindes (Entscheidung des
 * Projektinitiators 23.10.: hochladen dürfen die GL der Gruppe und die
 * Verwaltung). Task 2 ergänzt die Prüfung auf das Recht `'stammblatt'`.
 */
function darfPapierBearbeiten(kind: Kind): boolean {
	if (demo.rolle !== 'leitung') return false;
	if (glRechtFehlt('stammblatt')) return false;
	const person = ich();
	return istVerwaltung(person) || leitetGruppeVon(person, kind, demo.gruppen);
}

/**
 * Ansehen/Ersetzen/Löschen eines einzelnen Nachweises: `papierDarfVerwalten`,
 * mit Rollenprüfung. Ansehen bleibt immer erlaubt (global constraints):
 * Diese Hilfe wird nur von den Schreib-Aktionen (Ersetzen/Löschen) genutzt,
 * das Recht `'stammblatt'` blockiert also nie das bloße Ansehen. `hatGlRecht`
 * (über `glRechtFehlt`) lässt die Verwaltung ohnehin immer durch.
 */
function darfNachweisVerwalten(n: PapierNachweis, stichtag: string): boolean {
	if (demo.rolle !== 'leitung') return false;
	if (glRechtFehlt('stammblatt')) return false;
	return papierDarfVerwalten(n, ich(), stichtag);
}

const vonAngemeldeter = () => {
	const vonId = demo.ichId;
	const vonName = demo.personen.find((p) => p.id === vonId)?.name ?? vonId;
	return { vonId, vonName };
};

/**
 * Punkte einer Papier-Erklärung „Fotos“ (Design-Runde D2): dieselben sieben
 * Punkte wie im Dialog, bereinigt, mindestens F1. `undefined` heißt ungültig.
 */
function papierFotoPunkte(punkte: Iterable<FotoPunkt> | undefined): FotoPunkt[] | undefined {
	const bereinigt = fotosBereinigt(punkte ?? []);
	return bereinigt.has('F1') ? [...bereinigt] : undefined;
}

/**
 * Setzt die Zustimmung einer Art aus einem Papier-Datum (ersetzt einen
 * etwaigen Widerruf). Fotos (Design-Runde D2): die Foto-Seite laut
 * `papierFotoSeite` (Fix-Runde M6: bei einem volljährigen Mitglied mit
 * eigenem Konto die eigene, sonst die Eltern-Seite) mit den angekreuzten
 * Punkten, alle mit dem Datum der Erklärung, Herkunft `papier`.
 */
function zustimmungAusPapierSetzen(
	kind: Kind,
	art: PapierArt,
	datum: string,
	stichtag: string,
	fotoPunkte: FotoPunkt[] = []
): void {
	if (art === 'datenschutz') {
		kind.einwilligung.datenschutz = datum;
		return;
	}
	if (art === 'gesundheit') {
		kind.einwilligung.gesundheit = { am: datum };
		return;
	}
	const seite = papierFotoSeite(kind, stichtag);
	const { stand } = fotoSeiteSetzen(undefined, fotoPunkte, datum, 'papier');
	kind.einwilligung.fotoSeiten = { ...kind.einwilligung.fotoSeiten, [seite]: stand };
}

/**
 * Nur der Admin schaltet „Ohne Konto der Erziehungsberechtigten“ ein oder aus
 * (Spez. §1, Entscheidung des Projektinitiators 23.10.). Einschalten nur ohne
 * Eltern. Ändert sich nichts (schon (nicht) gesetzt, oder das Kind hat
 * Eltern), gibt es `false` ohne Protokoll. Papier-Nachweise bleiben in
 * beiden Fällen unverändert.
 */
export function ohneElternKontoSetzen(kindId: string, an: boolean, stichtag: string): boolean {
	if (!nurAdmin()) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return false;

	if (an) {
		if (kind.eltern.length > 0) return false;
		if (kind.ohneElternKonto !== undefined) return false;
		const { vonName } = vonAngemeldeter();
		kind.ohneElternKonto = { am: stichtag, vonName };
		protokollieren('ohne-elternkonto-gesetzt', { kindId });
		return true;
	}

	if (kind.ohneElternKonto === undefined) return false;
	protokollieren('ohne-elternkonto-entfernt', { kindId });
	kind.ohneElternKonto = undefined;
	return true;
}

/**
 * Die GL einer Gruppe des Kindes oder die Verwaltung laden eine unterschriebene
 * Papier-Erklärung hoch (Spez. §4.4, Entscheidung 23.10.): Die Zustimmung
 * gilt sofort. Voraussetzungen: `papierErlaubt(kind)`, eine gültige Datei
 * (`papierDateiFehler`), ein Datum in der Form JJJJ-MM-TT, das nicht nach dem
 * Stichtag liegt, und die Schutzregel nach einem Widerruf (Paket 5d,
 * `papierVorWiderruf`: eine Erklärung am oder vor einem bestehenden Widerruf
 * zählt nicht). Ein bestehender Nachweis derselben Art bleibt als Beleg
 * stehen, die Zustimmung zeigt auf den neuen (auch wenn die alte Zustimmung
 * zuvor widerrufen war: die neue Erklärung überschreibt das). Bei „Fotos“
 * (Design-Runde D2) kommen die angekreuzten Punkte mit, bereinigt und
 * mindestens F1; sie stehen im Nachweis, nie im Protokoll. Unbekanntes
 * Kind, falsche Rolle oder eine ungültige Eingabe: `null`.
 */
export function papierHochladen(
	kindId: string,
	art: PapierArt,
	datum: string,
	datei: { name: string; typ: string; groesse: number },
	stichtag: string,
	fotoPunkte?: Iterable<FotoPunkt>
): string | null {
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return null;
	if (!darfPapierBearbeiten(kind)) return null;
	if (!papierErlaubt(kind)) return null;
	if (papierDateiFehler(datei)) return null;
	if (!DATUM_MUSTER.test(datum) || datum > stichtag) return null;
	if (papierVorWiderruf(kind, art, datum, stichtag) !== undefined) return null;
	const punkte = art === 'fotos' ? papierFotoPunkte(fotoPunkte) : undefined;
	if (art === 'fotos' && !punkte) return null;

	const { vonId, vonName } = vonAngemeldeter();
	const id = neueId('pap');
	const nachweis: PapierNachweis = {
		id,
		art,
		datum,
		hochgeladenAm: stichtag,
		vonId,
		vonName,
		dateiName: datei.name,
		dateiTyp: datei.typ,
		groesse: datei.groesse
	};
	if (punkte) nachweis.fotoPunkte = punkte;
	if (!kind.papier) kind.papier = [];
	kind.papier.push(nachweis);

	zustimmungAusPapierSetzen(kind, art, datum, stichtag, punkte);
	if (!kind.einwilligung.papier) kind.einwilligung.papier = {};
	kind.einwilligung.papier[art] = id;

	protokollieren('papier-hochgeladen', { kindId });
	return id;
}

/**
 * `papierDarfVerwalten` ersetzt Datum und Datei-Angaben eines bestehenden
 * Nachweises (gleiche Prüfungen wie beim Hochladen). `hochgeladenAm` bleibt
 * unverändert (die Korrekturfrist läuft nicht neu). Zeigt die Zustimmung
 * gerade auf diesen Nachweis, wird ihr Datum mitgeändert. Bei „Fotos“
 * (Design-Runde D2) ersetzen `fotoPunkte`, wenn angegeben, auch die
 * angekreuzten Punkte (mindestens F1); sonst bleiben die bisherigen.
 */
export function papierErsetzen(
	kindId: string,
	nachweisId: string,
	datum: string,
	datei: { name: string; typ: string; groesse: number },
	stichtag: string,
	fotoPunkte?: Iterable<FotoPunkt>
): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	const nachweis = kind?.papier?.find((n) => n.id === nachweisId);
	if (!kind || !nachweis) return false;
	if (!darfNachweisVerwalten(nachweis, stichtag)) return false;
	if (!papierErlaubt(kind)) return false;
	if (papierDateiFehler(datei)) return false;
	if (!DATUM_MUSTER.test(datum) || datum > stichtag) return false;
	if (papierVorWiderruf(kind, nachweis.art, datum, stichtag) !== undefined) return false;
	// Ältere Nachweise ohne Punkte hießen „Fotos ja“ = F1 + F2 (Übernahme, Spez. D2 §2).
	const punkte =
		nachweis.art === 'fotos'
			? papierFotoPunkte(fotoPunkte ?? nachweis.fotoPunkte ?? ['F1', 'F2'])
			: undefined;
	if (nachweis.art === 'fotos' && !punkte) return false;

	nachweis.datum = datum;
	nachweis.dateiName = datei.name;
	nachweis.dateiTyp = datei.typ;
	nachweis.groesse = datei.groesse;
	if (punkte) nachweis.fotoPunkte = punkte;

	if (kind.einwilligung.papier?.[nachweis.art] === nachweisId) {
		zustimmungAusPapierSetzen(kind, nachweis.art, datum, stichtag, punkte);
	}

	protokollieren('papier-ersetzt', { kindId });
	return true;
}

/**
 * `papierDarfVerwalten` löscht einen Papier-Nachweis. Protokolliert wird vor
 * dem Entfernen (global constraints). Zeigt `einwilligung.papier[art]` auf
 * diesen Nachweis, verschwindet die Zustimmung (`datenschutz`/`gesundheit`,
 * bei Fotos die Seite laut `papierFotoSeite`, Fix-Runde M6) mit; ein älterer
 * Nachweis derselben Art kommt dabei bewusst nicht automatisch zurück.
 */
export function papierLoeschen(kindId: string, nachweisId: string, stichtag: string): boolean {
	const kind = demo.kinder.find((k) => k.id === kindId);
	const nachweis = kind?.papier?.find((n) => n.id === nachweisId);
	if (!kind || !nachweis) return false;
	if (!darfNachweisVerwalten(nachweis, stichtag)) return false;

	protokollieren('papier-geloescht', { kindId });

	kind.papier = kind.papier!.filter((n) => n.id !== nachweisId);
	if (kind.einwilligung.papier?.[nachweis.art] === nachweisId) {
		kind.einwilligung.papier[nachweis.art] = undefined;
		if (nachweis.art === 'datenschutz') kind.einwilligung.datenschutz = undefined;
		else if (nachweis.art === 'gesundheit') kind.einwilligung.gesundheit = undefined;
		else {
			const seiten = { ...kind.einwilligung.fotoSeiten };
			delete seiten[papierFotoSeite(kind, stichtag)];
			kind.einwilligung.fotoSeiten = seiten;
		}
	}
	return true;
}

/**
 * Nur die Verwaltung widerruft eine Papier-Zustimmung (Brief der
 * Erziehungsberechtigten, Spez. §4.4): nur wenn `einwilligung.papier[art]`
 * gesetzt ist. Gesundheitsdaten wie bei `widerrufen` (wirksam erst ab
 * `widerrufWirksamAb`), Fotos sofort und für alle Punkte der Seite laut
 * `papierFotoSeite` (bei einem volljährigen Mitglied mit eigenem Konto die
 * eigene Seite, Fix-Runde M6, Design-Runde D2). Paket 5d: markiert dabei auch den Nachweis mit
 * `widerrufen = { am: stichtag, von: 'papier' }` (der Widerruf kommt von der
 * Verwaltung, nicht vom Mitglied selbst); das Dokument bleibt in
 * `kind.papier`. Merkt sich zudem das Widerrufsdatum dauerhaft
 * (`letztenWiderrufMerken`, Fix-Runde I1).
 */
export function papierWiderrufen(
	kindId: string,
	art: 'gesundheit' | 'fotos',
	stichtag: string
): boolean {
	if (!darfVerwalten()) return false;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind) return false;
	const nachweisId = kind.einwilligung.papier?.[art];
	if (!nachweisId) return false;

	if (art === 'gesundheit') {
		const bestehend = kind.einwilligung.gesundheit;
		// Schon widerrufen ändert nichts mehr (wie bei `widerrufen`): sonst würde
		// ein zweiter Widerruf einen längst wirksamen `wirksamAb` zurückdrehen.
		// Diese Prüfung steht hier für sich, unabhängig davon, dass ein
		// erfolgreicher Widerruf unten `papier[art]` ebenfalls entfernt.
		if (!bestehend || bestehend.widerrufenAm) return false;
		const { datum } = widerrufWirksamAb(kindId, demo.termine, stichtag);
		kind.einwilligung.gesundheit = { am: bestehend.am, widerrufenAm: stichtag, wirksamAb: datum };
		letztenWiderrufMerken(kind, 'gesundheit', stichtag);
	} else {
		const seite = papierFotoSeite(kind, stichtag);
		const bestehend = kind.einwilligung.fotoSeiten?.[seite];
		// Schon alles widerrufen (oder nie etwas gewählt): ändert nichts mehr.
		const { stand, widerrufen } = fotoSeiteSetzen(bestehend, [], stichtag, 'papier');
		if (!bestehend || !widerrufen) return false;
		kind.einwilligung.fotoSeiten = { ...kind.einwilligung.fotoSeiten, [seite]: stand };
		letztenWiderrufMerken(kind, papierZielfeld(kind, 'fotos', stichtag), stichtag);
	}
	const nachweis = kind.papier?.find((n) => n.id === nachweisId);
	if (nachweis) nachweis.widerrufen = { am: stichtag, von: 'papier' };
	kind.einwilligung.papier![art] = undefined;

	protokollieren('papier-widerrufen', { kindId });
	return true;
}
