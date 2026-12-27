import {
	albumTagText,
	sichtbarkeiten,
	type Album,
	type AlbumDaten,
	type Sichtbarkeit
} from './demo/galerie';
import {
	albenVerwaltbar,
	albumLoeschen,
	albumSichtbarkeit,
	albumSpeichern,
	demo,
	type Umkehr
} from './demo/zustand.svelte';
import { galerieLaden, serverGalerie } from './echt/galerie.svelte';
import { melden } from './meldung.svelte';
import { albumAlsNeuigkeitErlaubt } from './neuigkeiten';
import { geraet } from './testraum/art';
import { albumSenden, albumWegSenden, type ServerAlbum } from './testraum/galerie';
import { fehlerText, type Antwort } from './testraum/konto';

/*
 * Die Galerie für die Oberfläche: dieselben Aufrufe für Testversion und echtes
 * Konto (Entscheidung 0024). Welche Alben ein echtes Konto sieht, entscheidet
 * allein der Server.
 */
/** `fehler`: Text für den Dialog. Sonst hat es geklappt, meist mit „Rückgängig“. */
export type Erledigt = { fehler: string } | { fehler?: undefined; umkehr?: () => unknown };

const NICHT_DA = 'Das hat nicht geklappt. Vielleicht gibt es das Album nicht mehr.';

const vomServer = ({ erstellt, ...a }: ServerAlbum): Album => ({
	...a,
	datum: albumTagText(a.tag),
	farbe: '#007883',
	veroeffentlicht: new Date(erstellt).toISOString()
});

/** Alle Alben, die das Konto sehen darf. `null`: noch nicht geladen. */
export const alben = (): Album[] | null =>
	geraet.echt
		? (serverGalerie()?.alben.map(vomServer) ?? null)
		: demo.alben.filter((a) => albumAlsNeuigkeitErlaubt(a, demo.rolle));

/** Darf das Konto Alben anlegen und ändern? */
export const galerieLeitung = (): boolean =>
	geraet.echt ? !!serverGalerie()?.leitung : albenVerwaltbar();

/** „Öffentlich“ gibt es im echten Konto erst mit echten Fotos. */
export const waehlbareStufen = () =>
	sichtbarkeiten.filter((s) => !geraet.echt || s.id !== 'oeffentlich');
/** Am Server ist nur über die Aktion bekannt, wer dabei war. */
export const brauchtAktion = (stufe: Sichtbarkeit, aktion?: string): boolean =>
	geraet.echt && stufe === 'teilnehmende' && !aktion;

/** Danach gilt immer die Liste vom Server, auch nach einem Fehler. */
async function amServer(e: Promise<Antwort<unknown>>): Promise<string | undefined> {
	const antwort = await e;
	await galerieLaden();
	if (antwort.art === 'ok') return undefined;
	return antwort.art === 'nicht-gefunden' ? NICHT_DA : fehlerText(antwort);
}
async function erledigen(
	hin: () => Promise<Antwort<unknown>>,
	her: () => Promise<Antwort<unknown>>
): Promise<Erledigt> {
	const fehler = await amServer(hin());
	if (fehler) return { fehler };
	return {
		umkehr: async () => {
			const nein = await amServer(her());
			if (nein) melden(nein);
		}
	};
}
const vonDemo = (umkehr: Umkehr | null): Erledigt => (umkehr ? { umkehr } : { fehler: NICHT_DA });

/** Was die Leitung an einem Album ändern kann. */
export const albumDaten = (a: Album): AlbumDaten => ({
	titel: a.titel,
	tag: a.tag ?? a.veroeffentlicht.slice(0, 10),
	sichtbarkeit: a.sichtbarkeit,
	aktion: a.aktion,
	bild: a.bild
});

/** `neueId`: bleibt bei einem zweiten Versuch gleich, damit nichts doppelt entsteht. */
export async function anlegen(daten: AlbumDaten, neueId: string): Promise<Erledigt> {
	if (!geraet.echt) return vonDemo(albumSpeichern(daten));
	const fehler = await amServer(albumSenden(neueId, true, daten));
	return fehler ? { fehler } : {};
}

export const aendern = async (album: Album, daten: AlbumDaten): Promise<Erledigt> => {
	const vorher = albumDaten(album);
	return geraet.echt
		? erledigen(
				() => albumSenden(album.id, false, daten),
				() => albumSenden(album.id, false, vorher)
			)
		: vonDemo(albumSpeichern(daten, album.id));
};

export const sichtbarkeitSetzen = async (album: Album, stufe: Sichtbarkeit): Promise<Erledigt> =>
	geraet.echt
		? aendern(album, { ...albumDaten(album), sichtbarkeit: stufe })
		: vonDemo(albumSichtbarkeit(album.id, stufe));

export const loeschen = async (id: string): Promise<Erledigt> =>
	geraet.echt
		? erledigen(
				() => albumWegSenden(id, true),
				() => albumWegSenden(id, false)
			)
		: vonDemo(albumLoeschen(id));
