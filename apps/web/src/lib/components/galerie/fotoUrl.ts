import { asset } from '$app/paths';

/**
 * Adresse eines Album-Fotos: Platzhalter liegen unter `static/` (über
 * `asset()`), echte Fotos kommen vom Server.
 */
export function fotoUrl(src: string): string {
	return /^(https?:|blob:|data:|\/)/.test(src) ? src : asset(src as Parameters<typeof asset>[0]);
}
