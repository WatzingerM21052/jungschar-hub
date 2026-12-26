<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { minisBekannt, minisLaden } from '#lib/echt/minis.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Zeigt den Inhalt erst, wenn der Minis-Plan da ist: „nicht erreichbar“ darf
	 * nie wie „nicht eingeteilt“ aussehen. Ohne Inhalt nur der Hinweis dazu.
	 */
	let { children }: { children?: Snippet } = $props();
	let laedt = $state(false);
	async function laden() {
		laedt = true;
		await minisLaden();
		laedt = false;
	}
	// Vielleicht hat inzwischen jemand etwas geändert.
	onMount(() => {
		if (geraet.echt && children) void laden();
	});
</script>

{#if minisBekannt()}
	{@render children?.()}
{:else}
	<InfoBox art="fehlt" titel="Minis-Dienstplan gerade nicht erreichbar">
		Prüfe deine Internetverbindung.
		<Knopf disabled={laedt} onclick={() => void laden()}
			>{laedt ? 'Lädt …' : 'Noch einmal versuchen'}</Knopf
		>
	</InfoBox>
{/if}
