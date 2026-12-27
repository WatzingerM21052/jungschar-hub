/**
 * Neuigkeiten der Startseite (Rework P6, Spez. §3): automatisch die neuesten
 * passenden Inhalte aus drei Quellen, nie eine von Hand angepinnte Botschaft
 * (Brief §6.1). Reine Funktionen, `heute` kommt von außen.
 *
 * Datensparsam: nur Titel und ein Link auf den Inhalt, keine Gesundheitsdaten,
 * keine Nachnamen, kein Text der Info selbst.
 */
import { zeitraumText } from '#lib/aktionDatum.ts';
import { aktionsBild, albumBild } from './bilder';
import { anmeldeStatus, statusText, type AktionDetail } from './demo/aktionen';
import type { Album } from './demo/galerie';
import { gruppenName } from './demo/gruppenNamen.svelte';
import type { GruppenInfo } from './demo/infos';
import type { Rolle } from './demo/konten';
import { mehrzahl } from './format';
import type { IconName } from './icons';

export type NeuigkeitArt = 'info' | 'brief' | 'aktion' | 'album';

export type Neuigkeit = {
	/** Stabil, z. B. `info:i-1`, `aktion:lager-2027`, `album:erntedank`. */
	id: string;
	art: NeuigkeitArt;
	titel: string;
	unter: string;
	/** App-Pfad ohne Basis. */
	pfad: string;
	/** ISO-Zeitpunkt, seit wann es den Inhalt gibt. */
	zeit: string;
	/** Eigenes Bild (Pfad ohne Basis), z. B. das Motiv der Brief-Vorlage. */
	bild?: string;
};

/** Ältere Inhalte erscheinen nicht mehr, wie bei der Glocke. */
export const NEUIGKEIT_TAGE = 30;

export const neuigkeitIcon: Record<NeuigkeitArt, IconName> = {
	info: 'megaphone',
	brief: 'mail-open',
	aktion: 'aktionen',
	album: 'galerie'
};

/** Art in Worten, für Screenreader und die Liste aller Neuigkeiten. */
export const neuigkeitArtText: Record<NeuigkeitArt, string> = {
	info: 'Info der Leitung',
	brief: 'Elternbrief',
	aktion: 'Aktion',
	album: 'Galerie'
};

/**
 * Darf das Konto ein Album als Neuigkeit sehen? Die Leitung alle. Familien,
 * Jugendliche und Mitglieder nur Alben für alle Familien der Jungschar und
 * öffentliche: Wer bei einer Aktion dabei war, kennt die Testversion nicht,
 * darum bleiben Alben „Nur wer dabei war“ hier weg (im Zweifel die sicherere
 * Variante, Plan P6 E-P6-1; die Sichtbarkeit je Konto kommt mit Backend #38).
 */
export function albumAlsNeuigkeitErlaubt(
	album: Pick<Album, 'sichtbarkeit'>,
	rolle: Rolle
): boolean {
	return rolle === 'leitung' || album.sichtbarkeit !== 'teilnehmende';
}

/** Lokaler Tagesbeginn von `heute` plus `tage` als Zeitstempel. */
function tagBeginn(heute: string, tage = 0): number {
	const [j, m, t] = heute.split('-').map(Number);
	return new Date(j, m - 1, t + tage).getTime();
}

/**
 * Die Neuigkeiten eines Kontos, neueste zuerst (bei gleicher Zeit Infos vor
 * Aktionen vor Alben):
 * - **Infos** der Leitung für Eltern-Konten (wirkende Rolle `eltern`) an die
 *   Gruppen der eigenen Kinder; für die Leitung (Paket 4, 30.11.) die Infos an
 *   die Gruppen, die sie sieht (`leitungGruppen`), als „Info an …“.
 * - **Elternbriefe** (Block F1): schon passend gefiltert und mit gefülltem
 *   Betreff vom Aufrufer (`neuigkeitenJetzt`), weil das den Zustand braucht.
 * - **Aktionen** mit noch offener Anmeldung, ab ihrer Ausschreibung.
 * - **Alben** mit Fotos, die das Konto sehen darf (`albumAlsNeuigkeitErlaubt`).
 *
 * Nur Inhalte der letzten 30 Tage und nichts aus der Zukunft.
 */
export function neuigkeitenFuer(e: {
	rolle: Rolle;
	gruppen: readonly string[];
	/** Sichtbare Gruppen der Leitung; ohne Angabe bekommt die Leitung keine Infos. */
	leitungGruppen?: readonly string[];
	infos: readonly GruppenInfo[];
	/** Verschickte Elternbriefe, die das Konto sieht (Block F1). */
	briefe?: readonly { id: string; titel: string; unter: string; zeit: string; bild?: string }[];
	aktionen: readonly AktionDetail[];
	alben: readonly Album[];
	heute: string;
}): Neuigkeit[] {
	const ab = tagBeginn(e.heute, -NEUIGKEIT_TAGE);
	const vor = tagBeginn(e.heute, 1);

	const infos: Neuigkeit[] =
		e.rolle === 'eltern'
			? e.infos
					.filter((i) => e.gruppen.includes(i.gruppe))
					.map((i) => ({
						id: `info:${i.id}`,
						art: 'info',
						titel: i.betreff,
						unter: `Info der ${gruppenName(i.gruppe)}`,
						pfad: `/mehr/infos#${i.id}`,
						zeit: i.zeit
					}))
			: e.rolle === 'leitung' && e.leitungGruppen?.length
				? e.infos
						.filter((i) => e.leitungGruppen!.includes(i.gruppe))
						.map((i) => ({
							id: `info:${i.id}`,
							art: 'info',
							titel: i.betreff,
							unter: `Info an die ${gruppenName(i.gruppe)} · von ${i.von}`,
							pfad: `/neuigkeiten?filter=infos#${i.id}`,
							zeit: i.zeit
						}))
				: [];

	const briefe: Neuigkeit[] = (e.briefe ?? []).map((b) => ({
		id: `brief:${b.id}`,
		art: 'brief',
		titel: b.titel,
		unter: b.unter,
		pfad: `/neuigkeiten/brief/${b.id}`,
		zeit: b.zeit,
		...(b.bild ? { bild: b.bild } : {})
	}));

	const aktionen: Neuigkeit[] = e.aktionen
		.filter((a) => anmeldeStatus(a, e.heute) !== 'geschlossen')
		.map((a) => ({
			id: `aktion:${a.id}`,
			art: 'aktion',
			titel: a.titel,
			unter: `${zeitraumText(a)} · ${statusText[anmeldeStatus(a, e.heute)]}`,
			pfad: `/aktionen/${a.id}`,
			zeit: a.ausgeschrieben,
			bild: aktionsBild(a.motiv)
		}));

	const alben: Neuigkeit[] = e.alben
		.filter((a) => a.anzahl > 0 && albumAlsNeuigkeitErlaubt(a, e.rolle))
		.map((a) => ({
			id: `album:${a.id}`,
			art: 'album',
			titel: `Neues Album: ${a.titel}`,
			unter: mehrzahl(a.anzahl, 'Foto', 'Fotos'),
			pfad: '/galerie',
			zeit: a.veroeffentlicht,
			bild: albumBild(a)
		}));

	return [...infos, ...briefe, ...aktionen, ...alben]
		.map((n, i) => ({ n, i, t: Date.parse(n.zeit) }))
		.filter(({ t }) => t >= ab && t < vor)
		.sort((a, b) => b.t - a.t || a.i - b.i)
		.map(({ n }) => n);
}
