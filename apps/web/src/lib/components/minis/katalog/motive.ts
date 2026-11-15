/**
 * Motive der Titelblätter je Zeit des Kirchenjahrs (Rework P9c, Spez. §5):
 * schlichte Platzhalter-SVGs, eines je Datei. P9d tauscht nur diese Dateien
 * (und `Signet.svelte`) gegen die endgültige Bildwelt.
 */
import type { Component } from 'svelte';
import type { Zeit } from '../../../minis/kirchenjahr';
import Advent from './motive/Advent.svelte';
import Fastenzeit from './motive/Fastenzeit.svelte';
import Jahreskreis from './motive/Jahreskreis.svelte';
import Ostern from './motive/Ostern.svelte';
import Pfingsten from './motive/Pfingsten.svelte';
import Weihnachten from './motive/Weihnachten.svelte';

export const motive: Record<Zeit, Component> = {
	advent: Advent,
	weihnachten: Weihnachten,
	jahreskreis: Jahreskreis,
	fastenzeit: Fastenzeit,
	ostern: Ostern,
	pfingsten: Pfingsten
};
