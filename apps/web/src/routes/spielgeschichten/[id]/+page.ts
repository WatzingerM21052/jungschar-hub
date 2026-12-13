import { startSpielgeschichten } from '#lib/demo/spielgeschichten.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle mitgelieferten Geschichten (GitHub Pages). Selbst
// angelegte liest die Seite aus dem Demo-Zustand, wie bei den Gruppenstunden.
export const entries: EntryGenerator = () => startSpielgeschichten.map((g) => ({ id: g.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
