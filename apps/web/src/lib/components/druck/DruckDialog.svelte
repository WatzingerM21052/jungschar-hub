<script lang="ts" generics="W extends string = never">
	import { tick, type Snippet } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import type { IconName } from '#lib/icons.ts';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import { druckWahl, druckWahlSetzen, type DruckFarbe } from '#lib/druckwahl.svelte.ts';

	/*
	 * Druckdialog (H8): Farbe und, wo es mehrere Blätter gibt, der Umfang.
	 * Übernommen wird erst beim Drucken, Abbrechen ändert nichts.
	 */
	let {
		offen = $bindable(false),
		umfang,
		wert,
		onumfang,
		extra
	}: {
		offen?: boolean;
		umfang?: { wert: W; text: string; icon: IconName; hinweis: string }[];
		wert?: W;
		onumfang?: (wert: W) => void;
		/** Weitere Wahl des Blatts, bekommt den gerade gewählten Umfang. */
		extra?: Snippet<[W | undefined]>;
	} = $props();

	let farbe = $state<DruckFarbe>('sw');
	let was = $state<W>();
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			farbe = druckWahl.farbe;
			was = wert ?? umfang?.[0]?.wert;
		}
		warOffen = offen;
	});

	async function drucken() {
		druckWahlSetzen({ farbe });
		if (umfang && was) onumfang?.(was);
		await tick();
		window.print();
	}
</script>

<Bestaetigung
	bind:offen
	icon="printer"
	titel="Drucken"
	bestaetigenText="Drucken"
	onbestaetigen={drucken}
>
	<div class="wahl">
		{@render extra?.(was)}
		{#if umfang && was}
			<KachelWahl
				bezeichnung="Was soll aufs Papier?"
				bind:wert={() => was!, (w) => (was = w)}
				optionen={umfang}
			/>
		{/if}
		<KachelWahl
			bezeichnung="Farbe"
			bind:wert={farbe}
			optionen={[
				{ wert: 'sw', text: 'Schwarz-Weiß', icon: 'printer', hinweis: 'spart Tinte' },
				{ wert: 'bunt', text: 'Bunt', icon: 'palette', hinweis: 'mit Farbe und Bild' }
			]}
		/>
	</div>
</Bestaetigung>

<style>
	.wahl {
		display: grid;
		gap: var(--abstand-4);
	}
</style>
