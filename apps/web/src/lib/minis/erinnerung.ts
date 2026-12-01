/**
 * Erinnerungen an die Dienste der Minis (Rework P9e, Spez. §2): die heute
 * gültigen Meldungen für die Glocke. Reine Funktion, `jetzt` kommt von außen.
 * In den Texten stehen keine Namen (E-P9e-6).
 */
import { wochenZeitraumLang } from '../demo/minis';
import type { Meldung } from '../meldungen';
import { tagPlus } from './dienstwochen';
import { eigeneDienste, eigeneWochen, uhrzeit, type DranEingabe } from './dran';

export type MinisErinnerungEinstellung = {
	wocheVorher: boolean;
	vortag: boolean;
};

/** Beginn eines lokalen Kalendertags als ISO-Zeitpunkt. */
const tagesBeginn = (tag: string): string => new Date(`${tag}T00:00`).toISOString();

export function minisErinnerungen(
	e: DranEingabe & { einstellung: MinisErinnerungEinstellung }
): Meldung[] {
	const heute = e.jetzt.slice(0, 10);
	const liste: Meldung[] = [];
	if (!e.miniIds.length) return liste;

	// Eine Woche vorher: vom Sonntag 7 Tage vor Beginn bis zum Samstag davor.
	if (e.einstellung.wocheVorher)
		for (const w of eigeneWochen(e.wochen, e.miniIds)) {
			const ab = tagPlus(w.beginn, -7);
			if (ab <= heute && heute < w.beginn)
				liste.push({
					id: `minis-woche:${w.beginn}`,
					art: 'minis',
					text: `Nächste Woche: Dienstwoche der Minis (${wochenZeitraumLang(w.beginn)})`,
					pfad: '/minis',
					zeit: tagesBeginn(ab)
				});
		}

	// Am Vortag: den ganzen Kalendertag vor dem Gottesdienst.
	if (e.einstellung.vortag) {
		const morgen = tagPlus(heute, 1);
		for (const { gottesdienst: g } of eigeneDienste(e))
			if (g.start.slice(0, 10) === morgen)
				liste.push({
					id: `minis-vortag:${g.id}`,
					art: 'minis',
					text: `Morgen ${uhrzeit(g.start)}: Ministrieren · ${g.titel}, ${g.ort}`,
					pfad: '/minis',
					zeit: tagesBeginn(heute)
				});
	}
	return liste;
}

/**
 * F3 (#146): ein Termin außerhalb des Plans, zu dem ein eigenes Kind kommt
 * (bestätigter Extra-Dienst, Probe mit „Kommt“). `was` ist schon ohne Namen.
 */
export type VortagTermin = { id: string; start: string; was: string; ort: string };

/**
 * F3: „Morgen …“ am Vortag auch für Extra-Dienste und Proben, wie bei den
 * Gottesdiensten an der Einstellung „Am Vortag“. Eine Meldung je Termin,
 * auch bei Geschwistern.
 */
export function vortagErinnerungen(
	termine: readonly VortagTermin[],
	jetzt: string,
	einstellung: MinisErinnerungEinstellung
): Meldung[] {
	if (!einstellung.vortag) return [];
	const heute = jetzt.slice(0, 10);
	const morgen = tagPlus(heute, 1);
	return termine
		.filter((t) => t.start.slice(0, 10) === morgen)
		.map((t) => ({
			id: `minis-vortag-termin:${t.id}`,
			art: 'minis',
			text: `Morgen ${uhrzeit(t.start)}: ${t.was}, ${t.ort}`,
			pfad: '/minis',
			zeit: tagesBeginn(heute)
		}));
}
