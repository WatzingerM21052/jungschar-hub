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
import { suchBlock, suchWoerter, type Suchbar, type SuchBlock } from '../suche/treffer';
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
		gruppen &&
			hatGlRecht(person, 'anwesenheit') && {
				id: 'anwesenheit',
				gruppe: 'gruppe',
				titel: 'Anwesenheit eintragen',
				icon: 'user-check',
				pfad: '/leitung/gruppe',
				auch: 'Wer war da Teilnahme abhaken fehlt'
			},
		gruppen &&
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
			auch: 'Programm Ideenkiste Heimstunde Vorbereitung'
		},
		jungschar && {
			id: 'basteln',
			gruppe: 'planen',
			titel: 'Bastelideen',
			icon: 'palette',
			pfad: '/basteln',
			auch: 'Basteln Werken Malen Ideenkiste'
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

/** Kurze Namen für die Kacheln, wo der volle Titel zu lang ist. */
const KURZ: Record<string, string> = {
	anwesenheit: 'Anwesenheit',
	abzeichen: 'Abzeichen',
	aufnehmen: 'Neues Kind',
	'termin-neu': 'Neuer Termin',
	gruppenstunden: 'Stunden-Ideen',
	spiele: 'Spiele',
	rezepte: 'Rezepte',
	verwaltung: 'Verwaltung'
};
export function werkzeugKurz(w: Pick<Werkzeug, 'id' | 'titel'>): string {
	if (w.id === 'gruppen') return eigeneGruppen().length === 1 ? 'Gruppe' : 'Gruppen';
	return KURZ[w.id] ?? w.titel;
}

/** Womit der Leitungsraum ohne eigene Wahl anfängt: die ersten vier, die es für die Rolle gibt. */
export const kachelStandard = (): string[] => [
	'gruppen',
	'dienstplan',
	'anmeldungen',
	'verwaltung',
	'elternbriefe',
	'minis-liste',
	'termin-neu',
	'kalender'
];

const JE_BLOCK = 5;

/**
 * Suche „Was möchtest du tun?“: Direktes zuerst, dann Werkzeuge, dann Treffer
 * aus der Ideenkiste. Höchstens fünf je Block, damit die Liste kurz bleibt.
 */
export function werkzeugSuche(eingabe: string): SuchBlock[] {
	const woerter = suchWoerter(eingabe);
	if (woerter.length === 0) return [];
	const { direkt, werkzeuge: weitere } = suchbareWerkzeuge();
	return [
		suchBlock('Direkt erledigen', woerter, direkt, JE_BLOCK),
		suchBlock('Werkzeuge', woerter, weitere, JE_BLOCK),
		suchBlock(
			'Ideenkiste',
			woerter,
			weitere.some((w) => w.id === 'spiele') ? suchbareIdeen() : [],
			JE_BLOCK
		)
	].filter((b) => b.treffer.length > 0);
}

/** Alle Werkzeuge der Person, getrennt nach „legt gleich los“ und dem Rest. */
export function suchbareWerkzeuge(): { direkt: Suchbar[]; werkzeuge: Suchbar[] } {
	const alle = werkzeuge();
	const direkt = (w: Werkzeug) => !!w.nurSuche || !!w.dialog || w.pfad.includes('?neu');
	const alsSuchbar = (w: Werkzeug): Suchbar => ({
		id: w.id,
		titel: w.titel,
		unter: WERKZEUG_GRUPPEN.find((g) => g.id === w.gruppe)!.titel,
		icon: w.icon,
		pfad: w.pfad,
		auch: w.auch,
		...(w.dialog ? { dialog: w.dialog } : {})
	});
	return {
		direkt: alle.filter(direkt).map(alsSuchbar),
		werkzeuge: alle.filter((w) => !direkt(w)).map(alsSuchbar)
	};
}

/** Spiele, Gruppenstunden, Spielgeschichten und Rituale. */
export function suchbareIdeen(): Suchbar[] {
	const art = (
		weg: string,
		unter: string,
		icon: IconName,
		liste: readonly { id: string; titel: string }[]
	): Suchbar[] =>
		liste.map(({ id, titel }) => ({
			id: `${weg}-${id}`,
			titel,
			unter,
			icon,
			pfad: `/${weg}/${id}`,
			auch: unter
		}));
	return [
		...art('spiele', 'Spiel', 'spiele', demo.spiele),
		...art('gruppenstunden', 'Gruppenstunde', 'notebook-pen', demo.gruppenstunden),
		...art('spielgeschichten', 'Spielgeschichte', 'book-open', demo.spielgeschichten),
		...art('rituale', 'Ritual', 'flame', startRituale)
	];
}
