/**
 * Kennzahl im Plan-Kopf B „Titelblatt“ und C „Kalenderblatt“ (User 6.12.,
 * Entwurf NGg1SZgUUqWHuLPANVHuPg): Etikett, Wert, eine Zeile darunter und
 * optional ein Sprung zur Woche. `ton` färbt (Icon + Wort, nie Farbe allein).
 */
export type Kennzahl = {
	id: string;
	etikett: string;
	wert: string;
	unter?: string;
	ton?: 'gut' | 'offen' | 'still';
	sprung?: { text: string; aktion: () => void };
};
