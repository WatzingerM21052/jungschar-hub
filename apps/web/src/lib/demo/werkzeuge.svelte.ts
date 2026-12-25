/**
 * Werkzeug-Verzeichnis des Leitungsraums (H9, 23.12.2026): eine Liste für die
 * vier Kacheln, die Seite „Alle Werkzeuge“ und die Suche „Was möchtest du
 * tun?“. Es enthält auch Aktionen ohne eigenen Menüpunkt (Packliste, neuer
 * Elternbrief). Gezeigt wird nur, was die Person darf. Liest den
 * Demo-Zustand, darum in einem `$derived` aufrufen.
 */
import { mitOffenemWeg } from '../echt/offen.svelte';
import type { IconName } from '../icons';
import {
	darfMinisFuehren,
	hatGlRecht,
	istVerwaltung,
	leitungsWerkzeuge
} from '../verwaltung/rechte';
import { eigeneGruppen, ich, sichtbareGruppen } from './auswahl.svelte';
import { lagerAktionen } from './lagerplanAktionen.svelte';
import { kistenGruppe } from './materialkiste.svelte';
import { startRituale } from './rituale';
import { geraet } from '../testraum/art';
import { demo } from './zustand.svelte';

export const WERKZEUG_GRUPPEN = [
	{ id: 'gruppe', titel: 'Gruppe & Kinder', icon: 'gruppen', ton: 'petrol' },
	{ id: 'planen', titel: 'Planen', icon: 'calendar-days', ton: 'ocker' },
	{ id: 'lager', titel: 'Aktionen & Lager', icon: 'clipboard-list', ton: 'gruen' },
	{ id: 'minis', titel: 'Minis', icon: 'minisplan', ton: 'gelb' },
	{ id: 'eltern', titel: 'Eltern', icon: 'mail', ton: 'petrol' },
	{ id: 'verwaltung', titel: 'Verwaltung', icon: 'folder-cog', ton: 'dunkel' }
] as const satisfies readonly { id: string; titel: string; icon: IconName; ton: WerkzeugTon }[];

export type WerkzeugTon = 'petrol' | 'ocker' | 'gruen' | 'gelb' | 'dunkel';
export type WerkzeugGruppe = (typeof WERKZEUG_GRUPPEN)[number]['id'];

export type Werkzeug = {
	id: string;
	gruppe: WerkzeugGruppe;
	titel: string;
	icon: IconName;
	pfad: string;
	/** Dialog, den der Leitungsraum selbst öffnet; anderswo gilt `pfad`. */
	dialog?: 'info' | 'kiste';
	/** Andere Wörter, unter denen man es sucht. */
	auch?: string;
	/** Legt etwas an oder führt mitten hinein: nur in der Suche unter „Direkt erledigen“. */
	nurSuche?: boolean;
};

/** Alles, was die angemeldete Person benutzen darf. */
export function werkzeuge(): Werkzeug[] {
	const person = demo.personen.some((p) => p.id === demo.ichId) ? ich() : null;
	if (!person) return [];
	const bereiche = leitungsWerkzeuge(person);
	const jungschar = bereiche.includes('gruppe');
	const planen = jungschar && hatGlRecht(person, 'planen') && sichtbareGruppen().length > 0;
	const gruppen = jungschar && sichtbareGruppen().length > 0;
	const minis = darfMinisFuehren(person);
	const verwaltung = istVerwaltung(person);
	const liste: (Werkzeug | false)[] = [
		// ---------- Gruppe & Kinder
		jungschar && {
			id: 'gruppen',
			gruppe: 'gruppe',
			titel: 'Gruppenübersicht',
			icon: 'gruppen',
			pfad: '/leitung/gruppe',
			auch: 'Kinder Stammblatt Telefonnummer Notfall Allergie Mitglieder Liste'
		},
		// Echte Konten: Anwesenheit und Abzeichen speichert der Server noch nicht.
		gruppen &&
			!geraet.echt &&
			hatGlRecht(person, 'anwesenheit') && {
				id: 'anwesenheit',
				gruppe: 'gruppe',
				titel: 'Anwesenheit eintragen',
				icon: 'user-check',
				pfad: '/leitung/gruppe',
				auch: 'Wer war da Teilnahme abhaken fehlt'
			},
		gruppen &&
			!geraet.echt &&
			hatGlRecht(person, 'abzeichen') && {
				id: 'abzeichen',
				gruppe: 'gruppe',
				titel: 'Abzeichen vergeben',
				icon: 'abzeichen' as IconName,
				pfad: '/leitung/gruppe#abzeichen',
				auch: 'Aufnäher Pass Auszeichnung Belohnung'
			},
		gruppen &&
			hatGlRecht(person, 'aufnehmen') && {
				id: 'aufnehmen',
				gruppe: 'gruppe',
				titel: 'Kind aufnehmen',
				icon: 'plus',
				pfad: '/leitung/gruppe#aufnehmen',
				auch: 'Neues Kind anmelden einladen Code hinzufügen'
			},
		!!kistenGruppe() &&
			jungschar && {
				id: 'materialkiste',
				gruppe: 'gruppe',
				titel: 'Materialkiste',
				icon: 'backpack',
				pfad: '/leitung?kiste',
				dialog: 'kiste',
				auch: 'Bastelmaterial Schrank Vorrat Schere Kleber'
			},
		// ---------- Planen
		{
			id: 'kalender',
			gruppe: 'planen',
			titel: 'Kalender',
			icon: 'calendar-days',
			pfad: '/kalender',
			auch: 'Termine Woche Monat'
		},
		(planen || minis) && {
			id: 'termin-neu',
			gruppe: 'planen',
			titel: planen ? 'Termin anlegen' : 'Gottesdienst anlegen',
			icon: 'calendar-plus',
			pfad: '/kalender?neu',
			auch: 'Neuer Termin Gruppenstunde eintragen erstellen Messe'
		},
		// Echte Konten: Der Server verschickt noch keine Infos.
		planen &&
			!geraet.echt && {
				id: 'info',
				gruppe: 'planen',
				titel: 'Info an die Gruppe',
				icon: 'megaphone',
				pfad: '/leitung?info',
				dialog: 'info',
				auch: 'Nachricht Mitteilung schreiben schicken Eltern informieren Rundmail'
			},
		jungschar && {
			id: 'gruppenstunden',
			gruppe: 'planen',
			titel: 'Gruppenstunden-Ideen',
			icon: 'notebook-pen',
			pfad: '/gruppenstunden',
			auch: 'Programm Ideenkiste Basteln Heimstunde Vorbereitung'
		},
		jungschar && {
			id: 'spiele',
			gruppe: 'planen',
			titel: 'Spielesammlung',
			icon: 'spiele',
			pfad: '/spiele',
			auch: 'Spiel drinnen draußen Kennenlernen Ideenkiste'
		},
		// ---------- Aktionen & Lager
		jungschar && {
			id: 'anmeldungen',
			gruppe: 'lager',
			titel: 'Anmeldungen',
			icon: 'clipboard-list',
			pfad: '/leitung/aktionen',
			auch: 'Teilnehmer Liste Ausflug Aktion Küche Allergien wer kommt mit'
		},
		jungschar && {
			id: 'rezepte',
			gruppe: 'lager',
			titel: 'Küche & Rezepte',
			icon: 'chef-hat',
			pfad: '/leitung/rezepte',
			auch: 'Kochen Essen Mahlzeit Sammlung'
		},
		jungschar &&
			hatGlRecht(person, 'planen') && {
				id: 'rezept-neu',
				gruppe: 'lager',
				titel: 'Rezept hinzufügen',
				icon: 'plus',
				pfad: '/leitung/rezepte?neu',
				auch: 'Neues Rezept anlegen Kochen',
				nurSuche: true
			},
		...(jungschar ? lagerAktionen() : []).flatMap((a): Werkzeug[] => {
			const orga = `/aktionen/${a.id}/organisation`;
			const lager = 'Lager Zeltlager Sommerlager Freizeit Ferien';
			return [
				{
					id: `programm-${a.id}`,
					gruppe: 'lager',
					titel: lagerAktionen().length > 1 ? `Lagerprogramm ${a.titel}` : 'Lagerprogramm',
					icon: 'calendar-clock',
					pfad: `/aktionen/${a.id}/programm`,
					auch: `${lager} Tagesablauf Tagesplan ${a.titel}`
				},
				{
					id: `orga-${a.id}`,
					gruppe: 'lager',
					titel:
						lagerAktionen().length > 1 ? `Lager-Organisation ${a.titel}` : 'Lager-Organisation',
					icon: 'list-checks',
					pfad: orga,
					auch: `${lager} Vorbereitung ${a.titel}`
				},
				...(
					[
						['essen', 'Speiseplan im Lager', 'utensils', 'Essen Mahlzeiten Menü Kochen'],
						['einkauf', 'Lager-Einkauf', 'list-ordered', 'Einkaufsliste einkaufen Lebensmittel'],
						['packliste', 'Packliste', 'backpack', 'Packen Gepäck Schlafsack mitnehmen'],
						['todos', 'Lager-To-dos', 'circle-check', 'Aufgaben Erledigen Vorbereitung'],
						['dienste', 'Lager-Dienste', 'users', 'Küchendienst Abwasch einteilen'],
						['kassa', 'Lager-Kassa', 'coins', 'Beleg Geld Rechnung Ausgaben Abrechnung Kasse']
					] as const
				).map(([bereich, titel, icon, auch]) => ({
					id: `orga-${bereich}-${a.id}`,
					gruppe: 'lager' as const,
					titel: lagerAktionen().length > 1 ? `${titel} · ${a.titel}` : titel,
					icon,
					pfad: `${orga}?bereich=${bereich}`,
					auch: `${lager} ${auch}`,
					nurSuche: true
				}))
			];
		}),
		// ---------- Minis
		minis && {
			id: 'dienstplan',
			gruppe: 'minis',
			titel: 'Dienstplan',
			icon: 'minisplan',
			pfad: '/leitung/minis',
			auch: 'Ministranten Einteilung Messe Gottesdienst Vertretung wer war da'
		},
		minis && {
			id: 'minis-liste',
			gruppe: 'minis',
			titel: 'Alle Minis',
			icon: 'users',
			pfad: '/leitung/minis?bereich=minis',
			auch: 'Ministranten Liste Gewand Größe Teams'
		},
		// ---------- Eltern
		jungschar && {
			id: 'elternbriefe',
			gruppe: 'eltern',
			titel: 'Elternbriefe',
			icon: 'mail',
			pfad: '/leitung/elternbriefe',
			auch: 'Brief Schreiben Vorlage Zettel'
		},
		planen && {
			id: 'elternbrief-neu',
			gruppe: 'eltern',
			titel: 'Elternbrief schreiben',
			icon: 'pen-line',
			pfad: '/leitung/elternbriefe?neu',
			auch: 'Neuer Brief erstellen anlegen',
			nurSuche: true
		},
		jungschar && {
			id: 'elternabende',
			gruppe: 'eltern',
			titel: 'Elternabende',
			icon: 'users-round',
			pfad: '/leitung/elternbriefe?ansicht=elternabende',
			auch: 'Treffen Tagesordnung Einladung'
		},
		planen && {
			id: 'elternabend-neu',
			gruppe: 'eltern',
			titel: 'Elternabend planen',
			icon: 'calendar-plus',
			pfad: '/leitung/elternbriefe?ansicht=elternabende&neu',
			auch: 'Neuer Elternabend anlegen',
			nurSuche: true
		},
		// ---------- Verwaltung
		verwaltung && {
			id: 'verwaltung',
			gruppe: 'verwaltung',
			titel: 'Personen & Gruppen',
			icon: 'folder-cog',
			pfad: '/leitung/verwaltung',
			auch: 'Verwaltung Leiter Rechte Gruppe anlegen'
		},
		verwaltung && {
			id: 'anfragen',
			gruppe: 'verwaltung',
			titel: 'Anfragen',
			icon: 'inbox',
			pfad: '/leitung/verwaltung#anfragen',
			auch: 'Löschantrag löschen auflösen Hinweise'
		},
		verwaltung && {
			id: 'protokoll',
			gruppe: 'verwaltung',
			titel: 'Protokoll',
			icon: 'history',
			pfad: '/leitung/verwaltung/protokoll',
			auch: 'Verlauf wer hat was geändert'
		}
	];
	return mitOffenemWeg(liste.filter((w): w is Werkzeug => !!w));
}

/** Die Kacheln im Leitungsraum: höchstens vier, je nach Rolle. */
export function werkzeugKacheln(): (Werkzeug & { kurz: string; ton: WerkzeugTon })[] {
	const wahl = [
		['gruppen', eigeneGruppen().length === 1 ? 'Gruppe' : 'Gruppen'],
		['dienstplan', 'Dienstplan'],
		['anmeldungen', 'Anmeldungen'],
		['verwaltung', 'Verwaltung'],
		['elternbriefe', 'Elternbriefe'],
		['minis-liste', 'Alle Minis'],
		['termin-neu', 'Neuer Termin'],
		['kalender', 'Kalender']
	] as const;
	const alle = werkzeuge();
	return wahl
		.flatMap(([id, kurz]) => {
			const w = alle.find((x) => x.id === id);
			return w ? [{ ...w, kurz, ton: WERKZEUG_GRUPPEN.find((g) => g.id === w.gruppe)!.ton }] : [];
		})
		.slice(0, 4);
}

export type SuchTreffer = {
	id: string;
	titel: string;
	unter: string;
	icon: IconName;
	pfad: string;
	dialog?: 'info' | 'kiste';
};
export type SuchBlock = { titel: string; treffer: SuchTreffer[] };

/** Klein, ohne Umlaute und Akzente: „Küche“ findet man auch mit „kuche“ oder „kueche“. */
const einfach = (s: string): string =>
	s
		.toLocaleLowerCase('de')
		.replaceAll('ä', 'ae')
		.replaceAll('ö', 'oe')
		.replaceAll('ü', 'ue')
		.replaceAll('ß', 'ss')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');

/** 0 = passt nicht; höher ist besser. Jedes gesuchte Wort muss vorkommen. */
function guete(woerter: string[], titel: string, auch: string): number {
	const t = einfach(titel);
	const a = einfach(auch);
	const anfang = (text: string, w: string) => text.split(/[^a-z0-9]+/).some((x) => x.startsWith(w));
	let summe = 0;
	for (const w of woerter) {
		if (t.startsWith(w)) summe += 4;
		else if (anfang(t, w)) summe += 3;
		else if (w.length > 2 && t.includes(w)) summe += 2;
		else if (anfang(a, w)) summe += 1;
		else return 0;
	}
	return summe;
}

const JE_BLOCK = 5;

/**
 * Suche „Was möchtest du tun?“: Direktes zuerst, dann Werkzeuge, dann Treffer
 * aus der Ideenkiste. Höchstens fünf je Block, damit die Liste kurz bleibt.
 */
export function werkzeugSuche(eingabe: string): SuchBlock[] {
	const woerter = einfach(eingabe).split(/\s+/).filter(Boolean);
	if (woerter.length === 0) return [];
	const beste = <T>(liste: readonly T[], wert: (x: T) => number): T[] =>
		liste
			.map((x) => ({ x, g: wert(x) }))
			.filter(({ g }) => g > 0)
			.sort((a, b) => b.g - a.g)
			.slice(0, JE_BLOCK)
			.map(({ x }) => x);
	const alle = werkzeuge();
	const direkt = (w: Werkzeug) => !!w.nurSuche || !!w.dialog || w.pfad.includes('?neu');
	const alsTreffer = (w: Werkzeug): SuchTreffer => ({
		id: w.id,
		titel: w.titel,
		unter: WERKZEUG_GRUPPEN.find((g) => g.id === w.gruppe)!.titel,
		icon: w.icon,
		pfad: w.pfad,
		...(w.dialog ? { dialog: w.dialog } : {})
	});
	const werkzeugTreffer = (liste: Werkzeug[]) =>
		beste(liste, (w) => guete(woerter, w.titel, w.auch ?? '')).map(alsTreffer);
	const ideen: SuchTreffer[] = alle.some((w) => w.id === 'spiele')
		? [
				...demo.spiele.map((s) => ({ art: 'Spiel', icon: 'spiele', weg: 'spiele', ...kern(s) })),
				...demo.gruppenstunden.map((s) => ({
					art: 'Gruppenstunde',
					icon: 'notebook-pen',
					weg: 'gruppenstunden',
					...kern(s)
				})),
				...demo.spielgeschichten.map((s) => ({
					art: 'Spielgeschichte',
					icon: 'book-open',
					weg: 'spielgeschichten',
					...kern(s)
				})),
				...startRituale.map((s) => ({ art: 'Ritual', icon: 'flame', weg: 'rituale', ...kern(s) }))
			].map((i) => ({
				id: `${i.weg}-${i.id}`,
				titel: i.titel,
				unter: i.art,
				icon: i.icon as IconName,
				pfad: `/${i.weg}/${i.id}`
			}))
		: [];
	return [
		{ titel: 'Direkt erledigen', treffer: werkzeugTreffer(alle.filter(direkt)) },
		{ titel: 'Werkzeuge', treffer: werkzeugTreffer(alle.filter((w) => !direkt(w))) },
		{ titel: 'Ideenkiste', treffer: beste(ideen, (i) => guete(woerter, i.titel, i.unter)) }
	].filter((b) => b.treffer.length > 0);
}

const kern = ({ id, titel }: { id: string; titel: string }) => ({ id, titel });
