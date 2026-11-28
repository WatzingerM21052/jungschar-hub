import { describe, expect, it } from 'vitest';
import { bmbFerienAdresse, ferienAbweichungen } from './bmbFerien';
import { schuljahrVon } from './ferien';

/*
 * Echter Abgleich mit dem BMB übers Netz: läuft nur mit
 * `npm run ferien:abgleich` (Modus „bmb“), nie in der normalen Testrunde.
 * Für das laufende und die zwei nächsten Schuljahre wird die Adresse mit der
 * jeweiligen Jahreszahl abgerufen; ist ein Jahr noch nicht veröffentlicht
 * (404), wird es übersprungen. Jede Abweichung zur Rechnung lässt den Test
 * scheitern und nennt sie: dann `ooeFerienImSchuljahr` bzw. die Ferien in
 * der App anpassen.
 */
const heute = new Date().toISOString().slice(0, 10);
const jahre = [0, 1, 2].map((n) => schuljahrVon(heute) + n);

describe.skipIf(import.meta.env.MODE !== 'bmb')('BMB-Abgleich übers Netz', () => {
	it.each(jahre)(
		'Schuljahr %i',
		async (jahr) => {
			const antwort = await fetch(bmbFerienAdresse(jahr));
			if (antwort.status === 404) {
				expect(antwort.status).toBe(404);
				console.info(`${jahr}/${jahr + 1}: beim BMB noch nicht veröffentlicht.`);
				return;
			}
			expect(antwort.ok, `HTTP ${antwort.status}`).toBe(true);
			expect(ferienAbweichungen(jahr, await antwort.text())).toEqual([]);
		},
		30_000
	);
});
