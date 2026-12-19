import { START_REZEPTE } from '#lib/demo/rezepte.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Startrezepte. Später angelegte oder importierte
// Rezepte erreicht man in der App (clientseitige Navigation); fehlt eines,
// zeigt die Seite selbst einen Hinweis statt eines Fehlers.
export const entries: EntryGenerator = () => START_REZEPTE.map((r) => ({ id: r.id }));

export const load: PageLoad = ({ params }) => ({ id: params.id });
