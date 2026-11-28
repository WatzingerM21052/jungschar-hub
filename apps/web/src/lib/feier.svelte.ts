import { ruhig } from '#lib/rueckmeldung.ts';

/**
 * Große Momente auf Seitenebene (User 28.11.: „Erfolgsmomente“): einmal kurz
 * Konfetti über der ganzen Seite, z. B. wenn der Minis-Plan veröffentlicht
 * ist oder ein Kind angemeldet wurde.
 *
 * Ausgelöst wird nur im Handler der Aktion, genau in dem Moment, in dem es
 * passiert – nie aus einem `$effect` oder abgeleiteten Wert, sonst würde
 * jeder Besuch einer schon „fertigen“ Seite feiern. Wer keine Bewegung
 * möchte, bekommt kein Konfetti (die Meldung sagt ohnehin, was passiert ist).
 */
export const feier = $state({ nr: 0 });

export function feiern(): void {
	if (ruhig()) return;
	feier.nr += 1;
}
