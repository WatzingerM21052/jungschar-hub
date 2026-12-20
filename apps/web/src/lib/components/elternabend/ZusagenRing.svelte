<!--
	Rückmeldungen zum Elternabend als Ring (Block F2): grün kommen, grau
	kommen nicht, der Rest offen. Die Zahlen stehen daneben, der Ring selbst
	ist Schmuck (aria-hidden), damit Screenreader nur die Zahlen hören.
-->
<script lang="ts">
	import type { ZusagenStand } from '../../elternbriefe/elternabend';

	let { stand, groesse = 96 }: { stand: ZusagenStand; groesse?: number } = $props();

	const R = 15.9155; // Umfang 100: Anteile direkt in Prozent
	const anteil = (n: number) => (stand.gesamt ? (n / stand.gesamt) * 100 : 0);
	const ja = $derived(anteil(stand.ja));
	const nein = $derived(anteil(stand.nein));
</script>

<div class="ring-zeile">
	<svg class="ring" width={groesse} height={groesse} viewBox="0 0 40 40" aria-hidden="true">
		<circle class="spur" cx="20" cy="20" r={R} />
		{#if ja > 0}
			<circle
				class="ja"
				cx="20"
				cy="20"
				r={R}
				stroke-dasharray="{ja} {100 - ja}"
				stroke-dashoffset="25"
			/>
		{/if}
		{#if nein > 0}
			<circle
				class="nein"
				cx="20"
				cy="20"
				r={R}
				stroke-dasharray="{nein} {100 - nein}"
				stroke-dashoffset={25 - ja}
			/>
		{/if}
		<text x="20" y="21.5" class="mitte">{stand.ja}</text>
		<text x="20" y="27" class="mitte-klein">{stand.ja === 1 ? 'kommt' : 'kommen'}</text>
	</svg>
	<ul class="zahlen">
		<li data-art="ja">
			<span class="punkt"></span><b>{stand.ja}</b>
			{stand.ja === 1 ? 'kommt' : 'kommen'}
		</li>
		<li data-art="nein">
			<span class="punkt"></span><b>{stand.nein}</b>
			{stand.nein === 1 ? 'kommt' : 'kommen'} nicht
		</li>
		<li data-art="offen"><span class="punkt"></span><b>{stand.offen}</b> noch offen</li>
	</ul>
</div>

<style>
	.ring-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-4);
	}
	.ring {
		flex: none;
	}
	circle {
		fill: none;
		stroke-width: 4.2;
	}
	.spur {
		stroke: color-mix(in srgb, var(--text) 12%, transparent);
	}
	.ja {
		stroke: var(--erfolg, #1d7a46);
		stroke-linecap: butt;
	}
	.nein {
		stroke: color-mix(in srgb, var(--text) 45%, transparent);
	}
	.mitte {
		fill: var(--text);
		font-size: 11px;
		font-weight: 800;
		text-anchor: middle;
	}
	.mitte-klein {
		fill: var(--text-leise);
		font-size: 4.2px;
		font-weight: 700;
		text-anchor: middle;
	}
	.zahlen {
		display: grid;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 15px;
	}
	.zahlen li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.punkt {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	[data-art='ja'] .punkt {
		background: var(--erfolg, #1d7a46);
	}
	[data-art='nein'] .punkt {
		background: color-mix(in srgb, var(--text) 45%, transparent);
	}
	[data-art='offen'] .punkt {
		border: 2px solid color-mix(in srgb, var(--text) 25%, transparent);
	}
</style>
