import { spiele } from '#lib/demo/spiele.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle mitgelieferten Spiele (GitHub Pages). Selbst angelegte
// Spiele (User 30.11.) liest die Seite aus dem Demo-Zustand.
export const entries: EntryGenerator = () => spiele.map((s) => ({ id: s.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
