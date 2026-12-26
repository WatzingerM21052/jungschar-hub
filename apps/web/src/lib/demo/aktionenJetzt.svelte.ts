/** Die Aktionen aus dem Zustand. Lesen den Zustand, darum in `$derived` aufrufen. */
import type { AktionDetail } from './aktionen';
import { demo } from './zustand.svelte';

/** Alle Aktionen, die früheste zuerst. */
export const alleAktionen = (): AktionDetail[] =>
	[...demo.aktionen].sort(
		(a, b) => a.beginn.localeCompare(b.beginn) || a.titel.localeCompare(b.titel, 'de-AT')
	);

export const aktionVon = (id: string): AktionDetail | undefined =>
	demo.aktionen.find((a) => a.id === id);
