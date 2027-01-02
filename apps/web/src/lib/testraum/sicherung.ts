/** Nächtliche Sicherung (Entscheidung 0054): Stand und Dauer, nur für Admins. */
import type { SicherungStand } from '../verwaltung/sicherung';
import { holen, ruf } from './konto';

export const sicherungHolen = () => holen<SicherungStand>('/sicherung');
export const sicherungDauerSetzen = (tage: number) =>
	ruf<{ ok: true }>('/dauer', { tage }, 'sicherung');
