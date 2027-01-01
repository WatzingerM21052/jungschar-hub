/**
 * Suche im Kopf jeder Seite (Entscheidung 0030): Seiten, Termine, Aktionen,
 * Post, Alben und Ideen; für die Leitung dazu Kinder, Werkzeuge und Rezepte.
 * Sie fragt nur, was die Bereiche dem Konto ohnehin zeigen, und schickt das
 * Suchwort nirgends hin. Liest den Zustand, darum in einem `$derived` aufrufen.
 */
import { zeitraumText } from '../aktionDatum';
import { aktionArchiv, aktionVorbei, infoImArchiv } from '../demo/archiv.svelte';
import { alleAktionen } from '../demo/aktionenJetzt.svelte';
import { darfIchSehen, ich } from '../demo/auswahl.svelte';
import { kontoSicht, navRolle } from '../demo/bereich.svelte';
import { kinderDesKontos, termineFuer } from '../demo/familie.svelte';
import { gruppenName } from '../demo/gruppenNamen.svelte';
import { darfRezepteSehen } from '../demo/rezepteAktionen.svelte';
import { demoStichtag, type KalenderTermin } from '../demo/termine';
import { termineJetzt } from '../demo/termineJetzt.svelte';
import { suchbareIdeen, suchbareWerkzeuge } from '../demo/werkzeuge.svelte';
import { demo } from '../demo/zustand.svelte';
import { serverAktionen } from '../echt/aktionen.svelte';
import { fuehrtMinis } from '../echt/minis.svelte';
import { kontoVerwaltet, leitetGruppe, mitOffenemWeg, routeOffen } from '../echt/offen.svelte';
import { postBekannt } from '../echt/post.svelte';
import { formatTag, formatTagJahr, formatUhrzeit } from '../format';
import { alben } from '../galerie.svelte';
import { letzterTag, tagSchluessel } from '../kalender';
import { anzeigeNamen } from '../namen';
import { footerLinks, pcKategorien, profilMenue, type NavEintrag } from '../navigation';
import { sichtbareBriefe, sichtbareInfos } from '../post/meine.svelte';
import { geraet } from '../testraum/art';
import type { Bestand } from '../testraum/kinder';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { leitungsWerkzeuge } from '../verwaltung/rechte';
import { ohneAuch, suchBlock, suchWoerter, type SuchBlock, type Suchbar } from './treffer';

const JE_BLOCK = 4;

/** Leitet das Konto etwas? `demo.ichId` allein sagt das nicht, er steht auch bei Familien. */
const leitung = (): boolean => kontoSicht().leitung;

/** Lädt die Suche die Kinder vom Server? Nur für die Leitung im echten Konto. */
export const suchtKinderAmServer = (): boolean =>
	geraet.echt && (kontoVerwaltet() || leitetGruppe());

/** Andere Wörter, unter denen man eine Seite sucht. */
const AUCH: Readonly<Record<string, string>> = {
	'/': 'Startseite Übersicht',
	'/leitung': 'Startseite Übersicht',
	'/kalender': 'Termine Datum wann Monat Gruppenstunde Heimstunde',
	'/aktionen': 'Ausflug Lager Fest anmelden Anmeldung',
	'/minis': 'Ministranten Dienst Messe Gottesdienst Plan Vertretung',
	'/mehr/kinder':
		'Kind Stammblatt Notfallkarte Allergie Telefonnummer Fotos Einwilligung Erlaubnis',
	'/konto/kinder': 'Kind Notfallkarte Allergie Telefonnummer Fotos Einwilligung',
	'/mehr/infos': 'Nachrichten Post Briefe Infos',
	'/neuigkeiten': 'Nachrichten Post Briefe Infos',
	'/mehr/pass': 'Abzeichen Aufnäher',
	'/galerie': 'Fotos Bilder Album',
	'/spiele': 'Spiele Gruppenstunden Basteln Rituale',
	'/fundbuero': 'verloren vergessen gefunden Jacke',
	'/archiv': 'früher vergangen alt',
	'/profil': 'Name Konto',
	'/einstellungen': 'Dunkel Hell Theme Farben Schriftgröße Benachrichtigungen Design',
	'/anleitung': 'Hilfe wie geht erklären',
	'/hilfe': 'Notfall Ansprechperson Kontakt Kinderschutz Telefonnummer',
	'/feedback': 'Fehler melden Idee Nachricht Kontakt',
	'/konto': 'Passwort E-Mail Passkey ausloggen Geräte',
	'/datenschutz': 'Daten DSGVO'
};

/** Untertitel für Seiten, die im Menü keinen haben. */
const UNTER: Readonly<Record<string, string>> = {
	'/': 'Alles auf einen Blick',
	'/leitung': 'Alles auf einen Blick',
	'/kalender': 'Alle Termine',
	'/profil': 'Name und Bild',
	'/einstellungen': 'Aussehen, Schriftgröße und mehr',
	'/anleitung': 'So geht’s',
	'/hilfe': 'Ansprechpersonen und Antworten',
	'/feedback': 'Schreib uns',
	'/konto': 'E-Mail, Passwort und Geräte'
};

/** Alle Seiten aus Menü, Profilmenü und Fußzeile, jede nur einmal. */
function seiten(): Suchbar[] {
	const sicht = kontoSicht();
	const eintraege: (Pick<NavEintrag, 'label' | 'pfad' | 'icon'> & { hinweis?: string })[] = [
		...pcKategorien(
			navRolle(),
			!!sicht.elternKonto,
			sicht.leitung ? leitungsWerkzeuge(ich()) : []
		).flatMap((b) => (b.art === 'punkt' ? [b.eintrag] : b.eintraege)),
		...mitOffenemWeg([
			{
				label: 'Neuigkeiten',
				pfad: '/neuigkeiten',
				icon: 'megaphone' as const,
				hinweis: 'Infos, Briefe, Aktionen und Alben'
			}
		]),
		...(leitetGruppe()
			? [
					{
						label: 'Gruppen und Kinder',
						pfad: '/leitung/gruppe',
						icon: 'gruppen' as const,
						hinweis: 'Kinder, Anwesenheit, Abzeichen'
					}
				]
			: []),
		...(geraet.echt && fuehrtMinis()
			? [{ label: 'Minis-Dienstplan', pfad: '/leitung/minis', icon: 'minisplan' as const }]
			: []),
		...profilMenue(),
		...footerLinks.map((l) => ({ ...l, icon: 'info' as const }))
	];
	const nachPfad = new Map<string, Suchbar>();
	for (const e of eintraege) {
		// „Infos“ und „Neuigkeiten“ sind für Familien dieselbe Liste.
		if (e.pfad === '/neuigkeiten' && nachPfad.has('/mehr/infos')) continue;
		if (!nachPfad.has(e.pfad))
			nachPfad.set(e.pfad, {
				id: `seite-${e.pfad}`,
				titel: e.label,
				unter: e.hinweis || UNTER[e.pfad] || 'Seite',
				icon: e.icon,
				pfad: e.pfad,
				auch: `${e.hinweis ?? ''} ${AUCH[e.pfad] ?? ''}`
			});
	}
	return [...nachPfad.values()];
}

/** Kommende Termine. Von gleichnamigen (jede Woche Gruppenstunde) nur der nächste. */
function termine(heute: string): Suchbar[] {
	if (!routeOffen('/kalender')) return [];
	const naechste = new Map<string, KalenderTermin>();
	for (const t of termineFuer(termineJetzt(), demo.rolle, demo.kind)
		// Aktionen stehen selbst in der Liste.
		.filter((t) => !t.aktionId && letzterTag(t) >= heute)
		.sort((a, b) => a.start.localeCompare(b.start))) {
		const schluessel = `${t.titel}|${t.gruppe}`;
		if (!naechste.has(schluessel)) naechste.set(schluessel, t);
	}
	return [...naechste.values()].map((t) => ({
		id: `termin-${t.id}`,
		titel: t.titel,
		unter: [formatTag(t.start), !t.feiertag && t.start.length > 10 && formatUhrzeit(t.start), t.ort]
			.filter(Boolean)
			.join(' · '),
		icon: 'calendar-days',
		pfad: `/kalender?termin=${encodeURIComponent(t.id)}`,
		auch: `Termin ${t.ort} ${gruppenName(t.gruppe)}`
	}));
}

function aktionen(): Suchbar[] {
	if (!routeOffen('/aktionen/[id]')) return [];
	return [
		...alleAktionen().filter((a) => !aktionVorbei(a)),
		...aktionArchiv().map((z) => z.aktion)
	].map((a) => ({
		id: `aktion-${a.id}`,
		titel: a.titel,
		unter: `${aktionVorbei(a) ? 'Vergangene Aktion' : 'Aktion'} · ${zeitraumText(a)}`,
		icon: 'aktionen',
		pfad: `/aktionen/${a.id}`,
		auch: `Aktion ${a.ort} ${a.kurz}`
	}));
}

function post(): Suchbar[] {
	const infoWeg =
		!geraet.echt && demo.rolle === 'eltern' ? '/mehr/infos' : '/neuigkeiten?filter=infos';
	const neueste = <T extends { zeit: string }>(liste: readonly T[]) =>
		[...liste].sort((a, b) => b.zeit.localeCompare(a.zeit));
	return [
		...neueste(sichtbareInfos())
			// Ältere zeigt nur das Archiv.
			.filter((i) => !infoImArchiv(i.zeit))
			.map((i): Suchbar => ({
				id: `info-${i.id}`,
				titel: i.betreff,
				unter: `Info · ${formatTag(i.zeit)}`,
				icon: 'megaphone',
				pfad: `${infoWeg}#${encodeURIComponent(i.id)}`,
				auch: `Info ${i.text}`
			})),
		...neueste(sichtbareBriefe()).map((b): Suchbar => ({
			id: `brief-${b.id}`,
			titel: b.titel,
			unter: `Elternbrief · ${formatTagJahr(b.zeit)}`,
			icon: 'mail',
			pfad: `/neuigkeiten/brief/${b.id}`,
			auch: 'Elternbrief Brief'
		}))
	];
}

const fotos = (): Suchbar[] =>
	(alben() ?? []).map((a) => ({
		id: `album-${a.id}`,
		titel: a.titel,
		unter: `Album · ${a.datum}`,
		icon: 'galerie',
		pfad: `/galerie/${a.id}`,
		auch: 'Album Fotos Bilder'
	}));

/** Die eigenen Kinder, bei Jugendlichen man selbst. */
function eigene(): Suchbar[] {
	const icon = 'smile' as const;
	if (geraet.echt)
		return (kontoStand.wert?.kinder ?? []).map((k) => ({
			id: `eigenes-${k.id}`,
			titel: k.vorname,
			unter: 'Daten und Notfallkarte',
			icon,
			pfad: '/konto/kinder'
		}));
	return kinderDesKontos().map((k) => ({
		id: `eigenes-${k.id}`,
		titel: k.vorname,
		unter: navRolle() === 'jugend' ? 'Meine Daten' : 'Meine Kinder',
		icon,
		pfad: `/mehr/kinder/${k.id}`,
		auch: k.nachname
	}));
}

/** Kinder, die das Konto leitet. `bestand`: im echten Konto frisch vom Server. */
function gruppenKinder(bestand: Bestand | null, heute: string): Suchbar[] {
	const icon = 'gruppen' as const;
	if (geraet.echt) {
		const namen = new Map(bestand?.gruppen.map((g) => [g.id, g.name]));
		return (bestand?.kinder ?? [])
			.filter((k) => k.leitung && k.status === 'aktiv')
			.map((k) => {
				const gruppe = bestand?.gruppen.find((g) => g.leitung && k.gruppen.includes(g.id));
				return {
					id: `kind-${k.id}`,
					titel: `${k.vorname} ${k.nachname}`,
					unter: k.gruppen.map((g) => namen.get(g) ?? '').join(', ') || 'Ohne Gruppe',
					icon,
					// Nur Kennungen, nie ein Name in der Adresse.
					pfad: `/leitung/gruppe?gruppe=${encodeURIComponent(gruppe?.id ?? '-ohne')}&kind=${encodeURIComponent(k.id)}#kinder`,
					auch: k.rufname
				};
			});
	}
	if (!leitung() || !leitungsWerkzeuge(ich()).includes('gruppe')) return [];
	const kinder = demo.kinder.filter((k) => k.status === 'aktiv' && darfIchSehen(k, heute));
	// Den ganzen Nachnamen zeigt nur das Stammblatt.
	const namen = anzeigeNamen(kinder);
	return kinder.map((k) => ({
		id: `kind-${k.id}`,
		titel: namen.get(k.id) ?? k.vorname,
		unter: k.gruppen.map((g) => gruppenName(g)).join(', ') || 'Ohne Gruppe',
		icon,
		pfad: `/leitung/gruppe/${k.id}`,
		auch: k.nachname
	}));
}

const rezepte = (): Suchbar[] =>
	leitung() && darfRezepteSehen() && routeOffen('/leitung/rezepte/[id]')
		? demo.rezepte
				.filter((r) => !r.archiviert)
				.map((r) => ({
					id: `rezept-${r.id}`,
					titel: r.name,
					unter: 'Rezept',
					icon: 'chef-hat',
					pfad: `/leitung/rezepte/${r.id}`,
					auch: 'Rezept'
				}))
		: [];

/** Blöcke mit den besten Treffern zuerst, je höchstens vier Einträge. */
export function appSuche(eingabe: string, bestand: Bestand | null = null): SuchBlock[] {
	const woerter = suchWoerter(eingabe);
	if (woerter.length === 0) return [];
	const heute = demoStichtag(tagSchluessel(new Date()));
	const { direkt, werkzeuge } = leitung() ? suchbareWerkzeuge() : { direkt: [], werkzeuge: [] };
	// Führt ein Werkzeug auf dieselbe Seite wie ein Menüpunkt, genügt das Werkzeug.
	const wege = new Set(werkzeuge.map((w) => w.pfad));
	const alle: [string, Suchbar[]][] = [
		['Kinder', [...eigene(), ...gruppenKinder(bestand, heute)]],
		['Termine und Aktionen', [...aktionen(), ...termine(heute)]],
		['Infos und Briefe', post()],
		['Seiten', [...werkzeuge, ...seiten().filter((s) => !wege.has(s.pfad))]],
		['Direkt erledigen', direkt],
		['Fotos', fotos()],
		['Rezepte', rezepte()],
		['Ideenkiste', suchbareIdeen()]
	];
	// Die Ideenkiste hat zu fast jedem Wort etwas. Eigenes geht vor, wenn es im Titel passt.
	const rang = (b: SuchBlock & { guete: number }) =>
		b.titel === 'Ideenkiste' ? b.guete - 2 * woerter.length : b.guete;
	return alle
		.map(([titel, liste]) => suchBlock(titel, woerter, liste, JE_BLOCK))
		.filter((b) => b.gesamt > 0)
		.sort((a, b) => rang(b) - rang(a))
		.map(({ titel, treffer, gesamt }) => ({ titel, treffer, gesamt }));
}

/** Kennt die App schon alles? Sonst wäre „nichts gefunden“ zu viel behauptet. */
export const sucheVollstaendig = (): boolean =>
	!geraet.echt || (postBekannt() && alben() !== null && serverAktionen() !== null);

/** Vor dem Tippen: die Seiten, die man am ehesten sucht. */
export function oftGebraucht(): SuchBlock[] {
	const wahl = [
		'/kalender',
		'/leitung/gruppe',
		'/leitung/minis',
		'/mehr/kinder',
		'/konto/kinder',
		'/aktionen',
		'/mehr/infos',
		'/neuigkeiten',
		'/spiele',
		'/hilfe'
	];
	const alle = seiten();
	const treffer = wahl
		.flatMap((pfad) => alle.find((s) => s.pfad === pfad) ?? [])
		.slice(0, 6)
		.map(ohneAuch);
	return [{ titel: 'Oft gebraucht', treffer, gesamt: treffer.length }];
}
