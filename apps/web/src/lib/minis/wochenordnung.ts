import type { TextStueck } from '../rezepte/pdfZeilen';

/*
 * Gottesdienste aus der Wochenordnung der Pfarre (Entscheidung 0042). Liest
 * die Textstücke der ersten Seite nach ihrem Platz: links Wochentag und Datum,
 * daneben Uhrzeit und Art. Leitung und Messintentionen nennen Leute und
 * Verstorbene, sie werden nie übernommen. Passt etwas nicht zusammen, gilt das
 * ganze Blatt als nicht erkannt: lieber gar kein Vorschlag als ein falscher.
 */
export type Vorschlag = {
	/** JJJJ-MM-TTThh:mm wie im Kalender. */
	start: string;
	ende?: string;
	titel: string;
	/** Kommen dazu üblicherweise Minis? Sonst ist der Haken zuerst aus. */
	messe: boolean;
};
export type Wochenordnung = {
	von: string;
	bis: string;
	termine: Vorschlag[];
	/** Tage, an denen ausdrücklich „kein Gottesdienst“ steht. */
	keine: string[];
};

/** Tagesspalte links, Uhrzeiten in einer schmalen Spalte daneben (Punkte im PDF). */
const ZEIT_AB = 108;
const ZEIT_BIS = 125;
/** Ab dieser Lücke beginnt die rechte Spalte mit anderen Terminen der Pfarre. */
const SPALTE = 30;
const WOCHENTAGE = [
	...['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
];
const MONATE = ['jä', 'fe', 'mär', 'ap', 'mai', 'jun', 'jul', 'au', 'se', 'ok', 'no', 'de'];
const MESSE = /gottesdienst|messe|mette|rorate|andacht|hochamt/i;
const HOECHSTENS_TAGE = 14;

const monat = (wort: string): number =>
	MONATE.findIndex((m) => wort.toLowerCase().replace(/^ja/, 'jä').startsWith(m)) + 1;
const iso = (jahr: number, m: number, tag: number) =>
	`${jahr}-${String(m).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
const mittag = (tag: string) => new Date(`${tag}T12:00Z`);

type Stueck = { x: number; y: number; h: number; ende: number; str: string };

/** Alle Tage von der Kopfzeile, z. B. „53./01.Woche: 28. Dezember 2026 – 03. Jänner 2027“. */
function tageAusKopf(text: string): string[] | null {
	const t =
		/Woche:?\s*(\d{1,2})\.\s*(\p{L}+)\.?\s*(\d{4})?\s*[–-]\s*(\d{1,2})\.\s*(\p{L}+)\.?\s*(\d{4})/u.exec(
			text
		);
	if (!t) return null;
	const [m1, m2] = [monat(t[2]), monat(t[5])];
	if (!m1 || !m2) return null;
	const jahr = Number(t[6]);
	const von = iso(t[3] ? Number(t[3]) : m1 > m2 ? jahr - 1 : jahr, m1, Number(t[1]));
	const bis = iso(jahr, m2, Number(t[4]));
	const tage: string[] = [];
	for (let d = mittag(von); tage.length <= HOECHSTENS_TAGE; d.setUTCDate(d.getUTCDate() + 1)) {
		if (Number.isNaN(d.getTime())) return null;
		const tag = d.toISOString().slice(0, 10);
		if (tag > bis) break;
		tage.push(tag);
	}
	return tage[0] === von && tage.at(-1) === bis ? tage : null;
}

/** Kapitälchen kommen als Großbuchstaben in kleinerer Schrift, der Anfang groß: „P“ + „FARRGOTTESDIENST“. */
function titelAus(teile: readonly Stueck[]): string {
	const gross = Math.max(0, ...teile.map((t) => t.h));
	const text = teile
		.map((t) =>
			t.h > 0 && t.h < gross * 0.92 && !/\p{Ll}/u.test(t.str) ? t.str.toLowerCase() : t.str
		)
		.join('')
		.replace(/\s+/g, ' ')
		// Die Leitung steht in Klammern dahinter, ein Ende („– 18.00“) davor.
		.replace(/\(.*$/, '')
		.replace(/^\s*[–-]\s*\d\d[.:]\d\d/, '');
	// Der Treffpunkt läuft oft in die nächste Zeile weiter und wäre abgeschnitten.
	return text.replace(/\s*[–-]?\s*treffpunkt\b.*$/i, '').replace(/^[\s–-]+|[\s–-]+$/g, '');
}

const uhrzeit = (t: string): string | null => {
	const z = /^([01]\d|2[0-3])[.:]([0-5]\d)$/.exec(t.trim());
	return z && `${z[1]}:${z[2]}`;
};

export function wochenordnungLesen(roh: readonly TextStueck[]): Wochenordnung | null {
	const stuecke = roh
		.filter((s) => s.str && s.transform?.length >= 6)
		.map((s) => ({
			...{ x: s.transform[4], y: s.transform[5], h: s.height ?? 0 },
			...{ ende: s.transform[4] + (s.width ?? 0), str: s.str }
		}));
	const zeile = (y: number) =>
		stuecke.filter((s) => Math.abs(s.y - y) < 3).sort((a, b) => a.x - b.x || a.ende - b.ende);

	const kopf = stuecke.find((s) => /Woche/.test(s.str));
	const tage =
		kopf &&
		tageAusKopf(
			zeile(kopf.y)
				.map((s) => s.str)
				.join('')
		);
	if (!tage) return null;

	const koepfe = stuecke
		.filter((s) => s.x < ZEIT_AB && WOCHENTAGE.includes(s.str.trim()))
		.sort((a, b) => b.y - a.y);
	if (!koepfe.length) return null;

	const termine: Vorschlag[] = [];
	const keine: string[] = [];
	for (const [i, k] of koepfe.entries()) {
		const unten = koepfe[i + 1]?.y ?? -Infinity;
		const block = stuecke.filter((s) => s.y <= k.y + 3 && s.y > unten + 3);
		// Das Jahr beim Tag ist um Neujahr oft falsch, darum zählen Tag, Monat und Wochentag.
		const d = block
			.filter((s) => s.x < ZEIT_AB)
			.map((s) => /^(\d{1,2})\.\s*(\p{L}+)\.?(\s*\d{4})?$/u.exec(s.str.trim()))
			.find(Boolean);
		const tag = d && tage.find((t) => t.slice(5) === iso(0, monat(d[2]), Number(d[1])).slice(2));
		if (!tag || WOCHENTAGE[mittag(tag).getUTCDay()] !== k.str.trim()) return null;

		const anfaenge = block
			.filter((s) => s.x >= ZEIT_AB && s.x <= ZEIT_BIS && /^(\d\d[.:]\d\d|KEIN)/.test(s.str))
			.sort((a, b) => b.y - a.y);
		for (const a of anfaenge) {
			// Uhrzeit und Titel können ein Stück sein, wenn sie nah beisammenstehen.
			const [, uhr, dahinter] = /^(\d\d[.:]\d\d|KEIN)(.*)$/s.exec(a.str)!;
			const rest: Stueck[] = dahinter ? [{ ...a, str: dahinter }] : [];
			let ende = a.ende;
			for (const s of zeile(a.y).filter((s) => s.x > a.x)) {
				if (s.x - ende > SPALTE || (!s.str.trim() && s.ende - s.x > SPALTE)) break;
				rest.push(s);
				ende = s.ende;
			}
			if (uhr === 'KEIN') {
				keine.push(tag);
				continue;
			}
			const beginn = uhrzeit(uhr);
			const bis = /^\s*[–-]\s*(\d\d[.:]\d\d)/.exec(rest.map((s) => s.str).join(''));
			const schluss = bis && uhrzeit(bis[1]);
			const titel = titelAus(rest);
			if (!beginn || !titel) return null;
			termine.push({
				start: `${tag}T${beginn}`,
				...(schluss ? { ende: `${tag}T${schluss}` } : {}),
				...{ titel, messe: MESSE.test(titel) }
			});
		}
	}
	if (!termine.length && !keine.length) return null;
	return { von: tage[0], bis: tage.at(-1)!, termine, keine };
}

/* ---------- Mit dem Kalender vergleichen ---------- */

type Vorhanden = { id: string; start: string; titel: string };
export type Abgleich = Vorschlag & {
	/** `zeit`: Am selben Tag steht ein Gottesdienst zu einer anderen Uhrzeit. */
	stand: 'neu' | 'da' | 'zeit';
	bisher?: Vorhanden;
};

/** Vorschläge ab jetzt, doppelte aus zwei Blättern nur einmal, das neuere Blatt gilt. */
export function vergleichen(
	blaetter: readonly Wochenordnung[],
	kalender: readonly Vorhanden[],
	jetzt: string
): { zeilen: Abgleich[]; faelltAus: Vorhanden[] } {
	const tage = new Set<string>();
	const vorschlaege: Vorschlag[] = [];
	const keine: string[] = [];
	for (const b of blaetter) {
		const neu = [...new Set([...b.termine.map((t) => t.start.slice(0, 10)), ...b.keine])].filter(
			(t) => !tage.has(t)
		);
		for (const t of neu) tage.add(t);
		vorschlaege.push(...b.termine.filter((t) => neu.includes(t.start.slice(0, 10))));
		keine.push(...b.keine.filter((t) => neu.includes(t)));
	}
	const offen = vorschlaege
		.filter((v) => v.start > jetzt)
		.sort((a, b) => a.start.localeCompare(b.start));
	const starts = new Set(vorschlaege.map((v) => v.start));
	// Nur, was in keinem Vorschlag genau so vorkommt, kann verschoben sein.
	const uebrig = kalender.filter((k) => k.start > jetzt && !starts.has(k.start));
	const zeilen = offen.map((v): Abgleich => {
		const da = kalender.find((k) => k.start === v.start);
		if (da) return { ...v, stand: 'da', bisher: da };
		const tag = v.start.slice(0, 10);
		const messen = offen.filter(
			(x) => x.messe && x.start.startsWith(tag) && !kalender.some((k) => k.start === x.start)
		);
		const alte = uebrig.filter((k) => k.start.startsWith(tag));
		return v.messe && messen.length === 1 && alte.length === 1
			? { ...v, stand: 'zeit', bisher: alte[0] }
			: { ...v, stand: 'neu' };
	});
	return { zeilen, faelltAus: uebrig.filter((k) => keine.includes(k.start.slice(0, 10))) };
}
