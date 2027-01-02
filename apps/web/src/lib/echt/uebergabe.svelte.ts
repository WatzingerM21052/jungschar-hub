import { uebergabeHolen, type UebergabeStand } from '../testraum/uebergabe';

/* Admin-Übergabe für Admin und Verantwortliche (Entscheidung 0056). */
const LEER: UebergabeStand = { antrag: null, sperren: [] };
const stand = $state<{ da: UebergabeStand }>({ da: LEER });
export async function uebergabeLaden(): Promise<void> {
	stand.da = (await uebergabeHolen()) ?? stand.da;
}
export const serverUebergabe = (): UebergabeStand => stand.da;
/** Nur für Tests. */
export const uebergabeSetzen = (da: UebergabeStand = LEER): void => void (stand.da = da);
