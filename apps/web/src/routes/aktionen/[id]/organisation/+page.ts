import { error } from '@sveltejs/kit';
import { aktionen } from '#lib/demo/aktionen.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Block E2: Lager-Organisation nur für Aktionen der Art Lager, statisch für GitHub Pages.
export const entries: EntryGenerator = () =>
	aktionen.filter((a) => a.art === 'lager').map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => {
	const aktion = aktionen.find((a) => a.id === params.id && a.art === 'lager');
	if (!aktion) error(404, 'Für diese Aktion gibt es keine Lager-Organisation.');
	return { aktion };
};
