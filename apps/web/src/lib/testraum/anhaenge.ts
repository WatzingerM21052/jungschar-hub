/** Anhänge bei Ideen und Extra-Diensten (Entscheidung 0029). */
import { holen, ruf } from './konto';
import { API } from './verbindung';

export type AnhangOrt = 'spiele' | 'gruppenstunden' | 'spielgeschichten' | 'extras';
export type Anhang = {
	id: string;
	ziel: string;
	name: string;
	typ: 'application/pdf' | 'image/jpeg';
	groesse: number;
};
/** Ohne `ziel`: alle Anhänge der Sammlung, die das Konto sehen darf. */
export const anhaengeHolen = (sammlung: AnhangOrt, ziel?: string) =>
	holen<{ anhaenge: Anhang[] }>(
		`/anhaenge/liste/${sammlung}${ziel === undefined ? '' : `?ziel=${encodeURIComponent(ziel)}`}`
	);
export const anhangNennen = (id: string, name: string) => ruf('/name', { id, name }, 'anhaenge');
export const anhangWeg = (id: string, weg: boolean) => ruf('/weg', { id, weg }, 'anhaenge');
export const anhangAdresse = (id: string) => `${API}/api/anhaenge/datei/${id}`;
