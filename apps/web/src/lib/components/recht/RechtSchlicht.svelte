<script lang="ts">
	import { RECHT, type RechtSeite } from '#lib/recht.ts';
	import RechtInhalt from './RechtInhalt.svelte';
	import RechtOffenZahl from './RechtOffenZahl.svelte';
	import RechtOffen from './RechtOffen.svelte';

	/*
	 * Rechtsseiten „Schlicht“: die bisherige Form (bis 13.12.), ruhiger
	 * Fließtext mit Überschriften, jetzt mit dem vollen Mustertext.
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);
</script>

<div class="schlicht">
	<RechtOffen {seite} />
	{#each e.abschnitte as a (a.id)}
		<section id={a.id} aria-labelledby="{a.id}-titel">
			<h2 id="{a.id}-titel">{a.titel}<RechtOffenZahl {seite} id={a.id} /></h2>
			<RechtInhalt abschnitt={a} />
		</section>
	{/each}
</div>

<style>
	.schlicht {
		display: grid;
		gap: var(--abstand-5);
		max-width: 680px;
		padding-top: var(--abstand-4);
		border-top: 4px solid var(--ton);
	}
	section {
		display: grid;
		gap: var(--abstand-2);
		scroll-margin-top: calc(var(--kopf-hoehe, 64px) + var(--abstand-4));
	}
	h2 {
		margin: 0;
		font-size: 20px;
	}
</style>
