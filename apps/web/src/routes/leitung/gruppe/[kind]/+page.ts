import { error } from '@sveltejs/kit';
import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Nur die Kinder der eigenen Gruppe bekommen eine Detailseite (Spez. §2).
const eigeneKinder = () =>
	gruppen.filter((g) => ichLeitung.gruppen.includes(g.id)).flatMap((g) => g.kinder);

export const entries: EntryGenerator = () => eigeneKinder().map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => {
	const kind = eigeneKinder().find((k) => k.id === params.kind);
	if (!kind) error(404, 'Dieses Kind gehört nicht zu deiner Gruppe.');
	return { kindId: kind.id };
};
