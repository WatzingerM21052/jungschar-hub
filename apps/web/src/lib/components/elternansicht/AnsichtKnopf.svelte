<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { ansichtGruppen } from '#lib/echt/ansichtWechsel.svelte.ts';
	import { inElternansicht } from '#lib/echt/elternansicht.ts';
	import AnsichtDialog from './AnsichtDialog.svelte';

	/* „So sehen es Eltern“ bei Aktionen und Briefen, nur für die Leitung im echten Konto. */
	let { ziel, nur }: { ziel: string; nur?: readonly string[] } = $props();
	const da = $derived(
		!inElternansicht() && ansichtGruppen().some((g) => !nur || nur.includes(g.id))
	);
	let offen = $state(false);
</script>

{#if da}
	<Knopf
		class="ansicht-knopf"
		aria-label="So sehen es Eltern"
		title="So sehen es Eltern"
		onclick={() => (offen = true)}
		><Icon name="eye" groesse={18} /><span class="text">So sehen es Eltern</span></Knopf
	>
	<AnsichtDialog bind:offen {ziel} {nur} />
{/if}

<style>
	/* Am Handy nur das Auge, sonst brechen die Knöpfe daneben um. */
	@media (max-width: 599px) {
		:global(.ansicht-knopf) {
			width: 44px;
			min-width: 44px;
			padding: 0;
			justify-content: center;
		}
		.text {
			display: none;
		}
	}
</style>
