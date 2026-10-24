import { startKinder } from '#lib/demo/verwaltung.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Wie bei `[kind]`: Vorab gebaut werden die Seiten aller Start-Kinder. Ob das
// angemeldete Konto gekoppelt ist (Paket 5d), prüft die Seite selbst.
export const entries: EntryGenerator = () => startKinder.map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => ({ kindId: params.kind });
