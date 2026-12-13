import { startGruppenstunden } from '#lib/demo/gruppenstunden.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle mitgelieferten Ideen (GitHub Pages). Selbst angelegte
// liest die Seite aus dem Demo-Zustand, wie bei den Spielen.
export const entries: EntryGenerator = () => startGruppenstunden.map((g) => ({ id: g.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
