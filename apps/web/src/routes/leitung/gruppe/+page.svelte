<script lang="ts">
	import GruppeEcht from '#lib/components/gruppe/GruppeEcht.svelte';
	import GruppeTest from '#lib/components/gruppe/GruppeTest.svelte';
	import { geraet } from '#lib/testraum/art.ts';
</script>

{#if geraet.echt}<GruppeEcht />{:else}<GruppeTest />{/if}
