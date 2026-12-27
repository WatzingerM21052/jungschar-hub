import { untrack } from 'svelte';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import type { ProtokollFilter } from '#lib/verwaltung/protokoll.ts';

type Stand = {
	kindId: string;
	personId: string;
	gruppeId: string;
	zeitraum: ProtokollFilter['zeitraum'];
	nurHeikle: boolean;
};
const zeitraeume: ProtokollFilter['zeitraum'][] = ['woche', 'monat', 'jahr'];

/** Die Filter aus dem Link. Gelesen wird nur einmal beim Öffnen. */
export function filterAusUrl(): Stand {
	const url = page.url.searchParams;
	const zeitraum = url.get('zeitraum') as Stand['zeitraum'];
	return {
		kindId: url.get('kind') ?? '',
		personId: url.get('person') ?? '',
		gruppeId: url.get('gruppe') ?? '',
		// Standard „1 Jahr“: Mit festen Startdaten wären 7 oder 30 Tage je nach Datum leer.
		zeitraum: zeitraeume.includes(zeitraum) ? zeitraum : 'jahr',
		nurHeikle: url.get('heikel') === '1'
	};
}

/**
 * Filter in die URL schreiben (ohne Navigation), damit Neuladen und Teilen passen.
 * Verglichen wird mit dem zuletzt selbst geschriebenen Stand, nicht mit
 * `page.url`, das nach einem Shallow-`goto` nicht verlässlich aktuell ist.
 */
export function filterInUrl(lesen: () => Stand): void {
	let geschrieben = page.url.search.slice(1);
	$effect(() => {
		const f = lesen();
		const suche = [
			f.kindId && `kind=${encodeURIComponent(f.kindId)}`,
			f.personId && `person=${encodeURIComponent(f.personId)}`,
			f.gruppeId && `gruppe=${encodeURIComponent(f.gruppeId)}`,
			f.zeitraum !== 'jahr' && `zeitraum=${f.zeitraum}`,
			f.nurHeikle && 'heikel=1'
		]
			.filter(Boolean)
			.join('&');
		untrack(() => {
			if (suche === geschrieben) return;
			geschrieben = suche;
			const ziel = `/leitung/verwaltung/protokoll${suche ? `?${suche}` : ''}${page.url.hash}`;
			try {
				goto(resolve(ziel as '/leitung/verwaltung/protokoll'), {
					replace: true,
					shallow: true
				}).catch(() => {});
			} catch {
				// Ohne Router (z. B. im Komponententest) bleibt die URL einfach, wie sie ist.
			}
		});
	});
}
