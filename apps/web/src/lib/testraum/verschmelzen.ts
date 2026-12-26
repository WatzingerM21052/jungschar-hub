/*
 * Zwei Leute ändern gleichzeitig denselben Datensatz (Entscheidung 0021).
 * Verglichen wird mit der gemeinsamen Fassung davor: Was nur eine Seite
 * geändert hat, gilt. Haben beide dieselbe Stelle verschieden geändert,
 * gewinnt die Fassung am Server, und `verloren` sagt es.
 */
type Objekt = Record<string, unknown>;
export type Ergebnis = { wert: unknown; verloren: boolean };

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

function listen(basis: unknown[], mein: unknown[], server: unknown[]): Ergebnis | null {
	const art = schluesselVon([basis, mein, server]);
	if (!art) return null;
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
	// Belege verweisen aufeinander (Storno): Bei gleicher Nummer gilt nur die Liste am Server.
	return art.belege && verloren ? { wert: server, verloren } : { wert, verloren };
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
		const wert: Objekt = {};
		for (const n of new Set([...Object.keys(server), ...Object.keys(mein)])) {
			const e = verschmelzen(basis[n], mein[n], server[n]);
			verloren ||= e.verloren;
			if (e.wert !== undefined) wert[n] = e.wert;
		}
		return { wert, verloren };
	}
	return { wert: server, verloren: true };
}

/** „Rückgängig“: nimmt nur die eigene Änderung zurück, nicht was andere danach eingetragen haben. */
export const zuruecknehmen = <T>(vorher: T, nachher: T, jetzt: T): T =>
	verschmelzen(nachher, vorher, jetzt).wert as T;
