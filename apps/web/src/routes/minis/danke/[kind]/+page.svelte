<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import DankesBlatt from '#lib/components/minis/DankesBlatt.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import { dankesblattDaten } from '#lib/demo/minisAbschied.svelte.ts';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Dankesblatt eines ehemaligen Minis (Rework P9f2b, Spez. §3.4): nur für
	 * ein eigenes Kind oder die Leitung und nur nach einem bestätigten
	 * Abschied. Sonst ein neutraler Hinweis (ob es das Kind gibt, bleibt offen).
	 * Die Leiste darüber wird nicht gedruckt.
	 */
	let { data }: PageProps = $props();
	const daten = $derived(dankesblattDaten(data.kindId));
	// Review K5: Die Leitung kommt zurück auf den Reiter „Minis“.
	const zurueck = $derived(darfPlanFuehren() ? '/leitung/minis?bereich=minis' : '/minis');
</script>

<svelte:head>
	<title>{daten ? `Danke, ${daten.name}!` : 'Dankesblatt'} · Jungschar-Hub</title>
</svelte:head>

<!-- P9f2c Teil C: auch das Dankesblatt steht vor dem Tageshimmel (im Druck ausgeblendet). -->
<Tageshimmel />

<div class="leiste">
	<a class="zurueck" href={resolve(zurueck as '/')}><Icon name="arrow-left" /> Zurück</a>
	{#if daten}
		<Knopf variante="haupt" onclick={() => window.print()}>Drucken / als PDF speichern</Knopf>
	{/if}
</div>

{#if daten}
	<DankesBlatt {daten} />
{:else}
	<InfoBox>Das Dankesblatt gibt es erst nach einem bestätigten Abschied.</InfoBox>
{/if}

<style>
	.leiste {
		max-width: 210mm;
		margin: 0 auto var(--abstand-4);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		color: var(--akzent);
		font-weight: 600;
	}
</style>
