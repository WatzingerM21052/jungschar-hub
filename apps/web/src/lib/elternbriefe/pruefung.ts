/**
 * Prüfung der Elternbriefe (Block F1) und wer welchen verschickten Brief sieht.
 * Fehler blockieren das Verschicken; offene Platzhalter und Lücken („…“) sind
 * nur Hinweise, die der Dialog „Verschicken“ vorher zeigt.
 */
import {
	BAUSTEIN_ARTEN,
	BRAUCHT_TEXT,
	bausteinPasst,
	type Baustein,
	type Bezug,
	type Elternbrief
} from './modell';

export const BRIEF_GRENZEN = {
	titelMin: 3,
	titelMax: 80,
	textMax: 2000,
	frageMax: 200,
	bausteineMax: 30
} as const;

export type BriefFehler = Partial<
	Record<'titel' | 'bausteine' | 'gruppen' | `baustein:${string}`, string>
>;

function bausteinFehler(b: Baustein, bezug: Bezug['art']): string | undefined {
	const braucht = BAUSTEIN_ARTEN[b.art].braucht;
	if (braucht && !bausteinPasst(b.art, bezug)) return BRAUCHT_TEXT[braucht];
	switch (b.art) {
		case 'text':
		case 'gruss':
			if (!b.text.trim()) return 'Der Text ist leer.';
			if (b.text.length > BRIEF_GRENZEN.textMax)
				return `Der Text ist zu lang (höchstens ${BRIEF_GRENZEN.textMax} Zeichen).`;
			return undefined;
		case 'rueckmeldung':
			if (!b.frage.trim()) return 'Bitte einen Satz zum Ankreuzen eintragen.';
			if (b.frage.length > BRIEF_GRENZEN.frageMax) return 'Der Satz ist zu lang.';
			return undefined;
		case 'eckdaten':
			return b.felder.length ? undefined : 'Bitte mindestens eine Angabe wählen.';
		case 'termine':
			return b.von <= b.bis ? undefined : 'Das Ende liegt vor dem Anfang.';
		default:
			return undefined;
	}
}

export function briefFehler(b: Elternbrief): BriefFehler {
	const f: BriefFehler = {};
	const titel = b.titel.trim();
	if (titel.length < BRIEF_GRENZEN.titelMin) f.titel = 'Bitte einen Betreff eintragen.';
	else if (titel.length > BRIEF_GRENZEN.titelMax)
		f.titel = `Der Betreff ist zu lang (höchstens ${BRIEF_GRENZEN.titelMax} Zeichen).`;
	if (!b.bausteine.length) f.bausteine = 'Der Brief ist noch leer.';
	else if (b.bausteine.length > BRIEF_GRENZEN.bausteineMax) f.bausteine = 'Zu viele Bausteine.';
	if (b.gruppen !== 'alle' && !b.gruppen.length) f.gruppen = 'Bitte mindestens eine Gruppe wählen.';
	for (const x of b.bausteine) {
		const fehler = bausteinFehler(x, b.bezug.art);
		if (fehler) f[`baustein:${x.k}`] = fehler;
	}
	return f;
}

export const hatBriefFehler = (b: Elternbrief) => Object.keys(briefFehler(b)).length > 0;

/** Schlüssel der Text-Bausteine mit einer Lücke „…“, die noch gefüllt werden sollte. */
export function luecken(b: Pick<Elternbrief, 'bausteine'>): string[] {
	return b.bausteine.flatMap((x) =>
		(x.art === 'text' || x.art === 'gruss') && x.text.includes('…') ? [x.k] : []
	);
}

export const briefGehtAn = (b: Pick<Elternbrief, 'gruppen'>, gruppe: string) =>
	b.gruppen === 'alle' || b.gruppen.includes(gruppe);

/** Verschickte Briefe an mindestens eine der Gruppen, neueste zuerst. */
export function briefeFuerGruppen(briefe: readonly Elternbrief[], gruppen: readonly string[]) {
	if (!gruppen.length) return [];
	return briefe
		.filter((b) => b.verschickt && gruppen.some((g) => briefGehtAn(b, g)))
		.sort((a, b) => b.verschickt!.zeit.localeCompare(a.verschickt!.zeit));
}
