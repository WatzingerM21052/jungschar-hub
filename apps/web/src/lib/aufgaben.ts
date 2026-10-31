/**
 * „Bitte erledigen“ und „Als Nächstes“ für die Startseiten (Spez. §3).
 * Reine Funktionen, damit sie ohne Browser getestet werden können.
 * In „Bitte erledigen“ stehen nur Pflichten, nie Freiwilliges.
 */
import { gruppenName } from './demo/gruppenNamen.svelte';
import type { KalenderTermin } from './demo/termine';
import type { Gottesdienst, Tauschanfrage } from './demo/minis';
import type { GruppenInfo } from './demo/infos';
import { formatTag } from './format';
import { tagPlus } from './leitung';
import {
	datenAktuellFaellig,
	elternDuerfen,
	gesundheitGueltig,
	selbstDarf,
	sichtbareVorschlaege
} from './verwaltung/einwilligung';
import type { Kind } from './verwaltung/modell';

export type Aufgabe = {
	id: string;
	text: string;
	unter: string;
	pfad: string;
	/** Um welchen Mini es geht (Vorname), damit die Seite das Kind zeigen kann. */
	mini?: string;
	/** Aus welcher Gruppe die Info kommt. */
	gruppe?: string;
	/** Dringend (Design-Runde D1): steht vorne und ist wie Überfälliges markiert. */
	dringend?: boolean;
};

/** So weit im Voraus wird um eine Zusage gebeten. */
const ZUSAGE_TAGE = 14;

/** Dienste der eigenen Minis in den nächsten 14 Tagen, die weder zugesagt noch zum Tausch angefragt sind. */
export function dienstAufgaben(
	dienstplan: Gottesdienst[],
	minis: string[],
	zugesagt: string[],
	tausch: Tauschanfrage[],
	heute: string
): Aufgabe[] {
	const bis = tagPlus(heute, ZUSAGE_TAGE);
	return dienstplan
		.filter((g) => g.start.slice(0, 10) >= heute && g.start.slice(0, 10) < bis)
		.sort((a, b) => a.start.localeCompare(b.start))
		.flatMap((g) =>
			g.dienste
				.filter((d) => d.mini && minis.includes(d.mini))
				.filter((d) => !zugesagt.includes(`${g.id}:${d.rolle}:${d.mini}`))
				.filter(
					(d) =>
						!tausch.some(
							(t) => t.gottesdienstId === g.id && t.rolle === d.rolle && t.von === d.mini
						)
				)
				.map((d) => ({
					id: `dienst:${g.id}:${d.rolle}:${d.mini}`,
					text: 'Mini-Dienst bestätigen',
					unter: `${formatTag(g.start)} · ${d.rolle}`,
					pfad: '/minis',
					mini: d.mini!
				}))
		);
}

/** Ungelesene Infos der Leitung an die Gruppen der eigenen Kinder. */
export function infoAufgaben(
	infos: GruppenInfo[],
	gruppen: string[],
	gelesen: string[]
): Aufgabe[] {
	return infos
		.filter((i) => gruppen.includes(i.gruppe) && !gelesen.includes(i.id))
		.map((i) => ({
			id: `info:${i.id}`,
			text: `Neue Info der ${gruppenName(i.gruppe)} lesen`,
			unter: i.betreff,
			pfad: `/mehr/infos#${i.id}`,
			gruppe: i.gruppe
		}));
}

/** Der nächste Termin ab heute (heute zählt mit). */
export function naechsterTermin(
	termine: KalenderTermin[],
	heute: string
): KalenderTermin | undefined {
	return termine
		.filter((t) => t.start.slice(0, 10) >= heute)
		.sort((a, b) => a.start.localeCompare(b.start))[0];
}

/**
 * Aufgaben zu den eigenen Kindern (Paket 4, Spez. §3.2, §4.3): „Daten von
 * {Vorname} noch aktuell?“ (bei Jugendlichen/Mitgliedern selbst: „Deine
 * Daten noch aktuell?“), wenn fällig, und „{n} Vorschlag/Vorschläge der
 * Leitung zu bestätigen“, wenn Vorschläge offen sind, je nach Rechten am
 * Kind (Eltern oder das Kind/Mitglied selbst). Führt beide zum Stammblatt.
 *
 * Design-Runde D1 (Spez. §4): Ganz vorne und dringend steht „Notfallkarte von
 * {Vorname} ausfüllen“ (selbst: „Deine Notfallkarte ausfüllen“), wenn das Konto
 * die Daten pflegen darf und keine gültige Gesundheits-Einwilligung besteht.
 * Dieselbe Bedingung wie die Marke „Notfallkarte nicht ausgefüllt“ unter
 * „Meine Kinder“.
 */
export function kindAufgaben(kinder: Kind[], istEltern: boolean, stichtag: string): Aufgabe[] {
	const notfall: Aufgabe[] = [];
	const uebrige = kinder.flatMap((kind) => {
		const rechte = istEltern ? elternDuerfen(kind, stichtag) : selbstDarf(kind, stichtag);
		const gruppen = kind.gruppen.map(gruppenName).join(' + ') || 'ohne Gruppe';
		const pfad = `/mehr/kinder/${kind.id}`;
		const aufgaben: Aufgabe[] = [];

		if (rechte.daten && !gesundheitGueltig(kind.einwilligung, stichtag))
			notfall.push({
				id: `notfallkarte:${kind.id}`,
				text: istEltern
					? `Notfallkarte von ${kind.vorname} ausfüllen`
					: 'Deine Notfallkarte ausfüllen',
				unter: gruppen,
				pfad,
				mini: kind.vorname,
				dringend: true
			});

		if (rechte.daten && datenAktuellFaellig(kind, stichtag))
			aufgaben.push({
				id: `daten-aktuell:${kind.id}`,
				text: istEltern ? `Daten von ${kind.vorname} noch aktuell?` : 'Deine Daten noch aktuell?',
				unter: gruppen,
				pfad,
				mini: kind.vorname
			});

		const n = sichtbareVorschlaege(kind, rechte, stichtag).length;
		if (n)
			aufgaben.push({
				id: `vorschlag:${kind.id}`,
				text: `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'} der Leitung zu bestätigen`,
				unter: gruppen,
				pfad,
				mini: kind.vorname
			});

		return aufgaben;
	});
	return [...notfall, ...uebrige];
}

/** Der nächste eigene Dienst eines Minis ab heute. */
export function naechsterDienst(
	dienstplan: Gottesdienst[],
	mini: string,
	heute: string
): { gottesdienst: Gottesdienst; rolle: Gottesdienst['dienste'][number]['rolle'] } | undefined {
	for (const g of [...dienstplan].sort((a, b) => a.start.localeCompare(b.start))) {
		if (g.start.slice(0, 10) < heute) continue;
		const dienst = g.dienste.find((d) => d.mini === mini);
		if (dienst) return { gottesdienst: g, rolle: dienst.rolle };
	}
	return undefined;
}
