<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { aktuelleKiste } from '#lib/demo/materialkiste.svelte.ts';
	import { dingName, materialStatus } from '#lib/demo/materialkiste.ts';

	/*
	 * Kennzeichen neben einer Materialzeile (Block D, 15.12.): grün „haben
	 * wir“, gelb „fehlt: …“. Zeilen, die der Katalog nicht kennt, bekommen
	 * keins. Nur die Leitung (sie hat eine Kiste), nie im Druck.
	 */
	let { zeile }: { zeile: string } = $props();
	const kiste = $derived(aktuelleKiste());
	const status = $derived(kiste ? materialStatus(zeile, kiste) : null);
</script>

{#if status?.art === 'haben'}
	<span class="marke haben"><Icon name="circle-check" groesse={14} /> haben wir</span>
{:else if status?.art === 'fehlt'}
	<span class="marke fehlt"
		><Icon name="circle-alert" groesse={14} /> fehlt: {status.fehlt.map(dingName).join(', ')}</span
	>
{/if}

<style>
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
		vertical-align: middle;
	}
	.haben {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.fehlt {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		white-space: normal;
	}
	@media print {
		.marke {
			display: none;
		}
	}
</style>
