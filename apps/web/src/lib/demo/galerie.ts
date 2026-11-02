/**
 * Fantasie-Alben (Testversion, bewusst ohne Fotos). Die Leitung legt pro Album
 * fest, wer es sehen darf. Fotos bleiben dauerhaft. Ein Kind ist aber nur zu
 * sehen, solange die passende Zustimmung der Familie besteht.
 */
import type { AlbumStufe } from '../verwaltung/fotos';

/**
 * Galerie-Stufen (Design-Runde D2, Entscheidung 31.10.): drei Stufen, jede
 * klar einer Foto-Zustimmung zugeordnet (`darfInAlbum`). Die früheren Stufen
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
		kinder:
			'Kinder sind nur zu sehen, wenn ihre Familie zugestimmt hat (Galerie für wer dabei war).'
	},
	{
		id: 'jungschar',
		titel: 'Alle Familien der Jungschar',
		kurz: 'Familien der Jungschar',
		text: 'Alle Familien der Jungschar mit Konto im Jungschar-Hub.',
		kinder:
			'Kinder sind nur zu sehen, wenn ihre Familie zugestimmt hat (Galerie für alle Familien der Jungschar).'
	},
	{
		id: 'oeffentlich',
		titel: 'Öffentlich',
		kurz: 'Öffentlich',
		text: 'Ohne Einloggen für alle sichtbar, auch im Internet.',
		kinder: 'Kinder sind nur zu sehen, wenn ihre Familie zugestimmt hat (Website).'
	}
];

export type Album = {
	id: string;
	titel: string;
	datum: string;
	anzahl: number;
	farbe: string; // für das Platzhalter-Cover
	sichtbarkeit: Sichtbarkeit;
};

export const alben: Album[] = [
	{
		id: 'erntedank',
		titel: 'Erntedank',
		datum: '4. Oktober 2026',
		anzahl: 18,
		farbe: '#a17d49',
		// Bis D2 „Familien der Pfarre“: wird zu „Alle Familien der Jungschar“.
		sichtbarkeit: 'jungschar'
	},
	{
		id: 'start',
		titel: 'Jungschar-Start',
		datum: '26. September 2026',
		anzahl: 32,
		farbe: '#007883',
		sichtbarkeit: 'teilnehmende'
	},
	{
		id: 'lager-2026',
		titel: 'Lager 2026',
		datum: 'Juli 2026',
		anzahl: 124,
		farbe: '#3b7a3f',
		sichtbarkeit: 'teilnehmende'
	}
];

export const sichtbarkeitKurz = (id: Sichtbarkeit) =>
	sichtbarkeiten.find((s) => s.id === id)?.kurz ?? '';

/** Wann ein Kind in einem Album dieser Stufe zu sehen ist (Spez. D2 §3). */
export const sichtbarkeitKinder = (id: Sichtbarkeit) =>
	sichtbarkeiten.find((s) => s.id === id)?.kinder ?? '';
