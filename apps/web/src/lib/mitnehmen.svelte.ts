/*
 * Lagermodus ohne Netz (Entscheidung 0051): Was zu einer Aktion gehört und
 * niemanden persönlich betrifft, liegt auf Wunsch am Gerät. Nie dabei sind
 * Namen, Anmeldungen, Telefonnummern, Küche und Notfallkarten. Beim Ausloggen
 * und am Tag nach der Aktion verschwindet alles.
 */
import { uhrzeitText, zeitraumText } from './aktionDatum';
import type { AktionDetail } from './demo/aktionen';
import { ablaufAm, blockAm, punktInfo, zeitfenster, type Lagerplan } from './demo/lagerplan';
import { lagerSammlung } from './demo/lagerplanAktionen.svelte';
import { formatTag } from './format';
import { tagSchluessel } from './kalender';
import { MITGENOMMEN } from './testraum/art';

const MITNEHMEN_SCHLUESSEL = MITGENOMMEN;

type Punkt = {
	zeit: string;
	was: string;
	titel?: string;
	text?: string;
	material?: string;
	regen?: string;
};
export type Mitgenommen = {
	id: string;
	titel: string;
	wann: string;
	uhrzeit: string;
	wo: string;
	/** Letzter Tag, danach wird es gelöscht. */
	bis: string;
	/** Gespeichert am (ISO-Zeit). */
	am: string;
	ablauf: { wann: string; was: string }[];
	mitbringen: string[];
	tage: { tag: string; punkte: Punkt[] }[];
};

/** Nur ausgewählte Felder: Kommt an der Aktion etwas dazu, wandert es nicht von selbst mit. */
export function einpacken(a: AktionDetail, plan: Lagerplan | undefined, jetzt: Date): Mitgenommen {
	const s = plan ? lagerSammlung() : undefined;
	return {
		id: a.id,
		titel: a.titel,
		wann: zeitraumText(a),
		uhrzeit: uhrzeitText(a),
		wo: a.ort,
		bis: a.ende.slice(0, 10),
		am: jetzt.toISOString(),
		ablauf: a.ablauf.map(({ wann, was }) => ({ wann, was })),
		mitbringen: a.mitbringen.filter((d, i, alle) => alle.indexOf(d) === i),
		tage:
			plan && s
				? plan.tage.map((t) => {
						const ablauf = ablaufAm(plan, t);
						return {
							tag: `${formatTag(`${t.datum}T12:00`)}${t.titel ? `: ${t.titel}` : ''}`,
							punkte: ablauf.map((z): Punkt => {
								if (z.art === 'fix') return { zeit: z.zeit, was: z.text };
								const b = blockAm(t, z.id);
								const zeit = zeitfenster(ablauf, z.id).von;
								if (!b.punkt) return { zeit, was: z.text };
								const info = punktInfo(b.punkt, s);
								return {
									zeit,
									was: z.text,
									titel: info.titel,
									text: info.text || undefined,
									material: info.material.map((m) => m.text).join(', ') || undefined,
									regen: b.planB ? punktInfo(b.planB, s).titel : undefined
								};
							})
						};
					})
				: []
	};
}

function lesen(): Mitgenommen[] {
	try {
		const x: unknown = JSON.parse(localStorage.getItem(MITNEHMEN_SCHLUESSEL) ?? '[]');
		return Array.isArray(x) ? (x as Mitgenommen[]).filter((m) => m?.id && m.bis) : [];
	} catch {
		return [];
	}
}
const stand = $state({ liste: lesen() });

function schreiben(liste: Mitgenommen[]): boolean {
	try {
		if (liste.length) localStorage.setItem(MITNEHMEN_SCHLUESSEL, JSON.stringify(liste));
		else localStorage.removeItem(MITNEHMEN_SCHLUESSEL);
	} catch {
		return false;
	}
	stand.liste = liste;
	return true;
}

/** Was am Gerät liegt. Liest den Zustand, darum in `$derived`. */
export const mitgenommen = (): readonly Mitgenommen[] => stand.liste;
export const istMitgenommen = (id: string): boolean => stand.liste.some((m) => m.id === id);

/** `false`, wenn am Gerät kein Platz ist. */
export const mitnehmen = (m: Mitgenommen): boolean =>
	schreiben(
		[...stand.liste.filter((x) => x.id !== m.id), m].sort((a, b) => a.bis.localeCompare(b.bis))
	);
export const auspacken = (id: string): boolean => schreiben(stand.liste.filter((m) => m.id !== id));
export const allesAuspacken = (): boolean => schreiben([]);

/** Beim Start: Aktionen von gestern und früher weg. */
export function altesAuspacken(jetzt: Date): void {
	const heute = tagSchluessel(jetzt);
	if (stand.liste.some((m) => m.bis < heute)) schreiben(stand.liste.filter((m) => m.bis >= heute));
}
/** Nur für Tests: den Speicher neu lesen. */
export function mitnehmenNeuLesen(): void {
	stand.liste = lesen();
}
