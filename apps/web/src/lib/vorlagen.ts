import type { DokumentVorlage } from './components/bild/DateienDialog.svelte';

/** Leere Blätter zum Ausdrucken, aus `tools/vorlagen/bauen.mjs`. */
export const DOKUMENT_VORLAGEN: readonly DokumentVorlage[] = [
	{
		name: 'Punkteliste',
		pfad: 'vorlagen/punkteliste.pdf',
		text: 'Gruppen und Runden',
		icon: 'star'
	},
	{
		name: 'Laufzettel',
		pfad: 'vorlagen/laufzettel.pdf',
		text: 'Stationen zum Abhaken',
		icon: 'footprints'
	},
	{
		name: 'Gruppeneinteilung',
		pfad: 'vorlagen/gruppeneinteilung.pdf',
		text: 'Vier Gruppen mit Namen',
		icon: 'users'
	},
	{
		name: 'Materialliste',
		pfad: 'vorlagen/materialliste.pdf',
		text: 'Was, wie viel, wer',
		icon: 'list-checks'
	},
	{ name: 'Ablaufplan', pfad: 'vorlagen/ablaufplan.pdf', text: 'Uhrzeit, was, wer', icon: 'clock' }
];
