import { startAktionen } from '#lib/demo/aktionen.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für die Beispiele. Selbst angelegte Aktionen liest die Seite aus dem Zustand.
export const entries: EntryGenerator = () => startAktionen.map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
