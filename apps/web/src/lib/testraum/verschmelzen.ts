/*
 * Zwei Leute ändern gleichzeitig denselben Datensatz (Entscheidung 0022).
 * Verglichen wird mit der gemeinsamen Fassung davor: Was nur eine Seite
 * geändert hat, gilt. Haben beide dieselbe Stelle verschieden geändert,
 * gewinnt die Fassung am Server, und `verloren` sagt es.
 */
type Objekt = Record<string, unknown>;
/** `nummern`: eigene neue Belege, deren Nummer schon vergeben war, als [bisher, jetzt]. */
export type Ergebnis = { wert: unknown; verloren: boolean; nummern?: [number, number][] };

const istObjekt = (x: unknown): x is Objekt => !!x && typeof x === 'object' && !Array.isArray(x);
const gleich = (a: unknown, b: unknown): boolean => {
	if (a === b) return true;
	if (Array.isArray(a) && Array.isArray(b))
		return a.length === b.length && a.every((x, i) => gleich(x, b[i]));
	if (!istObjekt(a) || !istObjekt(b)) return false;
	const namen = Object.keys(a);
	return (
		namen.length === Object.keys(b).length &&
		namen.every((n) => Object.hasOwn(b, n) && gleich(a[n], b[n]))
	);
};

type Schluessel = { von: (x: unknown) => string; belege: boolean };
/** Woran man einen Eintrag einer Liste erkennt. `null`: Die Liste gilt nur als Ganzes. */
function schluesselVon(listen: readonly unknown[][]): Schluessel | null {
	const alle = listen.flat();
	const je = (von: Schluessel['von'], belege = false) =>
		listen.every((l) => new Set(l.map(von)).size === l.length) ? { von, belege } : null;
	if (alle.every((x) => typeof x === 'string')) return je((x) => x as string);
	for (const feld of ['id', 'nr', 'datum'])
		if (alle.every((x) => istObjekt(x) && ['string', 'number'].includes(typeof x[feld])))
			return je((x) => String((x as Objekt)[feld]), feld === 'nr');
	return null;
}

type Beleg = { nr: number; text?: string; stornoVon?: number; storniertDurch?: number };

/**
 * Beide haben gebucht und dieselbe Belegnummer vergeben: Die eigenen neuen
 * Belege bekommen die nächsten freien Nummern, Verweise eines Stornos gehen mit.
 * Haben beide denselben Beleg storniert, bleibt nur das Storno am Server.
 */
function neuNummerieren(basis: Beleg[], mein: Beleg[], server: Beleg[]) {
	const alt = new Set(basis.map((x) => x.nr));
	const da = new Map(server.map((x) => [x.nr, x]));
	const neue = mein.filter((x) => !alt.has(x.nr) && !gleich(x, da.get(x.nr)));
	const doppelt = new Set(
		neue
			.filter(({ nr, stornoVon }) => {
				const durch = stornoVon === undefined ? undefined : da.get(stornoVon)?.storniertDurch;
				return durch !== undefined && alt.has(stornoVon!) && !(durch === nr && !da.has(nr));
			})
			.map((x) => x.nr)
	);
	const bleibt = neue.filter((x) => !doppelt.has(x.nr));
	const nummern: [number, number][] = [];
	if (bleibt.some((x) => da.has(x.nr))) {
		let frei = Math.max(...da.keys()) + 1;
		for (const x of bleibt) nummern.push([x.nr, frei++]);
	}
	const zu = new Map(nummern);
	const eigen = new Set(bleibt.map((x) => x.nr));
	const liste = mein
		.filter((x) => !doppelt.has(x.nr))
		.map((x) => {
			const y = { ...x };
			if (eigen.has(x.nr)) y.nr = zu.get(x.nr) ?? x.nr;
			const { stornoVon: von, storniertDurch: durch } = x;
			if (von !== undefined && eigen.has(x.nr) && zu.has(von)) {
				y.stornoVon = zu.get(von)!;
				y.text = x.text?.replace(`Beleg ${von}:`, `Beleg ${y.stornoVon}:`);
			}
			if (durch !== undefined && doppelt.has(durch))
				y.storniertDurch = da.get(x.nr)?.storniertDurch;
			else if (durch !== undefined && zu.has(durch)) y.storniertDurch = zu.get(durch)!;
			return y;
		});
	return { liste, nummern: nummern.filter(([a, b]) => a !== b), doppelt: doppelt.size > 0 };
}

function listen(basis: unknown[], meine: unknown[], server: unknown[]): Ergebnis | null {
	const art = schluesselVon([basis, meine, server]);
	if (!art) return null;
	const belege = art.belege
		? neuNummerieren(basis as Beleg[], meine as Beleg[], server as Beleg[])
		: null;
	const mein = belege?.liste ?? meine;
	const id = art.von;
	const [b, m, s] = [basis, mein, server].map((l) => new Map(l.map((x) => [id(x), x])));
	const folge = (l: Map<string, unknown>) => [...l.keys()].filter((k) => b.has(k));
	// Die eigene Reihenfolge zählt nur, wenn die andere Seite nicht umgeordnet hat.
	const umgeordnet = (l: Map<string, unknown>) =>
		!gleich(
			folge(l),
			[...b.keys()].filter((k) => l.has(k))
		);
	const [vorne, hinten] = umgeordnet(m) && !umgeordnet(s) ? [m, s] : [s, m];
	const reihe = [...vorne.keys(), ...[...hinten.keys()].filter((k) => !vorne.has(k))];
	let verloren = umgeordnet(m) && umgeordnet(s) && !gleich(folge(m), folge(s));
	const wert = reihe.flatMap((k) => {
		const e = verschmelzen(b.get(k), m.get(k), s.get(k));
		verloren ||= e.verloren;
		return e.wert === undefined ? [] : [e.wert];
	});
	// Belege verweisen aufeinander (Storno): Bleibt ein Widerspruch, gilt nur die Liste am Server.
	if (!belege) return { wert, verloren };
	if (verloren) return { wert: server, verloren };
	return { wert, verloren: belege.doppelt, nummern: belege.nummern };
}

/** `undefined` heißt: gibt es (nicht) mehr. */
export function verschmelzen(basis: unknown, mein: unknown, server: unknown): Ergebnis {
	if (gleich(mein, server) || gleich(mein, basis)) return { wert: server, verloren: false };
	if (gleich(server, basis)) return { wert: mein, verloren: false };
	if (Array.isArray(basis) && Array.isArray(mein) && Array.isArray(server)) {
		const e = listen(basis, mein, server);
		if (e) return e;
	}
	if (istObjekt(basis) && istObjekt(mein) && istObjekt(server)) {
		let verloren = false;
		const nummern: [number, number][] = [];
		const wert: Objekt = {};
		for (const n of new Set([...Object.keys(server), ...Object.keys(mein)])) {
			const e = verschmelzen(basis[n], mein[n], server[n]);
			verloren ||= e.verloren;
			nummern.push(...(e.nummern ?? []));
			if (e.wert !== undefined) wert[n] = e.wert;
		}
		return nummern.length ? { wert, verloren, nummern } : { wert, verloren };
	}
	return { wert: server, verloren: true };
}

/** „Rückgängig“: nimmt nur die eigene Änderung zurück, nicht was andere danach eingetragen haben. */
export const zuruecknehmen = <T>(vorher: T, nachher: T, jetzt: T): T =>
	verschmelzen(nachher, vorher, jetzt).wert as T;
