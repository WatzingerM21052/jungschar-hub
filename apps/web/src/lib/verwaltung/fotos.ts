/**
 * Reine Regeln zur Foto-Zustimmung (Design-Runde D2, Spez. 2026-11-01): die
 * sieben Punkte F1–F7, ihre Voraussetzungen, „was gilt“ je Alter, die
 * Zusammenfassung für die Oberfläche, die Galerie-Regel `darfInAlbum` und die
 * Übernahme der alten Einwilligung „Fotos ja“. Der Stichtag kommt immer von
 * außen, damit alles ohne Uhrzeit testbar ist.
 */
import type { FotoPunkt, FotoSeite, FotoSeitenStand, Kind } from './modell';
import { alterAm } from './stammblatt';

export type { FotoPunkt, FotoSeite, FotoSeitenStand } from './modell';

/** Galerie-Stufen eines Albums, von eng nach weit (Spez. D2 §2, Entscheidung 31.10.). */
export type AlbumStufe = 'teilnehmende' | 'jungschar' | 'oeffentlich';

/** Die sieben Punkte in der Reihenfolge des Dialogs, Texte verbindlich (Spez. D2 §1). */
export const FOTO_PUNKTE: readonly { punkt: FotoPunkt; text: string }[] = [
	{ punkt: 'F1', text: 'Darf bei Aktionen und Gruppenstunden fotografiert werden' },
	{ punkt: 'F2', text: 'Fotos in der Galerie für Familien, die dabei waren' },
	{ punkt: 'F7', text: '… auch für alle Familien der Jungschar' },
	{ punkt: 'F3', text: 'Fotos im Pfarrblatt (ohne Namen)' },
	{ punkt: 'F4', text: 'Fotos auf der Website der Pfarre (ohne Namen)' },
	{ punkt: 'F5', text: 'Fotos auf Social Media der Pfarre bzw. Jungschar (ohne Namen)' },
	{ punkt: 'F6', text: 'Vorname darf bei Veröffentlichungen genannt werden' }
];

/** Hinweis zu F2 im Dialog (Spez. D2 §1). */
export const FOTO_HINWEIS_GALERIE =
	'Wer die Galerie sieht, verpflichtet sich, Fotos nicht weiterzugeben.';

const VEROEFFENTLICHUNG: readonly FotoPunkt[] = ['F3', 'F4', 'F5'];

/**
 * Ist die Voraussetzung von `punkt` in `menge` erfüllt (Spez. D2 §1, Spalte
 * „gilt nur mit“)? F1 hat keine, F2–F5 brauchen F1, F7 braucht F1 und F2,
 * F6 braucht F1 und mindestens einen von F3, F4, F5. Die Oberfläche sperrt
 * damit die Unterpunkte.
 */
export function fotoVoraussetzung(punkt: FotoPunkt, menge: ReadonlySet<FotoPunkt>): boolean {
	if (punkt === 'F1') return true;
	if (!menge.has('F1')) return false;
	if (punkt === 'F7') return menge.has('F2');
	if (punkt === 'F6') return VEROEFFENTLICHUNG.some((p) => menge.has(p));
	return true;
}

/**
 * Punkte um fehlende Voraussetzungen bereinigt (Konsistenzregel, Spez. D2
 * §2): Ein Punkt ohne seine Voraussetzung gilt nicht und wird nicht
 * gespeichert. In der Reihenfolge von `FOTO_PUNKTE` steht jede Voraussetzung
 * vor dem Punkt, der sie braucht; ein Durchgang reicht darum.
 */
export function fotosBereinigt(punkte: Iterable<FotoPunkt>): Set<FotoPunkt> {
	const roh = new Set(punkte);
	const ergebnis = new Set<FotoPunkt>();
	for (const { punkt } of FOTO_PUNKTE)
		if (roh.has(punkt) && fotoVoraussetzung(punkt, ergebnis)) ergebnis.add(punkt);
	return ergebnis;
}

/** Die gültigen Punkte einer Seite: nicht widerrufen und mit Voraussetzung. */
export function fotoSeitePunkte(stand: FotoSeitenStand | undefined): Set<FotoPunkt> {
	if (!stand) return new Set();
	const aktiv = (Object.keys(stand.punkte) as FotoPunkt[]).filter(
		(p) => !stand.punkte[p]?.widerrufenAm
	);
	return fotosBereinigt(aktiv);
}

/**
 * Wessen Seite zählt (Spez. D2 §2, dieselbe Altersregel wie bisher
 * `fotosErlaubt`): unter 14 oder ohne eigenes Konto die Eltern-Seite, ab 18
 * mit eigenem Konto nur die eigene, dazwischen (auch mit eigenem Konto ohne
 * Geburtsdatum) beide.
 */
export function fotoRegel(kind: Kind, stichtag: string): 'eltern' | 'beide' | 'selbst' {
	const alter = kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined;
	if (!kind.selbst || (alter !== undefined && alter < 14)) return 'eltern';
	if (alter !== undefined && alter >= 18) return 'selbst';
	return 'beide';
}

/**
 * Die wirksamen Punkte dieses Kindes am Stichtag (Spez. D2 §2): je nach
 * `fotoRegel` die Eltern-Seite, die eigene Seite, oder je Punkt nur, was
 * beide Seiten gewählt haben. Der Schnitt wird erneut bereinigt: Haben die
 * Eltern F3 + F6 und die Jugendlichen F4 + F6, gilt F6 nicht.
 */
export function fotosWirksam(kind: Kind, stichtag: string): Set<FotoPunkt> {
	const seiten = kind.einwilligung.fotoSeiten;
	const regel = fotoRegel(kind, stichtag);
	if (regel === 'eltern') return fotoSeitePunkte(seiten?.eltern);
	if (regel === 'selbst') return fotoSeitePunkte(seiten?.selbst);
	const selbst = fotoSeitePunkte(seiten?.selbst);
	return fotosBereinigt([...fotoSeitePunkte(seiten?.eltern)].filter((p) => selbst.has(p)));
}

const ORTE: readonly { punkte: FotoPunkt[]; text: string }[] = [
	{ punkte: ['F2', 'F7'], text: 'Galerie' },
	{ punkte: ['F3'], text: 'Pfarrblatt' },
	{ punkte: ['F4'], text: 'Website' },
	{ punkte: ['F5'], text: 'Social Media' }
];

/**
 * Zusammenfassung des Wirksamen für die Oberfläche (Spez. D2 §3): „Keine
 * Fotos“, „Nur fotografieren, nicht zeigen“ (nur F1), sonst die Orte, z. B.
 * „Galerie, Pfarrblatt · ohne Vorname“. Der Vorname steht nur dabei, wenn
 * es eine Veröffentlichung (F3–F5) gibt, denn nur dort gilt F6.
 */
export function fotosZusammenfassung(wirksam: ReadonlySet<FotoPunkt>): string {
	if (!wirksam.has('F1')) return 'Keine Fotos';
	const orte = ORTE.filter((o) => o.punkte.some((p) => wirksam.has(p))).map((o) => o.text);
	if (orte.length === 0) return 'Nur fotografieren, nicht zeigen';
	const veroeffentlicht = VEROEFFENTLICHUNG.some((p) => wirksam.has(p));
	if (!veroeffentlicht) return orte.join(', ');
	return `${orte.join(', ')} · ${wirksam.has('F6') ? 'mit' : 'ohne'} Vorname`;
}

/**
 * Dieselbe Zusammenfassung für die Leitung, lesend (Spez. D2 §3): „Fotos:
 * Galerie, Pfarrblatt“ bzw. „Fotos: keine“.
 */
export function fotosMarke(wirksam: ReadonlySet<FotoPunkt>): string {
	return wirksam.has('F1') ? `Fotos: ${fotosZusammenfassung(wirksam)}` : 'Fotos: keine';
}

/** Welcher Punkt eine Galerie-Stufe freigibt (Spez. D2 Entscheidung 2). */
const STUFE_PUNKT: Record<AlbumStufe, FotoPunkt> = {
	teilnehmende: 'F2',
	jungschar: 'F7',
	oeffentlich: 'F4'
};

/**
 * Darf das Kind in einem Album dieser Stufe zu sehen sein (Spez. D2 §2)?
 * „Nur wer dabei war“ braucht F2, „Alle Familien der Jungschar“ F7,
 * „Öffentlich“ F4, jeweils wirksam (`fotosWirksam`).
 */
export function darfInAlbum(kind: Kind, stufe: AlbumStufe, stichtag: string): boolean {
	return fotosWirksam(kind, stichtag).has(STUFE_PUNKT[stufe]);
}

/**
 * Neuer Stand einer Seite nach einer Wahl (Spez. D2 §2, rein): Die Wahl wird
 * bereinigt. Ein neu gewählter Punkt bekommt den Stichtag, ein abgewählter
 * Punkt ein `widerrufenAm` (Abwählen ist ein Widerruf, mit Datum). Fällt F1
 * weg, fällt alles Abhängige mit, denn die Bereinigung entfernt es. Ein
 * Punkt, der schon widerrufen war und nicht gewählt ist, bleibt mit seinem
 * alten Datum stehen. `geaendert` ist `false`, wenn die gültigen Punkte
 * gleich bleiben (dann bleibt auch das Datum der Seite); eine erste Wahl
 * zählt immer als Änderung, auch ohne Punkte („Keine Fotos“).
 */
export function fotoSeiteSetzen(
	vorher: FotoSeitenStand | undefined,
	punkte: Iterable<FotoPunkt>,
	stichtag: string,
	herkunft: 'app' | 'papier'
): { stand: FotoSeitenStand; geaendert: boolean; widerrufen: boolean } {
	const neu = fotosBereinigt(punkte);
	const alt = fotoSeitePunkte(vorher);
	let widerrufen = false;
	const ergebnis: FotoSeitenStand['punkte'] = {};
	for (const { punkt } of FOTO_PUNKTE) {
		const eintrag = vorher?.punkte[punkt];
		if (neu.has(punkt)) {
			ergebnis[punkt] = alt.has(punkt) && eintrag ? { am: eintrag.am } : { am: stichtag };
		} else if (alt.has(punkt) && eintrag) {
			ergebnis[punkt] = { am: eintrag.am, widerrufenAm: stichtag };
			widerrufen = true;
		} else if (eintrag) {
			// Schon widerrufen: bleibt mit seinem Datum stehen.
			ergebnis[punkt] = { ...eintrag };
		}
	}
	const gleich = vorher !== undefined && alt.size === neu.size && [...neu].every((p) => alt.has(p));
	if (gleich) return { stand: structuredClone(vorher), geaendert: false, widerrufen: false };
	return { stand: { am: stichtag, herkunft, punkte: ergebnis }, geaendert: true, widerrufen };
}

/**
 * Übernahme der bisherigen Einwilligung „Fotos“ bzw. „Fotos (selbst)“ (Spez.
 * D2 §2): Sie wird zu F1 + F2 mit demselben Datum, ein Widerruf bleibt ein
 * Widerruf. Hatten die Eltern zusätzlich die frühere Erlaubnis „Fotos in der
 * Gruppe: nein“ (`erlaubnisNein`), galt bisher gar nichts (`fotosErlaubt`
 * war `false`): Dann bleibt die Seite ohne Punkte, damit der Startstand
 * inhaltlich gleich bleibt.
 */
export function fotoSeiteUebernehmen(
	alt: { am: string; widerrufenAm?: string } | undefined,
	optionen: { erlaubnisNein?: boolean; herkunft?: 'app' | 'papier' } = {}
): FotoSeitenStand | undefined {
	if (!alt) return undefined;
	const herkunft = optionen.herkunft ?? 'app';
	if (optionen.erlaubnisNein) return { am: alt.am, herkunft, punkte: {} };
	const punkt = alt.widerrufenAm ? { am: alt.am, widerrufenAm: alt.widerrufenAm } : { am: alt.am };
	return { am: alt.am, herkunft, punkte: { F1: { ...punkt }, F2: { ...punkt } } };
}

/**
 * Schlüssel in `einwilligung.letzterWiderruf` für eine Seite: wie bisher
 * `fotos` für die Eltern und `fotosSelbst` für die eigene Zustimmung.
 */
export function fotoWiderrufSchluessel(seite: FotoSeite): 'fotos' | 'fotosSelbst' {
	return seite === 'eltern' ? 'fotos' : 'fotosSelbst';
}
