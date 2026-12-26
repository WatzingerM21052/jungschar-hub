/**
 * Elternabend (Block F2, 20.12.2026): Planung mit Termin, Tagesordnung,
 * Zusagen der Familien und Notizen für das Protokoll. Reines Modul ohne
 * Zustand; der Demo-Zustand steht in `demo/elternabendAktionen.svelte.ts`.
 *
 * Eingeladen wird mit einem Elternbrief (Vorlage `elternabend`), das Protokoll
 * ist wieder ein Elternbrief (Vorlage `protokoll`). Zusagen gelten je Familie
 * (Elternkonto), nie je Kind.
 */
import type { Baustein } from './modell';

export type AbendPunkt = {
	k: string;
	titel: string;
	/** Minuten; ohne Angabe zählt der Punkt in der Zeitleiste nicht mit. */
	dauer?: number;
	/** Wer den Punkt übernimmt (Vorname oder Rolle). */
	wer?: string;
};

export type AbendNotiz = { k: string; punktK: string; text: string };

export type Elternabend = {
	id: string;
	titel: string;
	/** JJJJ-MM-TT */
	datum: string;
	/** HH:MM */
	beginn: string;
	/** HH:MM, geplantes Ende. */
	ende?: string;
	ort: string;
	/** Gruppen-IDs der eingeladenen Familien oder alle Gruppen. */
	gruppen: string[] | 'alle';
	tagesordnung: AbendPunkt[];
	notizen: AbendNotiz[];
	/** Brief mit dem Protokoll, sobald es angelegt ist. */
	protokollBriefId?: string;
	/** ISO, lokale Zeit. */
	erstellt: string;
	vonId: string;
};

export type ZusageAntwort = 'ja' | 'nein';

export type Zusage = {
	antwort: ZusageAntwort;
	/** ISO, lokale Zeit. */
	am: string;
	/** In der App von der Familie oder von der Leitung vom Papier übernommen. */
	herkunft: 'app' | 'papier';
};

export const ABEND_GRENZEN = {
	titelMin: 3,
	titelMax: 80,
	ortMax: 80,
	punktMax: 120,
	werMax: 40,
	dauerMax: 240,
	punkteMax: 20,
	notizMax: 1000
} as const;

const UHRZEIT = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

export const istUhrzeit = (s: string | undefined): s is string => !!s && UHRZEIT.test(s);

/** Minuten seit Mitternacht → „HH:MM“ (über Mitternacht hinaus weitergezählt, gekappt bei 23:59). */
function alsUhrzeit(minuten: number): string {
	const m = Math.min(Math.max(0, Math.round(minuten)), 23 * 60 + 59);
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function minutenVon(uhrzeit: string): number {
	const [h, m] = uhrzeit.split(':').map(Number);
	return h * 60 + m;
}

/** „HH:MM“ plus Minuten. */
export const uhrzeitPlus = (uhrzeit: string, minuten: number) =>
	alsUhrzeit(minutenVon(uhrzeit) + minuten);

export type ZeitZeile = { k: string; von: string; bis?: string };

/**
 * Zeitleiste der Tagesordnung: Jeder Punkt beginnt, wo der vorige endet.
 * Punkte ohne Dauer bekommen eine Anfangszeit, verschieben aber nichts.
 * `ende` ist das gerechnete Ende, `ueberzogen`, ob es nach dem geplanten liegt.
 */
export function zeitleiste(abend: Pick<Elternabend, 'beginn' | 'ende' | 'tagesordnung'>): {
	zeilen: ZeitZeile[];
	ende: string;
	minuten: number;
	ueberzogen: boolean;
} {
	let jetzt = minutenVon(abend.beginn);
	const zeilen = abend.tagesordnung.map((p) => {
		const von = alsUhrzeit(jetzt);
		if (!p.dauer) return { k: p.k, von };
		jetzt += p.dauer;
		return { k: p.k, von, bis: alsUhrzeit(jetzt) };
	});
	const minuten = jetzt - minutenVon(abend.beginn);
	const ende = alsUhrzeit(jetzt);
	return {
		zeilen,
		ende,
		minuten,
		ueberzogen: istUhrzeit(abend.ende) && minuten > 0 && ende > abend.ende
	};
}

/** „1 Std. 25 Min.“, „45 Min.“, „2 Std.“ */
export function dauerText(minuten: number): string {
	const h = Math.floor(minuten / 60);
	const m = minuten % 60;
	if (!h) return `${m} Min.`;
	return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}

const mitTag = new Intl.DateTimeFormat('de-AT', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});

/** „Dienstag, 19. Jänner 2027, 19:30–21:00 Uhr“ */
export function abendWann(abend: Pick<Elternabend, 'datum' | 'beginn' | 'ende'>): string {
	const tag = mitTag.format(new Date(`${abend.datum}T12:00`));
	const zeit = istUhrzeit(abend.ende) ? `${abend.beginn}–${abend.ende}` : abend.beginn;
	return `${tag}, ${zeit} Uhr`;
}

/** Ist der Abend vorbei (der Tag liegt vor heute)? Am Tag selbst gilt er noch. */
export const abendVorbei = (abend: Pick<Elternabend, 'datum'>, heute: string) =>
	abend.datum < heute;

export type ZusagenStand = { ja: number; nein: number; offen: number; gesamt: number };

/** Zusagen der eingeladenen Familien; Antworten anderer Konten zählen nicht. */
export function zusagenStand(
	familien: readonly string[],
	zusagen: Readonly<Record<string, Pick<Zusage, 'antwort'> & Partial<Zusage>>>
): ZusagenStand {
	let ja = 0;
	let nein = 0;
	for (const f of familien) {
		const z = zusagen[f]?.antwort;
		if (z === 'ja') ja++;
		else if (z === 'nein') nein++;
	}
	return { ja, nein, offen: familien.length - ja - nein, gesamt: familien.length };
}

export type AbendFehler = Partial<
	Record<'titel' | 'datum' | 'beginn' | 'ende' | 'ort' | 'gruppen', string>
>;

/** Prüfung der Eckdaten (Dialog „Elternabend planen“ und „Bearbeiten“). */
export function abendFehler(
	a: Pick<Elternabend, 'titel' | 'datum' | 'beginn' | 'ende' | 'ort' | 'gruppen'>
): AbendFehler {
	const f: AbendFehler = {};
	const titel = a.titel.trim();
	if (titel.length < ABEND_GRENZEN.titelMin) f.titel = 'Bitte einen Titel eintragen.';
	else if (titel.length > ABEND_GRENZEN.titelMax)
		f.titel = `Der Titel ist zu lang (höchstens ${ABEND_GRENZEN.titelMax} Zeichen).`;
	if (!DATUM.test(a.datum) || Number.isNaN(new Date(`${a.datum}T12:00`).getTime()))
		f.datum = 'Bitte ein Datum wählen.';
	if (!istUhrzeit(a.beginn)) f.beginn = 'Bitte eine Uhrzeit wählen.';
	if (a.ende) {
		if (!istUhrzeit(a.ende)) f.ende = 'Bitte eine Uhrzeit wählen.';
		else if (istUhrzeit(a.beginn) && a.ende <= a.beginn) f.ende = 'Das Ende liegt vor dem Beginn.';
	}
	const ort = a.ort.trim();
	if (!ort) f.ort = 'Bitte einen Ort eintragen.';
	else if (ort.length > ABEND_GRENZEN.ortMax) f.ort = 'Der Ort ist zu lang.';
	if (a.gruppen !== 'alle' && !a.gruppen.length) f.gruppen = 'Bitte mindestens eine Gruppe wählen.';
	return f;
}

/** Prüfung eines Tagesordnungspunkts; `undefined` = in Ordnung. */
export function punktFehler(p: Pick<AbendPunkt, 'titel' | 'dauer' | 'wer'>): string | undefined {
	const t = p.titel.trim();
	if (!t) return 'Bitte einen Titel eintragen.';
	if (t.length > ABEND_GRENZEN.punktMax) return 'Der Titel ist zu lang.';
	if (p.dauer !== undefined && (!Number.isInteger(p.dauer) || p.dauer < 1))
		return 'Die Dauer bitte in ganzen Minuten.';
	if (p.dauer !== undefined && p.dauer > ABEND_GRENZEN.dauerMax)
		return `Höchstens ${ABEND_GRENZEN.dauerMax} Minuten je Punkt.`;
	if ((p.wer?.trim().length ?? 0) > ABEND_GRENZEN.werMax) return 'Der Name ist zu lang.';
	return undefined;
}

/** Notizen eines Punkts in der Reihenfolge, in der sie geschrieben wurden. */
export const notizenVon = (abend: Pick<Elternabend, 'notizen'>, punktK: string) =>
	abend.notizen.filter((n) => n.punktK === punktK);

type Roh = Baustein extends infer B ? (B extends Baustein ? Omit<B, 'k'> : never) : never;

/**
 * Bausteine des Protokolls aus den Notizen: je Punkt mit Notizen ein fetter
 * Zwischentitel und die Notizen als Liste. Punkte ohne Notizen fehlen.
 * Notizen über mehrere Zeilen werden zu einem Listenpunkt zusammengezogen.
 */
export function protokollBausteine(abend: Pick<Elternabend, 'tagesordnung' | 'notizen'>): Roh[] {
	const teile: Roh[] = [
		{
			art: 'text',
			text: 'Liebe Eltern der {Gruppe},\n\ndanke an alle, die beim Elternabend am {Datum} dabei waren! Hier das Wichtigste zum Nachlesen, auch für alle, die nicht kommen konnten.'
		}
	];
	for (const p of abend.tagesordnung) {
		const notizen = notizenVon(abend, p.k)
			.map((n) => n.text.replace(/\s*\n\s*/g, ' ').trim())
			.filter(Boolean);
		if (!notizen.length) continue;
		teile.push({
			art: 'text',
			text: `**${p.titel.trim()}**\n${notizen.map((n) => `- ${n}`).join('\n')}`
		});
	}
	teile.push({
		art: 'gruss',
		text: 'Habt ihr Fragen oder Ideen? Sprecht uns jederzeit an.\n\n{Leitung}'
	});
	return teile;
}
