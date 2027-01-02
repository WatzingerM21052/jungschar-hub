/** Fotos in Alben und die Foto-Zustimmung am Server (Entscheidung 0029). */
import type { AlbumFoto } from '../demo/galerie';
import { holen, ruf } from './konto';
import { API } from './verbindung';

/** Wer auf dem Foto einzeln zu erkennen ist. `erlaubt`: Die Zustimmung gilt gerade. */
export type Markiert = { id: string; name: string; erlaubt: boolean };
export type ServerFoto = {
	id: string;
	breite: number;
	hoehe: number;
	text: string;
	/** Länge des Videos, 0 bei einem Foto. */
	sekunden?: number;
	/** Alles Weitere bekommt nur die Leitung. */
	frei?: boolean;
	/** Können es Familien gerade sehen? */
	sichtbar?: boolean;
	darfFreigeben?: boolean;
	kinder?: Markiert[];
};
export type FotoKind = Markiert & { anmerkung: string | null };

const anFotos = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'fotos');
export const fotosHolen = (album: string) =>
	holen<{ fotos: ServerFoto[] }>(`/fotos/album/${encodeURIComponent(album)}`);
export const fotoKinderHolen = () => holen<{ kinder: FotoKind[] }>('/fotos/kinder');
export const fotosFreigeben = (fotos: string[], frei: boolean) =>
	anFotos<{ anzahl: number }>('/freigeben', { fotos, frei });
export const fotoBearbeiten = (id: string, text: string, kinder: string[]) =>
	anFotos('/bearbeiten', { id, text, kinder });
export const fotosWeg = (fotos: string[], weg: boolean) => anFotos('/weg', { fotos, weg });
export const fotosSchalten = (an: boolean) => anFotos('/schalter', { an });

export type FotoTeil = 'klein' | 'gross' | 'film';
export const fotoAdresse = (id: string, groesse: FotoTeil) => `${API}/api/fotos/${id}/${groesse}`;
export const alsAlbumFoto = (f: ServerFoto, adresse = fotoAdresse): AlbumFoto => ({
	src: adresse(f.id, 'gross'),
	klein: adresse(f.id, 'klein'),
	breite: f.breite,
	hoehe: f.hoehe,
	...(f.text ? { text: f.text } : {}),
	...(f.sekunden ? { film: { src: adresse(f.id, 'film'), sekunden: f.sekunden } } : {})
});
