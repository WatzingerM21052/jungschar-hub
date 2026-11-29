import { asset } from '$app/paths';

/**
 * Adresse eines Album-Fotos: Platzhalter liegen unter `static/` (über
 * `asset()`), echte Fotos kommen später als volle URL vom Backend (#38).
 */
export function fotoUrl(src: string): string {
	return /^(https?:|blob:|data:|\/)/.test(src) ? src : asset(src as Parameters<typeof asset>[0]);
}
