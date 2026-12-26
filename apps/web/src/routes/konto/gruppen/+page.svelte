<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import GruppenLaden from '#lib/components/gruppe/GruppenLaden.svelte';
	import KinderAmServer from '#lib/components/gruppe/KinderAmServer.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { gruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';

	/*
	 * Gruppen und Kinder am Server für das Testkonto. Echte Konten kommen gleich
	 * zu `/leitung/gruppe` (`lib/echt/wege.ts`).
	 */
	const b = gruppenBestand();
	onMount(b.laden);
	let liste = $state<KinderAmServer>();
</script>

<svelte:head><title>Gruppen und Kinder · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve(sitzung.angemeldet ? '/konto' : '/einloggen')}
	text={sitzung.angemeldet ? 'Konto & Sicherheit' : 'Dein Konto'}
/>
<SeitenKopf titel="Gruppen und Kinder" untertitel="Was am Server gespeichert ist.">
	{#snippet aktionen()}
		{#if b.gruppen.length}<Knopf variante="haupt" onclick={() => liste?.neuOeffnen()}
				>Kind anlegen</Knopf
			>{/if}
		{#if b.verwaltet}<Knopf onclick={() => liste?.gruppeOeffnen()}>Neue Gruppe</Knopf>{/if}
	{/snippet}
</SeitenKopf>

<div class="seite">
	<GruppenLaden bestand={b}>
		{#snippet children(daten)}
			<InfoBox
				>Noch läuft alles zum Testen. Leg bitte nur erfundene Kinder an. Die Kinder der Testversion
				stehen nicht hier.</InfoBox
			>
			<KinderAmServer bind:this={liste} {daten} verwaltet={b.verwaltet} laden={b.laden} />
		{/snippet}
	</GruppenLaden>
</div>

<style>
	.seite {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 960px;
	}
</style>
