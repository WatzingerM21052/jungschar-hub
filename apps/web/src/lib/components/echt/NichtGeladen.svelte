<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Mitgenommen from '#lib/components/aktionen/Mitgenommen.svelte';
	import { allesAuspacken } from '#lib/mitnehmen.svelte.ts';
	import { kontoVergessen } from '#lib/testraum/abgleich.svelte.ts';

	import { ansichtBeenden } from '#lib/echt/ansichtWechsel.svelte.ts';
	import { inElternansicht } from '#lib/echt/elternansicht.ts';

	/* Das Konto oder seine Daten kamen nicht vom Server: kein Netz oder die Sitzung ist abgelaufen. */
	function neuEinloggen() {
		kontoVergessen();
		allesAuspacken();
		void goto(resolve('/einloggen'));
	}
</script>

<svelte:head><title>Keine Verbindung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Deine Daten sind gerade nicht da"
	untertitel="Der Server antwortet nicht, oder du bist nicht mehr eingeloggt. Verloren ist nichts."
/>
<div class="knoepfe">
	<Knopf onclick={() => location.reload()}>Noch einmal versuchen</Knopf>
	{#if inElternansicht()}
		<Knopf variante="neben" onclick={ansichtBeenden}>Elternansicht beenden</Knopf>
	{:else}
		<Knopf variante="neben" onclick={neuEinloggen}>Neu einloggen</Knopf>
	{/if}
</div>
{#if !inElternansicht()}<Mitgenommen />{/if}

<style>
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
</style>
