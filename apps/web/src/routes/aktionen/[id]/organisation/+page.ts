import { startAktionen } from '#lib/demo/aktionen.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Block E2: Lager-Organisation nur für Aktionen der Art Lager.
export const entries: EntryGenerator = () =>
	startAktionen.filter((a) => a.art === 'lager').map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
