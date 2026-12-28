/** Galerie am Server (Entscheidung 0024). */
import type { AktionsMotiv } from '../aktionsMotive';
import type { AlbumDaten, Sichtbarkeit } from '../demo/galerie';
import type { EigenesBild } from '../eigenesBild';
import { holen, ruf } from './konto';

export type ServerAlbum = {
	id: string;
	titel: string;
	/** JJJJ-MM-TT */
	tag: string;
	sichtbarkeit: Sichtbarkeit;
	aktion?: string;
	bild: AktionsMotiv | EigenesBild;
	/** Seit wann es das Album gibt, in Millisekunden. */
	erstellt: number;
	/** Für die Leitung alle, für Familien nur die, die sie sehen. */
	anzahl: number;
	/** Fotos, die dieses Konto freigeben kann. */
	offen?: number;
};
/** Nur Alben, die das Konto sehen darf. */
export type ServerGalerie = {
	leitung: boolean;
	/** Darf den Schalter „Fotos in Alben“ bedienen. */
	admin?: boolean;
	/** Steht der Schalter auf ein? */
	fotos?: boolean;
	alben: ServerAlbum[];
};

const anGalerie = (pfad: string, daten: unknown) => ruf<unknown>(pfad, daten, 'galerie');
export const galerieHolen = () => holen<ServerGalerie>('/galerie');
export const albumSenden = (id: string, neu: boolean, d: AlbumDaten) =>
	anGalerie('/speichern', { ...d, aktion: d.aktion ?? null, id, neu });
/** `false` holt ein gelöschtes Album zurück. */
export const albumWegSenden = (id: string, weg: boolean) => anGalerie('/weg', { id, weg });
