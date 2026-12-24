import { kontoHolen, type KontoStand } from './konto';

/** Rollen und Schutz des eingeloggten Kontos. `undefined`: lädt noch, `null`: nicht erreichbar. */
export const kontoStand = $state<{ wert: KontoStand | null | undefined }>({ wert: undefined });
export const kontoLaden = async (): Promise<void> => void (kontoStand.wert = await kontoHolen());
