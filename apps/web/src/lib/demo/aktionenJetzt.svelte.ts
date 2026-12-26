/** Die Aktionen aus dem Zustand. Lesen den Zustand, darum in `$derived` aufrufen. */
import { serverAktionen } from '../echt/aktionen.svelte';
import { kontoVerwaltet } from '../echt/offen.svelte';
import { geraet } from '../testraum/art';
import type { AktionDetail } from './aktionen';
import { demo } from './zustand.svelte';

/** Familien und Gruppenleitung lesen nur. Die Verwaltung arbeitet mit dem Zustand, den sie pflegt. */
const quelle = (): readonly AktionDetail[] =>
	geraet.echt && !kontoVerwaltet() ? (serverAktionen()?.aktionen ?? []) : demo.aktionen;

/** Alle Aktionen, die früheste zuerst. */
export const alleAktionen = (): AktionDetail[] =>
	[...quelle()].sort(
		(a, b) => a.beginn.localeCompare(b.beginn) || a.titel.localeCompare(b.titel, 'de-AT')
	);

export const aktionVon = (id: string): AktionDetail | undefined =>
	quelle().find((a) => a.id === id);
