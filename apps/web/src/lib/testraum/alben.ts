/** Öffentliche Alben, auch ohne Konto (Entscheidung 0029). */
import { alsAlbumFoto, type FotoTeil, type ServerFoto } from './fotos';
import { holen } from './konto';
import { API } from './verbindung';

export type OffenesAlbum = {
	id: string;
	titel: string;
	/** JJJJ-MM-TT */
	tag: string;
	anzahl: number;
	/** Das erste Foto dient als Titelbild. */
	titelfoto: string;
};
export const offeneAlbenHolen = () => holen<{ alben: OffenesAlbum[] }>('/alben');
export const offeneFotosHolen = (album: string) =>
	holen<{ fotos: ServerFoto[] }>(`/alben/${encodeURIComponent(album)}`);
export const offeneAdresse = (id: string, groesse: FotoTeil) =>
	`${API}/api/alben/foto/${id}/${groesse}`;
export const alsOffenesFoto = (f: ServerFoto) => alsAlbumFoto(f, offeneAdresse);
