/**
 * Bausteine der Startseite (Rework P6, Spez. §2): die Aufgaben-Zusammenfassung
 * und die Karten „Weitere Erlebnisse“ je Rolle. Reine Funktionen.
 */
import type { Rolle } from './demo/konten';
import type { IconName } from './icons';
import { wortschatz } from './wortschatz';

/**
 * „3 offen · 1 dringend“ für die Aufgaben-Zeile. „dringend“ steht nur, wenn es
 * etwas Dringendes gibt. Ohne Aufgaben leer, dann zeigt die Zeile „Alles erledigt“.
 */
export function aufgabenKurz(aufgaben: readonly { dringend?: boolean }[]): string {
	if (aufgaben.length === 0) return '';
	const dringend = aufgaben.filter((a) => a.dringend).length;
	return dringend > 0
		? `${aufgaben.length} offen · ${dringend} dringend`
		: `${aufgaben.length} offen`;
}

export type ErlebnisId = 'aktivitaeten' | 'minis' | 'galerie' | 'pass' | 'spiele';

export type ErlebnisKarte = {
	id: ErlebnisId;
	label: string;
	/** App-Pfad ohne Basis, derselbe wie in der Navigation (`lib/navigation.ts`). */
	pfad: string;
	icon: IconName;
};

const karten: Record<ErlebnisId, ErlebnisKarte> = {
	aktivitaeten: {
		id: 'aktivitaeten',
		label: 'Aktivitäten',
		pfad: '/aktivitaeten',
		icon: 'aktivitaeten'
	},
	minis: { id: 'minis', label: 'Minis', pfad: '/minis', icon: 'minis' },
	galerie: { id: 'galerie', label: 'Galerie', pfad: '/galerie', icon: 'galerie' },
	pass: { id: 'pass', label: wortschatz.abenteuerPass.name, pfad: '/mehr/pass', icon: 'abzeichen' },
	spiele: { id: 'spiele', label: 'Spielesammlung', pfad: '/spiele', icon: 'spiele' }
};

/**
 * Die Karten unter „Weitere Erlebnisse“ (Spez. §2, Nr. 5):
 * - Eltern: Aktivitäten, Galerie, Abenteuer-Pass, Spielesammlung.
 * - Jugendliche und Mitglieder: Minis (nur mit Minis-Bezug), Aktivitäten,
 *   Galerie, Spielesammlung. Der Abenteuer-Pass ist eine Eltern-Seite.
 * - Die Leitung hat den Leitungsraum, hier nichts.
 */
export function erlebnisKarten(rolle: Rolle, hatMinis: boolean): ErlebnisKarte[] {
	if (rolle === 'leitung') return [];
	const ids: ErlebnisId[] =
		rolle === 'eltern'
			? ['aktivitaeten', 'galerie', 'pass', 'spiele']
			: [...(hatMinis ? (['minis'] as const) : []), 'aktivitaeten', 'galerie', 'spiele'];
	return ids.map((id) => karten[id]);
}
