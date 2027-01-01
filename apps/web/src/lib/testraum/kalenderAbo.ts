import { holen, ruf } from './konto';

/** Kalender-Abo am Server (Entscheidung 0048). */
export type AboStand = {
	aktiv: boolean;
	/** Wann zuletzt ein Kalender nachgesehen hat, in Millisekunden. */
	abgerufen?: number | null;
	/** Fehlt, wenn man sich dafür mit Passkey oder Code einloggen muss. */
	code?: string;
};
export const aboHolen = () => holen<AboStand>('/kalender-abo');
export const aboNeu = () => ruf<AboStand>('/neu', {}, 'kalender-abo');
export const aboBeenden = () => ruf<AboStand>('/beenden', {}, 'kalender-abo');

/** Die Adressen für die Kalender-Programme. */
export function aboLinks(ursprung: string, code: string) {
	const https = `${ursprung}/api/kalender-abo/datei/${code}.ics`;
	const webcal = https.replace(/^https?:/, 'webcal:');
	return {
		https,
		webcal,
		google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`
	};
}
