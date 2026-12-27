/**
 * Archiv als eine Liste (Design-Runde 13.12., Zeitstrahl und Jahrbuch): Die
 * Einträge aller Bereiche in einer Form, neueste zuerst. Die Rechte kommen aus
 * den Listen je Bereich (`terminArchiv`, `aktionArchiv` …), hier wird nur
 * vereinheitlicht: Datum, Titel, eine Zeile darunter, Marken, Link oder Text.
 */
import { zeitraumText } from '#lib/aktionDatum.ts';
import type { ArchivBereich } from '../archiv';
import { formatTag, formatTagJahr } from '../format';
import { alben } from '../galerie.svelte';
import {
	aktionArchiv,
	albumImArchiv,
	fundArchiv,
	fundStand,
	infoArchiv,
	terminArchiv
} from './archiv.svelte';
import { gruppenMarke } from './gruppenNamen.svelte';

export type ArchivMarke = { text: string; art: 'warnung' | 'neutral' | 'gut' };

export type ArchivEintrag = {
	/** Eindeutig über alle Bereiche. */
	id: string;
	bereich: ArchivBereich;
	/** JJJJ-MM-TT, danach wird sortiert und nach Monaten gruppiert. */
	datum: string;
	titel: string;
	/** Eine leise Zeile darunter (Gruppe, Ort, wer). */
	unter: string;
	marken: ArchivMarke[];
	/** Führt zur Seite des Eintrags (Aktion, Album). */
	link?: { pfad: '/aktionen/[id]' | '/galerie/[id]'; id: string };
	/** Liegt noch im Fundbüro: Dort lässt es sich öffnen und austragen. */
	fund?: string;
	/** Längerer Text zum Aufklappen (Infos). */
	text?: string;
	/** Farbe des Albums, für das kleine Deckblatt. */
	farbe?: string;
};

const tag = (iso: string) => iso.slice(0, 10);

function termine(): ArchivEintrag[] {
	return terminArchiv().map((z, i) => ({
		id: `t-${z.termin.id}-${z.art}-${i}`,
		bereich: 'termine',
		datum: tag(z.termin.start),
		titel: z.termin.titel,
		unter: [gruppenMarke(z.termin.gruppe), z.termin.ort].filter(Boolean).join(' · '),
		marken: [
			...(z.art === 'abgesagt' ? [{ text: 'abgesagt', art: 'warnung' } as const] : []),
			...(z.art === 'geloescht' && z.vermerk
				? [
						{
							text: `gelöscht am ${formatTag(z.vermerk.am)} von ${z.vermerk.von}`,
							art: 'warnung'
						} as const
					]
				: []),
			...(z.anwesend !== undefined ? [{ text: `${z.anwesend} da`, art: 'neutral' } as const] : [])
		]
	}));
}

function aktionen(): ArchivEintrag[] {
	return aktionArchiv().map((z) => ({
		id: `a-${z.aktion.id}`,
		bereich: 'aktionen',
		datum: tag(z.ende),
		titel: z.aktion.titel,
		unter: [zeitraumText(z.aktion), z.aktion.ort].filter(Boolean).join(' · '),
		marken: z.dabei.length ? [{ text: `dabei: ${z.dabei.join(', ')}`, art: 'gut' }] : [],
		link: { pfad: '/aktionen/[id]', id: z.aktion.id }
	}));
}

function infos(): ArchivEintrag[] {
	return infoArchiv().map((z) => ({
		id: `i-${z.info.id}`,
		bereich: 'infos',
		datum: tag(z.info.zeit),
		titel: z.info.betreff,
		unter: `${gruppenMarke(z.info.gruppe)} · von ${z.info.von}`,
		marken: z.zurueckgezogen
			? [
					{
						text: `zurückgezogen am ${formatTag(z.zurueckgezogen.am)} von ${z.zurueckgezogen.von}`,
						art: 'warnung'
					}
				]
			: [],
		text: z.info.text
	}));
}

function galerie(): ArchivEintrag[] {
	return (alben() ?? []).filter(albumImArchiv).map((a) => ({
		id: `g-${a.id}`,
		bereich: 'galerie',
		datum: tag(a.veroeffentlicht),
		titel: a.titel,
		unter: a.anzahl ? `${a.datum} · ${a.anzahl} Fotos` : a.datum,
		marken: [],
		link: { pfad: '/galerie/[id]', id: a.id },
		farbe: a.farbe
	}));
}

function fundbuero(): ArchivEintrag[] {
	return fundArchiv().map((z) => ({
		id: `f-${z.stueck.id}-${z.am}`,
		bereich: 'fundbuero',
		datum: tag(z.am),
		titel: z.stueck.was,
		unter: [
			z.stueck.beschreibung,
			[`gefunden am ${formatTagJahr(z.stueck.gefunden)}`, z.stueck.wo].filter(Boolean).join(', ')
		]
			.filter(Boolean)
			.join(' · '),
		marken: [{ text: fundStand(z), art: z.art === 'noch-da' ? 'warnung' : 'gut' }],
		...(z.art === 'noch-da' ? { fund: z.stueck.id } : {})
	}));
}

const QUELLEN: Record<ArchivBereich, () => ArchivEintrag[]> = {
	termine,
	aktionen,
	infos,
	galerie,
	fundbuero
};

/** Alle Einträge der gewählten Bereiche, neueste zuerst. */
export function archivEintraege(bereiche: readonly ArchivBereich[]): ArchivEintrag[] {
	return bereiche
		.flatMap((b) => QUELLEN[b]())
		.sort((a, b) => b.datum.localeCompare(a.datum) || a.id.localeCompare(b.id));
}

/** Text, in dem gesucht wird. */
export const archivSuchtext = (e: ArchivEintrag): string =>
	[e.titel, e.unter, e.text, ...e.marken.map((m) => m.text), formatTag(e.datum)].join(' ');

/** „2026-10“ → „Oktober 2026“. */
const monat = new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' });
export const monatsName = (datum: string): string =>
	monat.format(Date.parse(`${datum.slice(0, 7)}-15T12:00`));

/** Einträge nach Monat gruppiert, Reihenfolge bleibt. */
export function nachMonaten<T extends { datum: string }>(
	eintraege: readonly T[]
): { monat: string; name: string; eintraege: T[] }[] {
	const gruppen: { monat: string; name: string; eintraege: T[] }[] = [];
	for (const e of eintraege) {
		const m = e.datum.slice(0, 7);
		const letzte = gruppen.at(-1);
		if (letzte?.monat === m) letzte.eintraege.push(e);
		else gruppen.push({ monat: m, name: monatsName(e.datum), eintraege: [e] });
	}
	return gruppen;
}
