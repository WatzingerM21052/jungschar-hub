import { START_SAMMLUNGEN } from '#lib/demo/rezepte.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Wie bei den Rezepten: Startsammlungen vorab, neue clientseitig.
export const entries: EntryGenerator = () => START_SAMMLUNGEN.map((s) => ({ id: s.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
