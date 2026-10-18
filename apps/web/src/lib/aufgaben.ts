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

export type Aufgabe = {
	id: string;
	text: string;
	unter: string;
	pfad: string;
	/** Um welchen Mini es geht (Vorname), damit die Seite das Kind zeigen kann. */
	mini?: string;
	/** Aus welcher Gruppe die Info kommt. */
	gruppe?: string;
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
