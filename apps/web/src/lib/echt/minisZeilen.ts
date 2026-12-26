import { wochenEnde, type Ausgabe, type Dienstwoche, type Vertretung } from '../minis/dienstwochen';
import type { MiniMerkmale, MinisEntwurf, MinisHandFamilien, MiniZeitraum } from '../demo/minis';

/*
 * Minis-Dienstplan ⇄ Zeilen am Server (Entscheidung 0020). Reine Funktionen:
 * Was ein Kind betrifft, steht in einer eigenen Zeile je Kind, damit beim
 * Löschen eines Kindes nichts übrig bleibt. Laden und gleich wieder zerlegen
 * ergibt keinen Unterschied.
 */
export type MinisZustand = {
	dienstwochen: Dienstwoche[];
	ausgaben: Ausgabe[];
	vertretungen: Vertretung[];
	zeitraeume: MiniZeitraum[];
	minisMerkmale: Record<string, MiniMerkmale>;
	minisFamilien: MinisHandFamilien;
	minisEntwurf: MinisEntwurf | null;
	minisEntwurfText: { titel?: string; gruss?: string };
	minisGeaendert: string[];
};
export type Satz = { sammlung: string; id: string; tag: string; json: string };
export type KindZeile = Satz & { kind: string; pos: number };
export type Zeilen = { saetze: Satz[]; zeilen: KindZeile[]; vertretungen: Vertretung[] };
export type Aenderung = {
	saetze: Satz[];
	saetzeWeg: Pick<Satz, 'sammlung' | 'id'>[];
	zeilen: KindZeile[];
	zeilenWeg: Pick<KindZeile, 'sammlung' | 'id' | 'kind'>[];
	vertretungen: Vertretung[];
	vertretungenWeg: Pick<Vertretung, 'id'>[];
};

const hat = (x: object) => Object.values(x).some((v) => v !== undefined);

export function zeilenAus(z: MinisZustand): Zeilen {
	const saetze: Satz[] = [];
	const zeilen: KindZeile[] = [];
	const satz = (sammlung: string, id: string, wert: unknown, tag = '') =>
		saetze.push({ sammlung, id, tag, json: JSON.stringify(wert) });
	const zeile = (sammlung: string, id: string, kind: string, wert: unknown, tag = '', pos = 0) =>
		zeilen.push({ sammlung, id, kind, pos, tag, json: JSON.stringify(wert) });

	for (const { id, beginn, alle, team, minis } of z.dienstwochen) {
		const ende = wochenEnde(beginn);
		satz('wochen', id, { beginn, alle, team }, ende);
		minis.forEach((kind, pos) => zeile('einteilung', id, kind, {}, ende, pos));
	}
	for (const { id, beginn, ende, titel, gruss } of z.ausgaben)
		satz('ausgaben', id, { beginn, ende, titel, gruss }, ende);
	if (z.minisEntwurf) satz('entwurf', '', z.minisEntwurf);
	if (hat(z.minisEntwurfText)) satz('entwurfText', '', z.minisEntwurfText);
	if (z.minisGeaendert.length) satz('geaendert', '', z.minisGeaendert);

	for (const [kind, m] of Object.entries(z.minisMerkmale))
		if (hat(m)) zeile('merkmale', '', kind, m);
	for (const [kind, familie] of Object.entries(z.minisFamilien))
		zeile('familien', '', kind, { familie });
	for (const { id, miniId, von, bis, ausAbfrage } of z.zeitraeume)
		zeile('zeitraeume', id, miniId, { von, bis, ausAbfrage }, bis);
	return { saetze, zeilen, vertretungen: z.vertretungen };
}

const nachBeginn = (a: { beginn: string }, b: { beginn: string }) =>
	a.beginn.localeCompare(b.beginn);

export function zustandAus({ saetze, zeilen, vertretungen }: Zeilen): MinisZustand {
	const alle = <T>(sammlung: string) =>
		saetze
			.filter((s) => s.sammlung === sammlung)
			.map((s) => ({ ...(JSON.parse(s.json) as T), id: s.id }));
	const eins = <T>(sammlung: string): T | undefined => {
		const s = saetze.find((x) => x.sammlung === sammlung);
		return s && (JSON.parse(s.json) as T);
	};
	const jeKind = <T>(sammlung: string) =>
		zeilen
			.filter((z) => z.sammlung === sammlung)
			.sort((a, b) => a.pos - b.pos)
			.map((z) => ({ id: z.id, kind: z.kind, wert: JSON.parse(z.json) as T }));
	const einteilung = jeKind('einteilung');
	return {
		dienstwochen: alle<Pick<Dienstwoche, 'beginn' | 'alle' | 'team'>>('wochen')
			.map((w) => ({
				...w,
				minis: einteilung.filter((e) => e.id === w.id).map((e) => e.kind),
				veroeffentlicht: true
			}))
			.sort(nachBeginn),
		ausgaben: alle<Omit<Ausgabe, 'id'>>('ausgaben').sort(nachBeginn),
		vertretungen,
		zeitraeume: jeKind<Pick<MiniZeitraum, 'von' | 'bis' | 'ausAbfrage'>>('zeitraeume').map((z) => ({
			...{ id: z.id, miniId: z.kind },
			...z.wert
		})),
		minisMerkmale: Object.fromEntries(
			jeKind<MiniMerkmale>('merkmale').map((m) => [m.kind, m.wert])
		),
		minisFamilien: Object.fromEntries(
			jeKind<{ familie: string }>('familien').map((f) => [f.kind, f.wert.familie])
		),
		minisEntwurf: eins<MinisEntwurf>('entwurf') ?? null,
		minisEntwurfText: eins<MinisZustand['minisEntwurfText']>('entwurfText') ?? {},
		minisGeaendert: eins<string[]>('geaendert') ?? []
	};
}

/** Was fehlt am Server, was ist zu viel? */
function vergleichen<T extends object>(alt: readonly T[], neu: readonly T[], id: (x: T) => string) {
	const vorher = new Map(alt.map((x) => [id(x), JSON.stringify(x)]));
	const setzen = neu.filter((x) => vorher.get(id(x)) !== JSON.stringify(x));
	const da = new Set(neu.map(id));
	return { setzen, weg: alt.filter((x) => !da.has(id(x))) };
}

/** `null`: Es gibt nichts zu speichern. */
export function unterschied(alt: Zeilen, neu: Zeilen): Aenderung | null {
	const s = vergleichen(alt.saetze, neu.saetze, (x) => `${x.sammlung}\n${x.id}`);
	const z = vergleichen(alt.zeilen, neu.zeilen, (x) => `${x.sammlung}\n${x.id}\n${x.kind}`);
	const v = vergleichen(alt.vertretungen, neu.vertretungen, (x) => x.id);
	const a: Aenderung = {
		saetze: s.setzen,
		saetzeWeg: s.weg.map(({ sammlung, id }) => ({ sammlung, id })),
		zeilen: z.setzen,
		zeilenWeg: z.weg.map(({ sammlung, id, kind }) => ({ sammlung, id, kind })),
		vertretungen: v.setzen,
		vertretungenWeg: v.weg.map(({ id }) => ({ id }))
	};
	return Object.values(a).some((x) => x.length) ? a : null;
}
