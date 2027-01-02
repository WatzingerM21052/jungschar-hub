<script lang="ts">
	import StammblattEcht from '#lib/components/gruppe/StammblattEcht.svelte';
	import StammblattTest from '#lib/components/gruppe/StammblattTest.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#if geraet.echt}<StammblattEcht kindId={data.kindId} />{:else}<StammblattTest {data} />{/if}
