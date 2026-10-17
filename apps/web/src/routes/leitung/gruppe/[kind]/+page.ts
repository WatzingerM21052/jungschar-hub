import { startKinder } from '#lib/demo/verwaltung.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Seiten aller Start-Kinder. Später angelegte Kinder
// erreicht man in der App (clientseitige Navigation). Ob man ein Kind sehen
// darf, prüft die Seite selbst, weil das von der Rolle abhängt (Spez. §1).
export const entries: EntryGenerator = () => startKinder.map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => ({ kindId: params.kind });
