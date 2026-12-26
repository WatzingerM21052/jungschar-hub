<script lang="ts">
	import VerwaltungEcht from '#lib/components/verwaltung/VerwaltungEcht.svelte';
	import VerwaltungTest from '#lib/components/verwaltung/VerwaltungTest.svelte';
	import { geraet } from '#lib/testraum/art.ts';
</script>

{#if geraet.echt}<VerwaltungEcht />{:else}<VerwaltungTest />{/if}
