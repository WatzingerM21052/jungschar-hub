import { startKinder } from '#lib/demo/verwaltung.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Seiten aller Start-Minis (wie das Stammblatt).
// Ob das Dankesblatt gezeigt werden darf, prüft die Seite selbst.
export const entries: EntryGenerator = () =>
	startKinder.filter((k) => k.gruppen.includes('minis')).map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => ({ kindId: params.kind });
