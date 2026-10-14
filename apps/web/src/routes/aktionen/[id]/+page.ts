import { error } from '@sveltejs/kit';
import { aktionen } from '#lib/demo/aktionen.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle Aktionen (GitHub Pages).
export const entries: EntryGenerator = () => aktionen.map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => {
	const aktion = aktionen.find((a) => a.id === params.id);
	if (!aktion) error(404, 'Diese Aktion gibt es nicht.');
	return { aktion };
};
