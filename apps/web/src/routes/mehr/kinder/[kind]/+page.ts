import { startKinder } from '#lib/demo/verwaltung.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Seiten aller Start-Kinder, wie beim Stammblatt der
// Leitung. Ob ein Kind zum angemeldeten Konto gehört, prüft die Seite selbst.
export const entries: EntryGenerator = () => startKinder.map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => ({ kindId: params.kind });
