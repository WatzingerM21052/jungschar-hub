/*
 * Filter am PC (User 23.12.): stehen offen da (Standard) oder klappen wie am
 * Handy hinter den Knopf „Filter“. Am Handy sind sie immer zum Aufklappen.
 * Gespeichert nur auf diesem Gerät.
 */
export const FILTER_SCHLUESSEL = 'jh.filter-zu';

function laden(): boolean {
	try {
		return localStorage.getItem(FILTER_SCHLUESSEL) === '1';
	} catch {
		return false;
	}
}

let zu = $state(laden());

/** Klappen die Filter auch am PC auf und zu? */
export function filterZu(): boolean {
	return zu;
}

export function filterZuSetzen(an: boolean): void {
	zu = an;
	try {
		if (an) localStorage.setItem(FILTER_SCHLUESSEL, '1');
		else localStorage.removeItem(FILTER_SCHLUESSEL);
	} catch {
		/* nur für die Sitzung */
	}
}
