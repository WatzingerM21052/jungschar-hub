import { error } from '@sveltejs/kit';
import { alben } from '#lib/demo/galerie.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Statische Seiten für alle Alben (GitHub Pages). Wer es sehen darf, prüft die Seite.
export const entries: EntryGenerator = () => alben.map((a) => ({ id: a.id }));

export const load: PageLoad = ({ params }) => {
	if (!alben.some((a) => a.id === params.id)) error(404, 'Dieses Album gibt es nicht.');
	return { id: params.id };
};
