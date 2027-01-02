/**
 * Fantasie-Alben (Testversion, bewusst ohne Fotos). Die Leitung legt pro Album
 * fest, wer es sehen darf. Fotos bleiben dauerhaft. Ein Kind ist aber nur zu
 * sehen, solange die passende Zustimmung der Familie besteht.
 */
import type { AktionsMotiv } from '../aktionsMotive';
import type { EigenesBild } from '../eigenesBild';
import { tagSchluessel } from '../kalender';
import type { AlbumStufe } from '../verwaltung/fotos';
import { demoStichtag, zeitVor } from './termine';

/**
 * Galerie-Stufen (Design-Runde D2, Entscheidung 31.10.): drei Stufen, jede
 * seit 20.12. mit derselben Foto-Zustimmung (`darfInAlbum`). Die früheren Stufen
 * „Familien der Pfarre“ und „Alle mit Konto“ sind in „Alle Familien der
 * Jungschar“ aufgegangen.
 */
export type Sichtbarkeit = AlbumStufe;

/** Von eng nach weit. `kinder`: wann ein Kind im Album zu sehen ist (Spez. D2 §3). */
export const sichtbarkeiten: {
	id: Sichtbarkeit;
	titel: string;
	kurz: string;
	text: string;
	kinder: string;
}[] = [
	{
		id: 'teilnehmende',
		titel: 'Nur wer dabei war',
		kurz: 'Familien, die dabei waren',
		text: 'Familien und Kinder, die bei dieser Aktion dabei waren.',
		kinder: 'Kinder sind nur zu sehen, wenn sie eine Foto-Zustimmung haben.'
	},
	{
		id: 'jungschar',
		titel: 'Alle Familien der Jungschar',
		kurz: 'Familien der Jungschar',
		text: 'Alle Familien der Jungschar mit Konto im Jungschar-Hub.',
		kinder: 'Kinder sind nur zu sehen, wenn sie eine Foto-Zustimmung haben.'
	},
	{
		id: 'oeffentlich',
		titel: 'Öffentlich',
		kurz: 'Öffentlich',
		text: 'Ohne Einloggen für alle sichtbar, auch im Internet.',
		kinder: 'Kinder sind nur zu sehen, wenn sie eine Foto-Zustimmung haben.'
	}
];

export type Album = {
	id: string;
	titel: string;
	/** Als Text, z. B. „4. Oktober 2026“ oder „Juli 2026“. */
	datum: string;
	/** Der Tag dazu (JJJJ-MM-TT). Fehlt in älteren Ständen der Testversion. */
	tag?: string;
	/** Zu welcher Aktion das Album gehört. */
	aktion?: string;
	/** Gewähltes Titelbild. */
	bild?: AktionsMotiv | EigenesBild;
	anzahl: number;
	farbe: string; // für das Platzhalter-Cover
	sichtbarkeit: Sichtbarkeit;
	/** Seit wann das Album in der Galerie steht (ISO), für die Neuigkeiten der Startseite (Rework P6). */
	veroeffentlicht: string;
};

/** Was die Leitung beim Anlegen und Bearbeiten eingibt. */
export type AlbumDaten = {
	titel: string;
	tag: string;
	sichtbarkeit: Sichtbarkeit;
	aktion?: string;
	bild?: AktionsMotiv | EigenesBild;
};

const tagLang = new Intl.DateTimeFormat('de-AT', {
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
/** „2026-10-04“ → „4. Oktober 2026“. */
export const albumTagText = (tag: string): string => tagLang.format(new Date(`${tag}T12:00`));

const grunddaten: Omit<Album, 'veroeffentlicht'>[] = [
	{
		id: 'erntedank',
		titel: 'Erntedank',
		datum: '4. Oktober 2026',
		tag: '2026-10-04',
		anzahl: 18,
		farbe: '#a17d49',
		// Bis D2 „Familien der Pfarre“: wird zu „Alle Familien der Jungschar“.
		sichtbarkeit: 'jungschar'
	},
	{
		id: 'start',
		titel: 'Jungschar-Start',
		datum: '26. September 2026',
		tag: '2026-09-26',
		anzahl: 32,
		farbe: '#007883',
		sichtbarkeit: 'teilnehmende'
	},
	{
		id: 'lager-2026',
		titel: 'Lager 2026',
		datum: 'Juli 2026',
		tag: '2026-07-12',
		anzahl: 124,
		farbe: '#3b7a3f',
		sichtbarkeit: 'teilnehmende'
	}
];

/** Vor wie vielen Tagen ein Album veröffentlicht wurde (R6: an jedem Stichtag gleich frisch). */
const veroeffentlichtVor: Record<string, number> = { erntedank: 8, start: 16, 'lager-2026': 90 };

/** Die Fantasie-Alben für einen Stichtag (ISO-Tag), `veroeffentlicht` relativ dazu. */
export function albenAm(heute: string): Album[] {
	return grunddaten.map((a) => ({
		...a,
		veroeffentlicht: zeitVor(heute, veroeffentlichtVor[a.id] ?? 90, 17, 30)
	}));
}

export const alben: Album[] = albenAm(demoStichtag(tagSchluessel(new Date())));

export const sichtbarkeitKurz = (id: Sichtbarkeit) =>
	sichtbarkeiten.find((s) => s.id === id)?.kurz ?? '';

/** Wann ein Kind in einem Album dieser Stufe zu sehen ist (Spez. D2 §3). */
export const sichtbarkeitKinder = (id: Sichtbarkeit) =>
	sichtbarkeiten.find((s) => s.id === id)?.kinder ?? '';

/**
 * Ein Foto im Album (Entwurfsrunde 30.11.): Pfad, Seitenverhältnis für das
 * Raster und den Betrachter, optional eine Bildunterschrift. `klein` ist das
 * Vorschaubild echter Fotos (Entscheidung 0029).
 */
export type AlbumFoto = {
	src: string;
	breite: number;
	hoehe: number;
	text?: string;
	klein?: string;
	/** Ein Video: `src` ist dann das Standbild. */
	film?: { src: string; sekunden: number };
};

/** Illustrationen als Platzhalter-Fotos der Testversion (Bildwelt, keine echten Personen). */
const PLATZHALTER: AlbumFoto[] = [
	{
		src: 'bilder/alben/erntedank.svg',
		breite: 800,
		hoehe: 500,
		text: 'Mit der Erntekrone zur Kirche'
	},
	{
		src: 'bilder/alben/start.svg',
		breite: 800,
		hoehe: 500,
		text: 'Kuchen und Musik vor dem Pfarrheim'
	},
	{ src: 'bilder/alben/lager-2026.svg', breite: 800, hoehe: 500, text: 'Abend am Lagerfeuer' },
	{
		src: 'bilder/aktionen/herbstausflug.svg',
		breite: 600,
		hoehe: 400,
		text: 'Bei den Hirschen im Tierpark'
	},
	{ src: 'bilder/alben/album.svg', breite: 800, hoehe: 500, text: 'Badetag am See' },
	{ src: 'bilder/aktionen/lager-2027.svg', breite: 600, hoehe: 400, text: 'Am Lagerplatz' },
	{
		src: 'bilder/aktionen/sternsingen-2027.svg',
		breite: 600,
		hoehe: 400,
		text: 'Sternsinger von Haus zu Haus'
	}
];

/**
 * Die Fotos eines Albums. In der Testversion so viele Platzhalter, wie das
 * Album Fotos hat, beginnend beim eigenen Titelbild.
 */
export function albumFotos(a: Pick<Album, 'id' | 'anzahl'>): AlbumFoto[] {
	const start = Math.max(
		0,
		PLATZHALTER.findIndex((f) => f.src.endsWith(`/${a.id}.svg`))
	);
	return Array.from({ length: a.anzahl }, (_, i) => PLATZHALTER[(start + i) % PLATZHALTER.length]);
}
