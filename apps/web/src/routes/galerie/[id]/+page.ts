import { alben } from '#lib/demo/galerie.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für die Beispiele. Andere Alben liest die Seite aus dem Zustand.
export const entries: EntryGenerator = () => alben.map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
