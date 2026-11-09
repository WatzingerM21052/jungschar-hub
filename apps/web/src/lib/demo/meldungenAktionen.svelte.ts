/**
 * Glocke (Rework P5, Spez. §4): Meldungen des angemeldeten Benutzerkontos
 * lesen und als gelesen markieren. Gespeicherte Meldungen (Neues) kommen aus
 * `demo.meldungen`, Aufgaben und Infos werden aus demselben Zustand
 * abgeleitet wie „Bitte erledigen“ (`aufgabenJetzt.svelte.ts`): Erledigtes
 * verschwindet von selbst. Liest den Demo-Zustand, darum im `$derived`.
 *
 * `melden`, `meldungenEntfernen` und die Empfänger-Helfer stehen in
 * `zustand.svelte.ts` (die Aktionen dort melden, ohne Kreisimport) und
 * werden hier mit angeboten.
 */
import { infoAufgaben } from '../aufgaben';
import { tagSchluessel } from '../kalender';
import { aufgabeAlsMeldung, zusammenfuehren, type Meldung, type MeldungsArt } from '../meldungen';
import { leitungsraumAufgaben, startAufgaben } from './aufgabenJetzt.svelte';
import { navRolle } from './bereich.svelte';
import { eigeneKinder } from './familie.svelte';
import { gruppenName } from './gruppenNamen.svelte';
import { demo, demoJetzt, gelesenMerken, meineKennung, meineKennungen } from './zustand.svelte';

export {
	familienKennungenDerGruppe,
	kennungenFuerTermin,
	melden,
	meldungenEntfernen
} from './zustand.svelte';

/** Aufgaben-Pfade, die Anfragen sind (Verwaltung, Aufnehmen in die Gruppe). */
const istAnfrage = (pfad: string) =>
	pfad.startsWith('/leitung/verwaltung') || pfad === '/leitung/gruppe#aufnehmen';

/**
 * Abgeleitete Meldungen der wirkenden Rolle (`navRolle()`). Leitung: die
 * Leitungsraum-Aufgaben. Sonst: die Infos der eigenen Gruppen (auch
 * gelesene, damit sie als gelesen stehen bleiben; ID `info:<infoId>` wie auf
 * der Infos-Seite, Zeit = Sendezeit), Mini-Dienste als Art Minis und die
 * übrigen Aufgaben der Startseite. Aufgaben gelten ab Tagesbeginn.
 */
function abgeleitet(jetzt: Date): Meldung[] {
	const heute = tagSchluessel(jetzt);
	const ab = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate()).toISOString();
	if (navRolle() === 'leitung')
		return leitungsraumAufgaben(heute).map((a) =>
			aufgabeAlsMeldung(a, istAnfrage(a.pfad) ? 'anfrage' : 'aufgabe', ab)
		);

	// Wie `startAufgaben`: Jugendliche und Mitglieder bekommen keine Infos.
	const gruppen = demo.rolle === 'jugend' ? [] : eigeneKinder().flatMap((k) => k.gruppen);
	const infos: Meldung[] = infoAufgaben(demo.infos, gruppen, []).map((a) => {
		const info = demo.infos.find((i) => `info:${i.id}` === a.id)!;
		return {
			id: a.id,
			art: 'info',
			text: `Neue Info der ${gruppenName(info.gruppe)}: ${info.betreff}`,
			pfad: a.pfad,
			zeit: info.zeit
		};
	});
	const aufgaben = startAufgaben(heute)
		.filter((a) => !a.id.startsWith('info:'))
		.map((a) => {
			const art: MeldungsArt = a.id.startsWith('dienst:') ? 'minis' : 'aufgabe';
			return aufgabeAlsMeldung(a, art, ab);
		});
	return [...infos, ...aufgaben];
}

/** Alle Meldungen des angemeldeten Benutzerkontos, neueste zuerst, höchstens 30 Tage alt. */
export function meineMeldungen(jetzt: Date = demoJetzt()): Meldung[] {
	return zusammenfuehren(demo.meldungen, abgeleitet(jetzt), meineKennungen(), jetzt);
}

/** Gelesene Meldungs-IDs des angemeldeten Benutzerkontos. */
export function gelesenListe(): string[] {
	return demo.gelesenJe[meineKennung()] ?? [];
}

/** Eine Meldung als gelesen markieren (bei `info:<id>` gilt die Info auch auf der Infos-Seite). */
export function meldungGelesen(id: string): void {
	gelesenMerken([id]);
}

/** Alle gerade sichtbaren Meldungen als gelesen markieren. */
export function alleGelesen(): void {
	gelesenMerken(meineMeldungen().map((m) => m.id));
}
