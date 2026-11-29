import { error } from '@sveltejs/kit';
import { spiele } from '#lib/demo/spiele.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle Spiele (GitHub Pages).
export const entries: EntryGenerator = () => spiele.map((s) => ({ id: s.id }));

export const load: PageLoad = ({ params }) => {
	const spiel = spiele.find((s) => s.id === params.id);
	if (!spiel) error(404, 'Dieses Spiel gibt es nicht.');
	return { spiel };
};
