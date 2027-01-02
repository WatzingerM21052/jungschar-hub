<script lang="ts" module>
	import type { IconName } from '#lib/icons.ts';

	/** Die fünf Sammlungen der Ideenkiste, in dieser Reihenfolge (Rituale seit Block D). */
	export const IDEEN_SEITEN = [
		{
			id: 'spiele',
			titel: 'Spiele',
			kurz: 'Einzelne Spiele',
			pfad: '/spiele',
			icon: 'spiele',
			ton: 'var(--erfolg)'
		},
		{
			id: 'gruppenstunden',
			titel: 'Gruppenstunden',
			kurz: 'Fertige Stunden',
			pfad: '/gruppenstunden',
			icon: 'notebook-pen',
			ton: 'var(--zweit-text)'
		},
		{
			id: 'basteln',
			titel: 'Basteln',
			kurz: 'Durchs ganze Jahr',
			pfad: '/basteln',
			icon: 'palette',
			ton: 'var(--akzent)'
		},
		{
			id: 'spielgeschichten',
			titel: 'Spielgeschichten',
			kurz: 'Rollen, Geländespiele',
			pfad: '/spielgeschichten',
			icon: 'book-open',
			ton: 'var(--akzent)'
		},
		{
			id: 'rituale',
			titel: 'Rituale',
			kurz: 'Einstieg, Abschluss',
			pfad: '/rituale',
			icon: 'flame',
			ton: 'var(--warnung-dunkel)'
		}
	] as const satisfies readonly {
		id: string;
		titel: string;
		kurz: string;
		pfad: string;
		icon: IconName;
		ton: string;
	}[];
	export type IdeenSeite = (typeof IDEEN_SEITEN)[number]['id'];
</script>

<script lang="ts">
	import SeitenReiter from '#lib/components/SeitenReiter.svelte';

	/*
	 * Umschalter der Ideenkiste (User 13.12.: „Spiele, Spielgeschichte,
	 * Gruppenstunde unter einem Reiter, damit nicht fünf Icons für im Prinzip
	 * dasselbe Thema existieren“). In der Navigation steht nur noch ein Punkt,
	 * oben auf allen Seiten diese Reiter (`SeitenReiter`).
	 */
	let { aktuell }: { aktuell: IdeenSeite } = $props();
</script>

<SeitenReiter seiten={IDEEN_SEITEN} {aktuell} bezeichnung="Ideenkiste" />
