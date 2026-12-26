<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import Leer from '#lib/components/Leer.svelte';
	import MinisGeladen from '#lib/components/minis/MinisGeladen.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { fuehrtMinis, minisGruppe } from '#lib/echt/minis.svelte.ts';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/* Im echten Betrieb muss erst feststehen, welche Gruppe die Minis sind. */
	let { children }: { children: Snippet } = $props();
	const ohneGruppe = $derived(geraet.echt && fuehrtMinis() && !minisGruppe());
</script>

<MinisGeladen>
	{#if ohneGruppe}
		<SeitenKopf titel={wortschatz.minisDienstplan.name} />
		<Leer
			bild="wegweiser"
			titel="Welche Gruppe sind die Minis?"
			text={kontoVerwaltet()
				? 'Wähle dort die Gruppe, tippe auf „Gruppe bearbeiten“ und setz den Haken bei „Das sind die Minis“.'
				: 'Das legt der Admin oder eine Jungschar-Verantwortliche fest. Danach kannst du hier den Plan führen.'}
		>
			{#snippet aktion()}
				{#if kontoVerwaltet()}<a href={resolve('/leitung/gruppe')}>Zu den Gruppen</a>{/if}
			{/snippet}
		</Leer>
	{:else}
		{@render children()}
	{/if}
</MinisGeladen>
