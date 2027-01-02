/**
 * Zahlen und Listen für den Leitungsraum (H9, 23.12.2026), eine Quelle für
 * alle Ansichten. Liest den Demo-Zustand, darum in einem `$derived` aufrufen.
 * Was es nicht gibt (kein Lager, keine Anwesenheit eingetragen), ist `null`
 * und nie „0 %“.
 */
import { minisBekannt } from '../echt/minis.svelte';
import { mehrzahl } from '../format';
import type { IconName } from '../icons';
import { tagPlus } from '../leitung';
import { ostersonntag } from '../minis/kirchenjahr';
import type { Tageszeit } from '../tageszeit';
import { darfMinisFuehren, istJungscharLeitung } from '../verwaltung/rechte';
import type { Verwaltungsgruppe } from '../verwaltung/modell';
import { kinderAmServer } from '../echt/anmelden.svelte';
import { serverAktionen } from '../echt/aktionen.svelte';
import { routeOffen } from '../echt/offen.svelte';
import { geraet } from '../testraum/art';
import { angemeldetZahl } from './aktionAnmeldungen.svelte';
import { alleAktionen } from './aktionenJetzt.svelte';
import { elternAufgabenDerLeitung, type AufgabenBereich } from './aufgabenJetzt.svelte';
import { ich, sichtbareGruppen } from './auswahl.svelte';
import { kontoSicht } from './bereich.svelte';
import { kinderDesKontos } from './familie.svelte';
import { anlassText, type Anlass, type Gruppenstunde } from './gruppenstunden';
import { planStand } from './lagerplan';
import { kinderZahl, offeneStunden, vonDerGruppeDa } from './listenJetzt.svelte';
import { darfLagerSehen, lagerAktionen } from './lagerplanAktionen.svelte';
import { alleMinis } from './minisAktionen.svelte';
import type { KalenderTermin } from './termine';
import type { WerkzeugTon } from './werkzeuge.svelte';
import { istGruppenstunde } from './wochenplan.svelte';
import { demo } from './zustand.svelte';

/** Wochen, über die die Anwesenheit gerechnet wird. */
const WOCHEN = 4;

export type Anwesenheit = {
	prozent: number;
	/** Je Woche, älteste zuerst; `null` = in der Woche nichts eingetragen. */
	wochen: (number | null)[];
};

/**
 * Anwesenheit der letzten vier Wochen: anwesende Kinder durch Kinder der
 * Gruppe, über alle Stunden mit eingetragener Liste. Kinder, die nicht mehr in
 * der Gruppe sind, zählen auf keiner Seite. Leere Listen gelten als nicht
 * eingetragen. `null`, wenn nichts eingetragen ist.
 */
export function anwesenheitVierWochen(gruppen: string[], heute: string): Anwesenheit | null {
	const summen = Array.from({ length: WOCHEN }, () => ({ da: 0, alle: 0 }));
	for (const t of demo.termine) {
		const tag = t.start.slice(0, 10);
		if (!gruppen.includes(t.gruppe) || tag >= heute) continue;
		const woche = summen.findIndex(
			(_, i) =>
				tag >= tagPlus(heute, -7 * (WOCHEN - i)) && tag < tagPlus(heute, -7 * (WOCHEN - 1 - i))
		);
		if (woche < 0) continue;
		const da = vonDerGruppeDa(t);
		if (da === null) continue;
		summen[woche].alle += kinderZahl(t.gruppe);
		summen[woche].da += da;
	}
	const alle = summen.reduce((n, s) => n + s.alle, 0);
	if (alle === 0) return null;
	const anteil = (da: number, von: number) => Math.round((da / von) * 100);
	return {
		prozent: anteil(
			summen.reduce((n, s) => n + s.da, 0),
			alle
		),
		wochen: summen.map((s) => (s.alle ? anteil(s.da, s.alle) : null))
	};
}

/** Verschiedene Kinder in den Gruppen, die die Person sieht. */
export function kinderAnzahl(): number {
	if (geraet.echt) return kinderAmServer();
	const gruppen = sichtbareGruppen().map((g) => g.id);
	return demo.kinder.filter(
		(k) => k.status === 'aktiv' && k.gruppen.some((id) => gruppen.includes(id))
	).length;
}

/** Aktionen mit offener Anmeldung, die nächste zuerst. `angemeldet: null`: Zahl gerade nicht bekannt. */
export function offeneAktionen(
	heute: string
): { id: string; titel: string; angemeldet: number | null }[] {
	const bekannt = !geraet.echt || serverAktionen() !== null;
	return alleAktionen()
		.filter((a) => a.anmeldeschluss >= heute)
		.sort((a, b) => a.anmeldeschluss.localeCompare(b.anmeldeschluss))
		.map((a) => ({ id: a.id, titel: a.titel, angemeldet: bekannt ? angemeldetZahl(a) : null }));
}

export type LagerStand = {
	id: string;
	titel: string;
	belegt: number;
	bloecke: number;
	todosOffen: number;
	todos: number;
};

/** Lager mit Programm, wenn die Person sie sehen darf. */
export function lagerStaende(): LagerStand[] {
	if (!darfLagerSehen()) return [];
	return lagerAktionen().map((a) => {
		const { belegt, alle } = planStand(demo.lagerplaene[a.id]);
		const todos = demo.lagerorga[a.id]?.todos ?? [];
		return {
			id: a.id,
			titel: a.titel,
			belegt,
			bloecke: alle,
			todosOffen: todos.filter((t) => !t.erledigt).length,
			todos: todos.length
		};
	});
}

/** Kommende Termine: reine Minis-Verantwortliche nur Pfarre und Minis (F4), ohne Abgesagtes. */
export function kommendeTermine(heute: string): KalenderTermin[] {
	const nurMinis = !istJungscharLeitung(ich());
	return demo.termine
		.filter(
			(t) =>
				t.start.slice(0, 10) >= heute &&
				!demo.abgesagt.includes(t.id) &&
				(!nurMinis || t.gruppe === 'pfarre' || t.gruppe === 'minis')
		)
		.sort((a, b) => a.start.localeCompare(b.start));
}

export type GruppenStand = {
	gruppe: Verwaltungsgruppe;
	kinder: number;
	/** Nächste Gruppenstunde. */
	naechste: KalenderTermin | null;
	/** Letzte Stunde ohne eingetragene Anwesenheit, wenn die jüngste offen ist. */
	letzteOffen: KalenderTermin | null;
	/** Alle vergangenen Stunden ohne eingetragene Anwesenheit (wie die Aufgaben). */
	offeneListen: number;
	/** Gab es überhaupt schon eine Stunde? */
	hatVergangene: boolean;
	anwesenheit: Anwesenheit | null;
};

/** Der Stand jeder Gruppe, die nächste Stunde zuerst, Gruppen ohne Termin am Schluss. */
export function gruppenStaende(heute: string): GruppenStand[] {
	return sichtbareGruppen()
		.map((gruppe): GruppenStand => {
			const stunden = demo.termine
				.filter((t) => t.gruppe === gruppe.id && istGruppenstunde(t))
				.sort((a, b) => a.start.localeCompare(b.start));
			const vergangen = stunden.filter((t) => t.start.slice(0, 10) < heute);
			const letzte = vergangen.at(-1);
			const offen = offeneStunden([gruppe.id], heute);
			return {
				gruppe,
				kinder: kinderZahl(gruppe.id),
				naechste: stunden.find((t) => t.start.slice(0, 10) >= heute) ?? null,
				letzteOffen: letzte && offen[0]?.id === letzte.id ? letzte : null,
				offeneListen: offen.length,
				hatVergangene: vergangen.length > 0,
				anwesenheit: anwesenheitVierWochen([gruppe.id], heute)
			};
		})
		.sort((a, b) => (a.naechste?.start ?? '9').localeCompare(b.naechste?.start ?? '9'));
}

/** Große Zahlen kurz: „1,2 Tsd.“ */
export const zahlKurz = (n: number): string =>
	n < 1000
		? String(n)
		: `${(n / 1000).toLocaleString('de-AT', { maximumFractionDigits: n < 10_000 ? 1 : 0 })} Tsd.`;

/** Zähler an Zeilen und Filtern: ab 100 „99+“. */
export const zaehler = (n: number): string => (n > 99 ? '99+' : String(n));

/** Titel, Icon und Farbton je Aufgabenbereich (Kacheln und Aufgaben-Seite). */
export const AUFGABEN_BEREICHE: {
	id: AufgabenBereich;
	titel: string;
	icon: IconName;
	ton: WerkzeugTon;
}[] = [
	{ id: 'gruppen', titel: 'Gruppen', icon: 'gruppen', ton: 'petrol' },
	{ id: 'stunden', titel: 'Gruppenstunden', icon: 'notebook-pen', ton: 'ocker' },
	{ id: 'minis', titel: 'Minis', icon: 'minisplan', ton: 'gelb' },
	{ id: 'verwaltung', titel: 'Verwaltung', icon: 'folder-cog', ton: 'dunkel' },
	{ id: 'uebergabe', titel: 'Admin-Übergabe', icon: 'shield-check', ton: 'dunkel' },
	{ id: 'fundbuero', titel: 'Fundbüro', icon: 'fundbuero', ton: 'gruen' },
	{ id: 'galerie', titel: 'Galerie', icon: 'galerie', ton: 'gruen' }
];

/** Gruß passend zum Himmel (auch bei fest gewählter Tageszeit). */
export const gruss = (zeit: Tageszeit): string =>
	zeit === 'morgen' || zeit === 'vormittag'
		? 'Guten Morgen'
		: zeit === 'nachmittag'
			? 'Hallo'
			: 'Guten Abend';

/** GL zugleich Elternteil: „Ben · 1 offen“, sonst `null`. */
export function meineKinderStand(heute: string): string | null {
	if (!kontoSicht().elternKonto) return null;
	const namen = kinderDesKontos().map((k) => k.vorname);
	// Kinder können verschwinden (nicht mehr dabei), während das Konto bleibt.
	if (namen.length === 0) return 'Keine Kinder mehr zugeordnet';
	const offen = elternAufgabenDerLeitung(heute).length;
	return `${namen.join(', ')} · ${offen === 0 ? 'alles erledigt' : `${offen} offen`}`;
}

export type Kennzahl = {
	id: string;
	titel: string;
	zahl: string;
	/** Kleiner Zusatz an der Zahl, z. B. „/ 21“. */
	von?: string;
	unter: string;
	pfad: string;
	/** Fortschritt 0 bis 100 als Balken. */
	balken?: number;
	/** Wochenwerte in Prozent als Säulen. */
	saeulen?: (number | null)[];
};

/**
 * Bis zu vier Kennzahlen, nach Rang. Fehlt eine (kein Lager, keine
 * Anwesenheit), rückt die nächste nach. Immer eine gerade Zahl.
 */
export function kennzahlen(heute: string): Kennzahl[] {
	const jungschar = istJungscharLeitung(ich());
	const gruppen = sichtbareGruppen();
	const liste: Kennzahl[] = [];
	if (jungschar && gruppen.length > 0) {
		liste.push({
			id: 'kinder',
			titel: 'Kinder',
			zahl: zahlKurz(kinderAnzahl()),
			unter: gruppen.length === 1 ? `Gruppe ${gruppen[0].name}` : `in ${gruppen.length} Gruppen`,
			pfad: '/leitung/gruppe#kinder'
		});
		const a = anwesenheitVierWochen(
			gruppen.map((g) => g.id),
			heute
		);
		if (a)
			liste.push({
				id: 'anwesenheit',
				titel: 'Anwesenheit',
				zahl: `${a.prozent} %`,
				unter: 'letzte 4 Wochen',
				pfad: '/leitung/gruppe#anwesenheit',
				saeulen: a.wochen
			});
	}
	if (jungschar) {
		const offen = offeneAktionen(heute);
		// Ohne Verbindung lieber keine Zahl als eine falsche Null.
		if (offen.length > 0 && offen.every((x) => x.angemeldet !== null))
			liste.push({
				id: 'anmeldungen',
				titel: 'Anmeldungen',
				zahl: zahlKurz(offen.reduce((n, x) => n + (x.angemeldet ?? 0), 0)),
				unter: offen.length === 1 ? offen[0].titel : `zu ${offen.length} offenen Aktionen`,
				pfad: '/leitung/aktionen'
			});
		const lager = lagerStaende();
		if (lager.length > 0) {
			const belegt = lager.reduce((n, l) => n + l.belegt, 0);
			const alle = lager.reduce((n, l) => n + l.bloecke, 0);
			if (alle > 0)
				liste.push({
					id: 'lager',
					titel: 'Lagerprogramm',
					zahl: zahlKurz(belegt),
					von: `/ ${zahlKurz(alle)}`,
					unter: lager.length === 1 ? lager[0].titel : `${lager.length} Lager`,
					pfad: lager.length === 1 ? `/aktionen/${lager[0].id}/programm` : '/leitung/aktionen',
					balken: Math.round((belegt / alle) * 100)
				});
		}
	}
	const woche = kommendeTermine(heute).filter((t) => t.start.slice(0, 10) < tagPlus(heute, 7));
	liste.push({
		id: 'termine',
		titel: 'Termine',
		zahl: zahlKurz(woche.length),
		unter: 'in den nächsten 7 Tagen',
		pfad: '/kalender'
	});
	if (!jungschar || liste.length < 4)
		if (darfMinisFuehren(ich()) && routeOffen('/leitung/minis'))
			liste.push({
				id: 'minis',
				titel: 'Minis',
				zahl: minisBekannt() ? zahlKurz(alleMinis().length) : '–',
				unter: 'im Dienstplan',
				pfad: '/leitung/minis?bereich=minis'
			});
	if (liste.length === 3 && jungschar)
		liste.push({
			id: 'ideen',
			titel: 'Ideenkiste',
			zahl: zahlKurz(demo.gruppenstunden.length),
			unter: 'fertige Gruppenstunden',
			pfad: '/gruppenstunden'
		});
	return liste.slice(0, liste.length >= 4 ? 4 : liste.length >= 2 ? 2 : 1);
}

/** Anlässe rund um einen Tag, die engsten zuerst. */
export function anlaesseUm(tag: string): Anlass[] {
	const jahr = Number(tag.slice(0, 4));
	const md = tag.slice(5);
	const ostern = ostersonntag(jahr);
	const zu = (von: number, bis: number) =>
		tag >= tagPlus(ostern, von) && tag <= tagPlus(ostern, bis);
	const im = (von: string, bis: string) =>
		von <= bis ? md >= von && md <= bis : md >= von || md <= bis;
	// Der 4. Adventsonntag ist der letzte Sonntag vor dem 25. Dezember.
	const christtag = `${jahr}-12-25`;
	// Einmalige Rechnung, kein reaktiver Zustand.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const wochentag = new Date(`${christtag}T12:00`).getDay();
	const advent = (n: number) => tagPlus(christtag, -(wochentag || 7) - 7 * (4 - n));
	const adventWoche = ([1, 2, 3, 4] as const).find(
		(n) => tag >= advent(n) && tag < (n === 4 ? christtag : advent(n + 1))
	);
	const regeln: [boolean, Anlass][] = [
		[im('11-28', '12-06'), 'nikolaus'],
		[im('11-02', '11-14'), 'martin'],
		[im('11-15', '11-22'), 'kinderrechte'],
		[im('10-20', '11-01'), 'allerheiligen'],
		[im('12-26', '01-06'), 'sternsingen'],
		[im('12-15', '12-26'), 'weihnachten'],
		[im('09-01', '09-25'), 'jungscharstart'],
		[im('09-20', '10-10'), 'erntedank'],
		[zu(-14, -1), 'karwoche'],
		[zu(-3, 14), 'ostern'],
		[zu(-67, -47), 'fasching'],
		[zu(-46, -8), 'fastenzeit'],
		[zu(40, 50), 'pfingsten'],
		[im('05-01', '06-12'), 'muttertag'],
		[im('06-15', '07-10'), 'ferienbeginn'],
		[tag >= advent(1) && tag < christtag, 'advent'],
		[im('09-10', '11-27'), 'herbst'],
		[im('12-20', '02-28'), 'winter'],
		[im('03-20', '05-31'), 'fruehling'],
		[im('06-01', '08-31'), 'sommer'],
		[im('06-01', '07-10'), 'lager']
	];
	return [
		...(adventWoche ? [`advent-${adventWoche}` as Anlass] : []),
		...regeln.filter(([gilt]) => gilt).map(([, a]) => a)
	];
}

/** Ideen für eine Stunde: zum Anlass und Alter passend, mit „Jederzeit“ aufgefüllt. */
export function ideenFuer(
	tag: string,
	gruppe: Pick<Verwaltungsgruppe, 'alterVon' | 'alterBis'>,
	anzahl = 3
): { idee: Gruppenstunde; anlass: string }[] {
	const rang: Anlass[] = [...anlaesseUm(tag), 'ganzjaehrig'];
	return demo.gruppenstunden
		.filter(
			(g) =>
				rang.includes(g.anlass) &&
				!g.abends &&
				g.alterVon <= gruppe.alterBis &&
				g.alterBis >= gruppe.alterVon
		)
		.sort((a, b) => rang.indexOf(a.anlass) - rang.indexOf(b.anlass))
		.slice(0, anzahl)
		.map((idee) => ({ idee, anlass: anlassText(idee.anlass) }));
}

/** „heute“, „morgen“, „in 3 Tagen“, „in 2 Wochen“. */
export function inTagen(tag: string, heute: string): string {
	const n = Math.round(
		(Date.parse(`${tag}T12:00:00Z`) - Date.parse(`${heute}T12:00:00Z`)) / 86_400_000
	);
	if (n <= 0) return 'heute';
	if (n === 1) return 'morgen';
	return n < 14 ? `in ${n} Tagen` : `in ${mehrzahl(Math.floor(n / 7), 'Woche', 'Wochen')}`;
}
