/** Galerie am Server (Entscheidung 0024). */
import type { AktionsMotiv } from '../aktionsMotive';
import type { AlbumDaten } from '../demo/galerie';
import type { EigenesBild } from '../eigenesBild';
import { holen, ruf } from './konto';

export type ServerAlbum = {
	id: string;
	titel: string;
	/** JJJJ-MM-TT */
	tag: string;
	/** „Öffentlich“ gibt es am Server erst mit echten Fotos. */
	sichtbarkeit: 'teilnehmende' | 'jungschar';
	aktion?: string;
	bild: AktionsMotiv | EigenesBild;
	/** Seit wann es das Album gibt, in Millisekunden. */
	erstellt: number;
	anzahl: number;
};
/** Nur Alben, die das Konto sehen darf. */
export type ServerGalerie = { leitung: boolean; alben: ServerAlbum[] };

const anGalerie = (pfad: string, daten: unknown) => ruf<unknown>(pfad, daten, 'galerie');
export const galerieHolen = () => holen<ServerGalerie>('/galerie');
export const albumSenden = (id: string, neu: boolean, d: AlbumDaten) =>
	anGalerie('/speichern', { ...d, aktion: d.aktion ?? null, id, neu });
/** `false` holt ein gelöschtes Album zurück. */
export const albumWegSenden = (id: string, weg: boolean) => anGalerie('/weg', { id, weg });
