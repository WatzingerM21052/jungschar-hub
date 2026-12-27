import { galerieHolen, type ServerGalerie } from '../testraum/galerie';

/* Alben des echten Kontos (Entscheidung 0024), getrennt vom Demo-Speicher. */
const stand = $state<{ da: ServerGalerie | null; erreichbar: boolean }>({
	da: null,
	erreichbar: true
});

/** Nur die jüngste Anfrage zählt. */
let anfrage = 0;
export async function galerieLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await galerieHolen();
	if (diese !== anfrage) return neu !== null;
	stand.erreichbar = neu !== null;
	if (neu) stand.da = neu;
	return neu !== null;
}
/** `null`: noch nie geladen. Das ist nicht dasselbe wie „keine Alben“. */
export const serverGalerie = (): ServerGalerie | null => stand.da;
/** Klappte das letzte Laden? Sonst kann die Liste veraltet sein. */
export const galerieErreichbar = (): boolean => stand.erreichbar;

/** Nur für Tests. */
export function serverGalerieSetzen(da: ServerGalerie | null): void {
	anfrage++;
	stand.da = da;
	stand.erreichbar = true;
}
