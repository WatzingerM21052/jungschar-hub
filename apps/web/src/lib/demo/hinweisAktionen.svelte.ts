/**
 * Hinweise und Trennen (Paket 5b Task 4, Spez. §1, §5, Entscheidung des
 * Projektinitiators 23.10.: ein Einladungs-Link für ein eigenes Konto, die
 * Eltern-Konten werden erst beim Einlösen abgekoppelt). Eigenes Modul, damit
 * `zustand.svelte.ts` schlank bleibt: Es importiert selbst nie
 * `auswahl.svelte.ts` oder eines der `*Aktionen.svelte.ts`-Module, die
 * Aktionen hier dürfen beides importieren.
 */
import { ich } from './auswahl.svelte';
import { codeErzeugen, demo, protokollieren } from './zustand.svelte';
import { istVerwaltung } from '../verwaltung/rechte';
import {
	seitDreiMonatenOhneGruppe,
	volljaehrigFuerEltern,
	volljaehrigOhneKonto
} from '../verwaltung/hinweise';
import type { Kind } from '../verwaltung/modell';

/** Verantwortliche oder Admin, nur in der Leitungsansicht. */
function darfVerwalten(): boolean {
	return demo.rolle === 'leitung' && istVerwaltung(ich());
}

/**
 * Nur die Verwaltung lädt ein volljähriges Kind ein, ein eigenes Konto
 * anzulegen und sich zu trennen (Spez. §1, Entscheidung 23.10.). Gilt nur bei
 * `volljaehrigFuerEltern` (ab dem 18. Geburtstag, nicht erst nach 3 Monaten).
 * Ersetzt eine noch offene Trennen-Einladung desselben Kindes; eine schon
 * eingelöste bleibt als Beleg stehen. Die Eltern-Konten bleiben verbunden,
 * bis der Code eingelöst wird (`codeEinloesen`, `zustand.svelte.ts`).
 * Unbekanntes Kind, falsche Rolle oder noch nicht volljährig: `null`.
 */
export function trennenEinladen(kindId: string, stichtag: string): string | null {
	if (!darfVerwalten()) return null;
	const kind = demo.kinder.find((k) => k.id === kindId);
	if (!kind || !volljaehrigFuerEltern(kind, stichtag)) return null;

	// Datensparsamkeit (Block-Review Fix L4): wie bei den anderen Einladungen
	// kommt der Code-Präfix aus dem Gruppennamen, nie aus dem Namen des Kindes.
	const gruppe = demo.gruppen.find((g) => g.id === kind.gruppen[0]);
	const code = codeErzeugen(gruppe?.name ?? '');
	// Protokolliert wird vor dem Entfernen der alten Einladung (Gesamt-Review F6).
	protokollieren('trennen-eingeladen', { kindId });
	demo.einladungen = demo.einladungen.filter(
		(e) => !(e.kindId === kindId && e.art === 'selbst' && !e.eingeloest)
	);
	demo.einladungen.push({ code, kindId, erstellt: stichtag, eingeloest: false, art: 'selbst' });
	return code;
}

/** Aktive Kinder, die seit mindestens 3 Monaten ohne Gruppe sind (nur für die Verwaltung, sonst leer). */
export function kinderLangeOhneGruppe(stichtag: string): Kind[] {
	if (!darfVerwalten()) return [];
	return demo.kinder.filter((k) => seitDreiMonatenOhneGruppe(k, stichtag));
}

/** Aktive Kinder ohne eigenes Konto, die seit mindestens 3 Monaten volljährig sind (nur für die Verwaltung, sonst leer). */
export function volljaehrigeOhneKonto(stichtag: string): Kind[] {
	if (!darfVerwalten()) return [];
	return demo.kinder.filter((k) => volljaehrigOhneKonto(k, stichtag));
}
