<script lang="ts">
	import AbenteuerPass from '#lib/components/AbenteuerPass.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import type { Abzeichen } from '#lib/demo/daten.ts';
	import { familie } from '#lib/demo/familie.svelte.ts';
	import { abzeichenKatalog } from '#lib/demo/gruppen.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/* Abenteuer-Pass je Kind (Spez. §3.4: eigener Bereich statt Startseite). */
	function pass(kindId: string): Abzeichen[] {
		return [
			...abzeichenKatalog
				.filter((a) => demo.abzeichen[kindId]?.some((x) => x.id === a.id))
				.map((a) => ({ id: a.id, titel: a.titel, farbe: a.farbe, erhalten: true })),
			{ id: 'frei', titel: 'noch frei', farbe: 'petrol', erhalten: false }
		];
	}
</script>

<svelte:head><title>Abenteuer-Pass · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Abenteuer-Pass"
	untertitel="Abzeichen gibt es für Erlebnisse, nicht für Fleißpunkte."
/>

{#if demo.rolle !== 'eltern'}
	<Leer titel="Kein Abenteuer-Pass" text="Den Pass gibt es für Kinder der Jungschar." />
{:else}
	<div class="paesse">
		{#each familie.kinder as kind (kind.id)}
			<AbenteuerPass kind={kind.vorname} abzeichen={pass(kind.id)} />
		{/each}
	</div>
{/if}

<style>
	.paesse {
		display: grid;
		gap: var(--abstand-4);
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
	}
</style>
