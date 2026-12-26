import { Hono } from 'hono';
import {
	zustandAus,
	type ExtraKind,
	type KindArt,
	type MinisZustand
} from '../../web/src/lib/echt/minisZeilen';
import {
	abschiedFehler,
	abschiedsZeitraeume,
	istAusgeschieden,
	type Abschied
} from '../../web/src/lib/minis/abschied';
import {
	darfUebernehmen,
	ersatzMeldungen,
	gottesdiensteDerWoche,
	kannMelden,
	tagPlus,
	type Vertretung
} from '../../web/src/lib/minis/dienstwochen';
import { darfExtraMelden, meldungOffen } from '../../web/src/lib/minis/extras';
import {
	abfrageOffen,
	antwortPruefen,
	wirdGefragt,
	type FerienAntwort
} from '../../web/src/lib/minis/ferien';
import { darfAbhaken, eingeteiltBei } from '../../web/src/lib/minis/gerechtigkeit';
import { gewandOffen } from '../../web/src/lib/minis/gewand';
import { FAMILIE, IST_MINI } from './kindrechte';
import { jetztInWien, lageLaden, type KindZeile, type Lage } from './minisLage';
import {
	saetzeSetzen,
	speichern,
	veraltet,
	vertretungenLoeschen,
	vertretungenSetzen,
	zeilenLoeschen,
	zeilenSetzen,
	type Zug
} from './minisSpeichern';
import { daten, kennung, kennungen, ungueltig, weg, type C, type MitIch } from './mitKonto';

/*
 * Was Familien im Minis-Plan für ihr eigenes Kind tun (Entscheidung 0020).
 * Der Server prüft jeden Befehl mit denselben Regeln wie die App
 * (`lib/minis/`), nur Recht und Zeit kommen von hier.
 */
export const minisBefehle = new Hono<MitIch>();

/** Mehr brauchen die Regeln nicht. */
const NOETIG: readonly KindArt[] = [
	...(['einteilung', 'zeitraeume', 'merkmale', 'extraMeldungen'] as const),
	...(['gewandMeldungen', 'abschiede'] as const)
];
type Blick = Lage & {
	z: MinisZustand;
	jetzt: string;
	heute: string;
	/** Alles, was gegen einen Dienst spricht: „kann nicht“ und Abschiede. */
	verhindert: { miniId: string; von: string; bis: string }[];
};
type Plan = { kind: string; zuege: Zug[]; auchEhemalig?: true } | null;

const EIGENER_MINI = `EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?6 AND ${IST_MINI} AND ${FAMILIE})`;
const eigen = (b: Blick, kind: string | undefined) =>
	b.kinder.some((k) => k.id === kind && k.eigen);

/**
 * Lädt, prüft und speichert. Kam jemand dazwischen, prüft der Server mit dem
 * neuen Stand noch einmal. `null`: nicht erlaubt.
 */
async function befehl(c: C, planen: (b: Blick) => Plan) {
	for (let versuch = 0; versuch < 3; versuch++) {
		const l = await lageLaden(c.env.DB, c.get('ich'), NOETIG);
		const [z, jetzt] = [zustandAus(l), jetztInWien()];
		const verhindert = [...z.zeitraeume, ...abschiedsZeitraeume(z.minisMerkmale)];
		const b: Blick = { ...l, z, jetzt, heute: jetzt.slice(0, 10), verhindert };
		const plan = planen(b);
		if (!plan || !eigen(b, plan.kind)) return weg(c);
		if (!plan.auchEhemalig && istAusgeschieden(z.minisMerkmale[plan.kind], b.heute)) return weg(c);
		const recht = { darf: EIGENER_MINI, wert: plan.kind };
		const stand = await speichern(c, l.stand, recht, plan.zuege);
		if (stand !== null) return c.json({ stand });
	}
	return veraltet(c);
}

/* ---------- Bausteine ---------- */

const zeile = (
	sammlung: KindArt,
	id: string,
	kind: string,
	wert: object,
	{ tag = '', pos = 0 } = {}
): KindZeile => ({ sammlung, id, kind, pos, tag, json: JSON.stringify(wert) });
const neueId = () => crypto.randomUUID();

/** Der Gottesdienst in seiner Woche, solange er nicht begonnen hat. */
function dienst(b: Blick, wocheId: string, terminId: string) {
	const woche = b.z.dienstwochen.find((w) => w.id === wocheId);
	const g = woche && gottesdiensteDerWoche(b.termine, woche.beginn).find((x) => x.id === terminId);
	return woche && g && kannMelden(g, b.jetzt) ? { woche, gottesdienst: g } : null;
}
/** Ein Extra-Dienst oder eine Probe, die stattfindet und noch nicht begonnen hat. */
const kommend = (b: Blick, terminId: string) =>
	b.minisTermine.find((t) => t.id === terminId && !t.abgesagt && kannMelden(t, b.jetzt));

function neueVertretungen(b: Blick, neu: Vertretung[]): Zug[] {
	const start = new Map(b.termine.map((g) => [g.id, g.start.slice(0, 10)]));
	return vertretungenSetzen(neu.map((v) => ({ ...v, tag: start.get(v.gottesdienstId)! })));
}

/** Ein Kind bei einem Extra-Dienst. Wer schon in der Reihe steht, behält den Platz. */
function extraZeile(b: Blick, terminId: string, kind: string, wert: ExtraKind): KindZeile {
	const reihe = b.zeilen.filter((x) => x.sammlung === 'extraMeldungen' && x.id === terminId);
	const pos =
		reihe.find((x) => x.kind === kind)?.pos ?? Math.max(-1, ...reihe.map((x) => x.pos)) + 1;
	const tag = b.minisTermine.find((t) => t.id === terminId)?.start.slice(0, 10) ?? b.heute;
	return zeile('extraMeldungen', terminId, kind, wert, { tag, pos });
}

/**
 * Neue Zeiträume „kann nicht“. Trifft einer einen Dienst, braucht dieser
 * automatisch Ersatz; bestätigte Extra-Dienste werden wieder frei.
 */
function zeitraeumeZuege(
	b: Blick,
	kind: string,
	zeiten: readonly { von: string; bis: string }[],
	ausAbfrage?: string
): Zug[] {
	const ersatz: Vertretung[] = [];
	for (const { von, bis } of zeiten)
		ersatz.push(
			...ersatzMeldungen({
				...{ zeitraum: { miniId: kind, von, bis }, wochen: b.z.dienstwochen, jetzt: b.jetzt },
				...{ gottesdienste: b.termine, vertretungen: [...b.vertretungen, ...ersatz] }
			})
		);
	const frei = b.z.minisExtras.filter((x) => {
		const tag = kommend(b, x.terminId)?.start.slice(0, 10);
		return (
			tag &&
			zeiten.some((z) => z.von <= tag && tag <= z.bis) &&
			x.meldungen.some((m) => m.miniId === kind && m.bestaetigt)
		);
	});
	return [
		...zeilenSetzen([
			...zeiten.map(({ von, bis }) =>
				zeile('zeitraeume', neueId(), kind, { von, bis, ausAbfrage }, { tag: bis })
			),
			...frei.map((x) => extraZeile(b, x.terminId, kind, { abgesprungen: true }))
		]),
		...neueVertretungen(b, ersatz)
	];
}

/* ---------- Gottesdienste ---------- */

/** „Ich kann nicht“ für einen Gottesdienst der eigenen Dienstwoche. */
minisBefehle.post('/kann-nicht', async (c) => {
	const d = await daten(c);
	const [woche, termin, kind] = [kennung(d.woche), kennung(d.termin), kennung(d.kind)];
	if (!woche || !termin || !kind) return ungueltig(c);
	return befehl(c, (b) => {
		const x = dienst(b, woche, termin);
		if (!x || x.woche.alle || !x.woche.minis.includes(kind)) return null;
		const schonDa = b.vertretungen.some(
			(v) => v.dienstwocheId === woche && v.gottesdienstId === termin && v.von === kind
		);
		if (schonDa) return null;
		const neu = { dienstwocheId: woche, gottesdienstId: termin, von: kind, bestaetigt: false };
		return { kind, zuege: neueVertretungen(b, [{ id: neueId(), ...neu }]) };
	});
});

/** Die eigene Meldung zurückziehen, solange sie nicht bestätigt ist. */
minisBefehle.post('/zurueckziehen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (b) => {
		const v = b.vertretungen.find((x) => x.id === id);
		return v && !v.bestaetigt ? { kind: v.von, zuege: vertretungenLoeschen([{ id }]) } : null;
	});
});

const uebernimmt = (id: string, kind: string | null): Zug => ({
	sql: `UPDATE minis_vertretungen SET uebernimmt = ?8, bestaetigt = 0
		WHERE raum = ?1 AND id = ?7 AND $WENN`,
	werte: [id, kind]
});

/** „Ich kann übernehmen“: Die Verantwortlichen müssen noch bestätigen. */
minisBefehle.post('/uebernehmen', async (c) => {
	const d = await daten(c);
	const [id, kind] = [kennung(d.id), kennung(d.kind)];
	if (!id || !kind) return ungueltig(c);
	return befehl(c, (b) => {
		const v = b.vertretungen.find((x) => x.id === id);
		const x = v && dienst(b, v.dienstwocheId, v.gottesdienstId);
		if (!v || !x || eigen(b, v.von)) return null;
		const geht = darfUebernehmen({
			...{ vertretung: v, miniId: kind, ...x },
			...{ vertretungen: b.vertretungen, zeitraeume: b.verhindert }
		});
		return geht ? { kind, zuege: [uebernimmt(id, kind)] } : null;
	});
});

/** Die eigene Übernahme zurückziehen, solange sie nicht bestätigt ist. */
minisBefehle.post('/uebernahme-zurueck', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (b) => {
		const v = b.vertretungen.find((x) => x.id === id);
		if (!v?.uebernimmt || v.bestaetigt) return null;
		return { kind: v.uebernimmt, zuege: [uebernimmt(id, null)] };
	});
});

/* ---------- Wann jemand nicht kann ---------- */

const istTag = (x: unknown): x is string =>
	typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));

minisBefehle.post('/zeitraum', async (c) => {
	const { kind: k, von, bis } = await daten(c);
	const kind = kennung(k);
	if (!kind || !istTag(von) || !istTag(bis) || von > bis) return ungueltig(c);
	if (bis > tagPlus(jetztInWien().slice(0, 10), 730)) return ungueltig(c);
	return befehl(c, (b) => ({ kind, zuege: zeitraeumeZuege(b, kind, [{ von, bis }]) }));
});

/** Schon entstandene Meldungen bleiben stehen, die Leitung sieht sie. */
minisBefehle.post('/zeitraum-weg', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	return befehl(c, (b) => {
		const kind = b.z.zeitraeume.find((x) => x.id === id)?.miniId;
		return kind ? { kind, zuege: zeilenLoeschen([{ sammlung: 'zeitraeume', id, kind }]) } : null;
	});
});

/** Antwort auf die Ferien-Abfrage. Ohne Wochen heißt sie „nirgends weg“. */
minisBefehle.post('/ferien', async (c) => {
	const d = await daten(c);
	const [id, kind] = [kennung(d.abfrage), kennung(d.kind)];
	const { wochen, sonntage } = d;
	const tage = (x: unknown): x is string[] => Array.isArray(x) && x.length <= 60 && x.every(istTag);
	if (!id || !kind || !tage(wochen) || !tage(sonntage)) return ungueltig(c);
	return befehl(c, (b) => {
		const a = b.z.minisFerienAbfragen.find((x) => x.id === id);
		if (!a || !abfrageOffen(a, b.heute)) return null;
		const kalender = {
			ferien: b.z.minisFerien,
			gottesdienstTage: b.termine.map((g) => g.start.slice(0, 10))
		};
		if (!wirdGefragt(kalender, a.wochen, b.z.minisMerkmale[kind]?.ausgeschieden?.am)) return null;
		const e = antwortPruefen(kalender, a, { wochen, sonntage }, b.heute);
		if (!e) return null;
		const alte = b.z.zeitraeume.filter((z) => z.miniId === kind && z.ausAbfrage === id);
		const antwort: Omit<FerienAntwort, 'miniId'> = {
			...{ familie: b.kinder.find((k) => k.id === kind)?.familie ?? kind, wochen: e.wochen },
			...(e.sonntage.length ? { sonntage: e.sonntage } : {}),
			am: b.jetzt
		};
		return {
			kind,
			zuege: [
				...zeilenLoeschen(alte.map((z) => ({ sammlung: 'zeitraeume', id: z.id, kind }))),
				...zeitraeumeZuege(b, kind, e.zeiten, id),
				...zeilenSetzen([zeile('ferienAntworten', id, kind, antwort, { tag: a.frist })])
			]
		};
	});
});

/* ---------- Extra-Dienste und Proben ---------- */

/** Ein Weg für einen Termin und ein Kind. */
const zumTermin = (
	pfad: string,
	planen: (b: Blick, termin: string, kind: string, d: Record<string, unknown>) => Zug[] | null
) =>
	minisBefehle.post(pfad, async (c) => {
		const d = await daten(c);
		const [termin, kind] = [kennung(d.termin), kennung(d.kind)];
		if (!termin || !kind) return ungueltig(c);
		return befehl(c, (b) => {
			const zuege = planen(b, termin, kind, d);
			return zuege && { kind, zuege };
		});
	});
const extra = (b: Blick, terminId: string) =>
	b.z.minisExtras.find((x) => x.terminId === terminId && kommend(b, terminId)?.extra);
const meldung = (b: Blick, terminId: string, kind: string) =>
	extra(b, terminId)?.meldungen.find((m) => m.miniId === kind);

zumTermin('/extra-melden', (b, terminId, kind) => {
	const [x, termin] = [extra(b, terminId), kommend(b, terminId)];
	if (!x || !termin) return null;
	const geht = darfExtraMelden({
		...{ extra: x, termin, miniId: kind, zeitraeume: b.verhindert, jetzt: b.jetzt }
	});
	return geht
		? zeilenSetzen([extraZeile(b, terminId, kind, { meldung: { bestaetigt: false } })])
		: null;
});
zumTermin('/extra-zurueck', (b, id, kind) => {
	// Auch von einem abgesagten Dienst darf man sich zurückziehen.
	const t = b.minisTermine.find((x) => x.id === id && kannMelden(x, b.jetzt));
	const x = t && b.z.minisExtras.find((y) => y.terminId === id);
	const offen = x?.meldungen.some((m) => m.miniId === kind && meldungOffen(m));
	return offen ? zeilenLoeschen([{ sammlung: 'extraMeldungen', id, kind }]) : null;
});
/** Die Leitung hat das Kind eingeteilt und wartet auf eine Antwort. */
for (const [pfad, wert] of [
	['/extra-passt', { meldung: { bestaetigt: true } }],
	['/extra-geht-nicht', { abgesprungen: true }]
] as const)
	zumTermin(pfad, (b, id, kind) => {
		const m = meldung(b, id, kind);
		return m?.bestaetigt && m.eingeteilt ? zeilenSetzen([extraZeile(b, id, kind, wert)]) : null;
	});

zumTermin('/probe', (b, id, kind, { kommt }) => {
	const t = kommend(b, id);
	if (!t?.probe || typeof kommt !== 'boolean') return null;
	const tag = t.start.slice(0, 10);
	return zeilenSetzen([zeile('probenAntworten', id, kind, { kommt }, { tag })]);
});

/** „Wer war da?“ durch einen Obermini, der selbst eingeteilt ist. `kind` ist er. */
zumTermin('/abhaken', (b, id, kind, { da }) => {
	const kinder = Array.isArray(da) && !da.length ? [] : kennungen(da);
	const g = b.termine.find((x) => x.id === id);
	const woche = b.z.dienstwochen.find((w) => g && gottesdiensteDerWoche([g], w.beginn).length);
	if (!kinder || !g || !woche || !b.z.minisMerkmale[kind]?.obermini) return null;
	const erlaubt = darfAbhaken({
		...{ wer: { art: 'obermini', oberminis: [kind] }, woche, gottesdienst: g, jetzt: b.jetzt },
		...{ vertretungen: b.vertretungen, anwesenheiten: b.z.minisAnwesenheit }
	});
	const eingeteilt = eingeteiltBei(woche, id, b.vertretungen);
	if (!erlaubt || kinder.some((k) => !eingeteilt.includes(k))) return null;
	const tag = g.start.slice(0, 10);
	const erfasst = {
		...{ dienstwocheId: woche.id, erfasstVon: 'obermini' },
		erfasstAm: new Date().toISOString()
	};
	return [
		...saetzeSetzen([{ sammlung: 'anwesenheit', id, tag, json: JSON.stringify(erfasst) }]),
		...zeilenSetzen([...new Set(kinder)].map((k, pos) => zeile('da', id, k, {}, { tag, pos })))
	];
});

/* ---------- Gewand und Abschied ---------- */

/** „Gewand wird zu klein“, eine offene Meldung je Kind. */
minisBefehle.post('/gewand', async (c) => {
	const kind = kennung((await daten(c)).kind);
	if (!kind) return ungueltig(c);
	return befehl(c, (b) => {
		if (b.z.minisGewandMeldungen.some((m) => m.miniId === kind && gewandOffen(m))) return null;
		const wert = { am: b.jetzt, groesse: b.z.minisMerkmale[kind]?.gewand };
		return { kind, zuege: zeilenSetzen([zeile('gewandMeldungen', neueId(), kind, wert)]) };
	});
});
minisBefehle.post('/gewand-zurueck', async (c) => {
	const kind = kennung((await daten(c)).kind);
	if (!kind) return ungueltig(c);
	return befehl(c, (b) => {
		const m = b.z.minisGewandMeldungen.find((x) => x.miniId === kind && gewandOffen(x));
		if (!m) return null;
		return { kind, zuege: zeilenLoeschen([{ sammlung: 'gewandMeldungen', id: m.id, kind }]) };
	});
});

/** „Hört auf“: Die Verantwortlichen bestätigen es, der Grund ist freiwillig. */
minisBefehle.post('/abschied', async (c) => {
	const d = await daten(c);
	const kind = kennung(d.kind);
	const grund = typeof d.grund === 'string' ? d.grund.trim() : '';
	const ab = d.ab;
	if (!kind || !istTag(ab)) return ungueltig(c);
	return befehl(c, (b) => {
		const schonDa = b.z.minisAbschiede.some(
			(a) => a.miniId === kind && a.stand !== 'doch-nicht' && !a.zurueckAm
		);
		if (schonDa || abschiedFehler({ ab, grund }, b.heute)) return null;
		const wert: Omit<Abschied, 'id' | 'miniId'> = {
			...{ ab, von: 'familie', gemeldetAm: b.jetzt, stand: 'offen' },
			...(grund ? { grund } : {})
		};
		return { kind, zuege: zeilenSetzen([zeile('abschiede', neueId(), kind, wert)]) };
	});
});
minisBefehle.post('/abschied-zurueck', async (c) => {
	const kind = kennung((await daten(c)).kind);
	if (!kind) return ungueltig(c);
	return befehl(c, (b) => {
		const a = b.z.minisAbschiede.find(
			(x) => x.miniId === kind && (x.stand === 'offen' || x.stand === 'nachfragen')
		);
		if (a?.von !== 'familie') return null;
		const zuege = zeilenLoeschen([{ sammlung: 'abschiede', id: a.id, kind }]);
		return { kind, zuege, auchEhemalig: true };
	});
});
