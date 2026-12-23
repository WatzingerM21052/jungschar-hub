import { REGELN, type Regel } from './sammlungen';

/**
 * Zustand ⇄ Datensätze (Entscheidung 0005). Reine Funktionen: Eine Sammlung
 * wird in Einträge mit Schlüssel, Reihenfolge und JSON-Text zerlegt und
 * daraus wieder zusammengesetzt.
 */
export type Eintrag = { id: string; j: string };

/** Schlüssel des einzigen Datensatzes bei `form: 'wert'`. */
export const WERT_ID = '_';

/**
 * Fotos und Dateien bleiben auf dem Gerät: Der Testraum speichert nur Texte.
 */
const NUR_LOKAL: Record<string, string> = { kinder: 'erkennungsFoto', minisExtras: 'anhang' };
/** Das Foto eines Kindes bleibt auch dort weg, wo ein ganzes Kind kopiert ist (z. B. Papierkorb). */
const NIE = 'erkennungsFoto';

const text = (sammlung: string, x: unknown): string => {
	const feld = NUR_LOKAL[sammlung];
	return JSON.stringify(x, (k, v: unknown) => (k === NIE || k === feld ? undefined : v)) ?? 'null';
};

/** Übernimmt Foto bzw. Datei der bisherigen Fassung in die neue. */
function lokalesBehalten(sammlung: string, neu: unknown, alt: unknown): unknown {
	const feld = NUR_LOKAL[sammlung];
	const von = alt as Record<string, unknown> | undefined;
	if (feld && von?.[feld] !== undefined) (neu as Record<string, unknown>)[feld] = von[feld];
	return neu;
}

/** Schlüssel je Listeneintrag; ein doppelter bekommt „#2“, „#3“ … angehängt. */
function listenIds(regel: Extract<Regel, { form: 'liste' }>, liste: readonly unknown[]): string[] {
	const gesehen = new Map<string, number>();
	return liste.map((x) => {
		const id = regel.id(x as never);
		const n = (gesehen.get(id) ?? 0) + 1;
		gesehen.set(id, n);
		return n === 1 ? id : `${id}#${n}`;
	});
}

export function zerlegen(sammlung: string, wert: unknown): Eintrag[] {
	const regel = REGELN[sammlung];
	if (regel.form === 'wert') return [{ id: WERT_ID, j: text(sammlung, wert) }];
	if (regel.form === 'objekt')
		return Object.entries(wert as object)
			.filter(([, v]) => v !== undefined)
			.map(([id, v]) => ({ id, j: text(sammlung, v) }));
	const liste = wert as unknown[];
	const ids = listenIds(regel, liste);
	return liste.map((x, i) => ({ id: ids[i], j: text(sammlung, x) }));
}

/**
 * Setzt eine Sammlung aus geordneten Einträgen zusammen. Was sich gegenüber
 * `bisher` nicht geändert hat, bleibt dasselbe Objekt: Offene Dialoge und
 * „Rückgängig“ zeigen darauf.
 */
export function zusammensetzen(
	sammlung: string,
	eintraege: readonly Eintrag[],
	bisher: unknown
): unknown {
	const regel = REGELN[sammlung];
	const alt = new Map<string, { wert: unknown; j: string }>();
	const werte =
		regel.form === 'liste'
			? (bisher as unknown[])
			: regel.form === 'objekt'
				? Object.values(bisher as object).filter((v) => v !== undefined)
				: [bisher];
	zerlegen(sammlung, bisher).forEach((e, i) => alt.set(e.id, { wert: werte[i], j: e.j }));
	const neu = (e: Eintrag) => {
		const a = alt.get(e.id);
		return a?.j === e.j ? a.wert : lokalesBehalten(sammlung, JSON.parse(e.j), a?.wert);
	};
	if (regel.form === 'wert') return eintraege.length ? neu(eintraege[0]) : null;
	if (regel.form === 'objekt') return Object.fromEntries(eintraege.map((e) => [e.id, neu(e)]));
	return eintraege.map(neu);
}

/**
 * Positionen für die neue Reihenfolge. Möglichst viele Einträge behalten ihre
 * alte Position (längste aufsteigende Folge), damit ein neuer erster Eintrag
 * nicht die ganze Liste neu speichert.
 */
export function positionen(alt: readonly (number | undefined)[]): number[] {
	// Längste streng aufsteigende Folge der vorhandenen Positionen.
	const enden: number[] = [];
	const vor: number[] = Array(alt.length).fill(-1);
	alt.forEach((p, i) => {
		if (p === undefined) return;
		let von = 0;
		let bis = enden.length;
		while (von < bis) {
			const m = (von + bis) >> 1;
			if (alt[enden[m]]! < p) von = m + 1;
			else bis = m;
		}
		if (von > 0) vor[i] = enden[von - 1];
		enden[von] = i;
	});
	const fest = new Set<number>();
	for (let i = enden.at(-1) ?? -1; i >= 0; i = vor[i]) fest.add(i);

	const neu: number[] = Array(alt.length);
	let i = 0;
	let letzte: number | null = null;
	while (i < alt.length) {
		if (fest.has(i)) {
			letzte = neu[i] = alt[i]!;
			i++;
			continue;
		}
		let ende = i;
		while (ende < alt.length && !fest.has(ende)) ende++;
		const luecke = ende - i;
		const naechste = ende < alt.length ? alt[ende]! : null;
		for (let k = 0; k < luecke; k++)
			neu[i + k] =
				letzte === null
					? naechste === null
						? k + 1
						: naechste - luecke + k
					: naechste === null
						? letzte + k + 1
						: letzte + ((naechste - letzte) * (k + 1)) / (luecke + 1);
		letzte = neu[ende - 1];
		i = ende;
	}
	// Nach sehr vielen Einfügungen an derselben Stelle reicht die Genauigkeit nicht mehr: neu zählen.
	for (let k = 1; k < neu.length; k++) if (!(neu[k] > neu[k - 1])) return neu.map((_, n) => n + 1);
	return neu;
}
