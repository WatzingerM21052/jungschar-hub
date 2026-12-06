/**
 * Datum einer Dienstwoche als Text für die Plan-Formen „Wochenband“ und
 * „Messbuch“ (Minis-Plan Entwurf A und C, User 5.12.). Eingaben JJJJ-MM-TT.
 *
 *   2026-11-29 bis 2026-12-05 → monat „NOV / DEZ“, tage „29.–5.“,
 *                                lang „29. November – 5. Dezember“
 *   2026-12-06 bis 2026-12-12 → monat „DEZEMBER“, tage „6.–12.“,
 *                                lang „6. – 12. Dezember“
 */
const MONATE = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];

export type WochenDatum = { monat: string; tage: string; lang: string };

export function wochenDatum(von: string, bis: string): WochenDatum {
	const mv = Number(von.slice(5, 7)) - 1;
	const mb = Number(bis.slice(5, 7)) - 1;
	const tv = Number(von.slice(8, 10));
	const tb = Number(bis.slice(8, 10));
	const gleich = mv === mb;
	return {
		monat: gleich
			? MONATE[mv].toUpperCase()
			: `${MONATE[mv].slice(0, 3).toUpperCase()} / ${MONATE[mb].slice(0, 3).toUpperCase()}`,
		tage: `${tv}.–${tb}.`,
		lang: gleich ? `${tv}. – ${tb}. ${MONATE[mb]}` : `${tv}. ${MONATE[mv]} – ${tb}. ${MONATE[mb]}`
	};
}
