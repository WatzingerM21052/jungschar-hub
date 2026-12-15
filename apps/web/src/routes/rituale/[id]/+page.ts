import { startRituale } from '#lib/demo/rituale.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle Rituale (GitHub Pages).
export const entries: EntryGenerator = () => startRituale.map((r) => ({ id: r.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
