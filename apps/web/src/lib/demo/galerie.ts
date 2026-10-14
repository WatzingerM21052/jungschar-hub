/**
 * Fantasie-Alben (Testversion, bewusst ohne Fotos). Die Leitung legt pro Album
 * fest, wer es sehen darf. Fotos bleiben dauerhaft. Ein Kind ist aber nur zu
 * sehen, solange die passende Zustimmung der Familie besteht.
 */
export type Sichtbarkeit = 'teilnehmende' | 'pfarre' | 'angemeldet' | 'oeffentlich';

/** Von eng nach weit. */
export const sichtbarkeiten: { id: Sichtbarkeit; titel: string; kurz: string; text: string }[] = [
	{
		id: 'teilnehmende',
		titel: 'Nur wer dabei war',
		kurz: 'Familien, die dabei waren',
		text: 'Familien und Kinder, die bei dieser Aktion dabei waren.'
	},
	{
		id: 'pfarre',
		titel: 'Alle Familien der Pfarre',
		kurz: 'Familien der Pfarre',
		text: 'Alle Familien aus Hofkirchen an der Trattnach mit Konto im Jungschar-Hub.'
	},
	{
		id: 'angemeldet',
		titel: 'Alle angemeldeten Familien',
		kurz: 'Alle mit Konto',
		text: 'Jede Familie mit Konto im Jungschar-Hub, auch aus anderen Pfarren.'
	},
	{
		id: 'oeffentlich',
		titel: 'Öffentlich',
		kurz: 'Öffentlich',
		text: 'Ohne Anmeldung für alle sichtbar, auch im Internet.'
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
		sichtbarkeit: 'pfarre'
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
