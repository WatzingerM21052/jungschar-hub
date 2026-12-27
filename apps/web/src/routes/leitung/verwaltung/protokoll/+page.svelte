<script lang="ts">
	import ProtokollEcht from '#lib/components/protokoll/ProtokollEcht.svelte';
	import ProtokollTest from '#lib/components/protokoll/ProtokollTest.svelte';
	import { geraet } from '#lib/testraum/art.ts';
</script>

{#if geraet.echt}<ProtokollEcht />{:else}<ProtokollTest />{/if}
