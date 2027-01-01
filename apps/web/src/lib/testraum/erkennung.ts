/** Foto zum Erkennen am Server (Entscheidung 0037). */
import type { EchtesKind } from './kinder';
import { formularSenden, ruf } from './konto';
import { API } from './verbindung';

const rufe = (pfad: string, d: unknown) => ruf<{ ok: true }>(pfad, d, 'erkennung');

/** Nach jedem neuen Foto eine andere Adresse, sonst bliebe das alte stehen. */
export const erkennungsAdresse = (k: Pick<EchtesKind, 'id' | 'erkennungsfoto'>) =>
	k.erkennungsfoto
		? `${API}/api/erkennung/foto/${encodeURIComponent(k.id)}?v=${k.erkennungsfoto}`
		: undefined;
export const erkennungSchalten = (an: boolean) => rufe('/schalter', { an });
export const erkennungSetzen = (id: string, an: boolean) => rufe('/zustimmung', { id, an });
export const erkennungsfotoLoeschen = (id: string) => rufe('/loeschen', { id });
/** `bild`: JPEG als Daten-URL aus `fotoVerkleinern`. */
export function erkennungsfotoSenden(id: string, bild: string) {
	const bytes = Uint8Array.from(atob(bild.slice(bild.indexOf(',') + 1)), (z) => z.charCodeAt(0));
	const form = new FormData();
	form.set('bild', new Blob([bytes], { type: 'image/jpeg' }), 'bild.jpg');
	return formularSenden(`/erkennung/foto/${encodeURIComponent(id)}`, form);
}
