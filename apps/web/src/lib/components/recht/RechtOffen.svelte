<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT_HINWEIS, rechtOffen, type RechtSeite } from '#lib/recht.ts';

	/*
	 * Kasten „Mustertext“ oben auf jeder Rechtsseite: sagt, dass der Text ein
	 * Muster ist, und zählt die offenen Stellen (fehlt / prüfen), jede mit
	 * Sprung zum Abschnitt. Fällt mit dem geprüften Text weg.
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const offen = $derived(rechtOffen(seite));
	const fehlt = $derived(offen.filter((o) => o.art === 'fehlt').length);
	const pruefen = $derived(offen.length - fehlt);
	const abschnitte = $derived([
		...new Map(offen.map((o) => [o.abschnitt.id, o.abschnitt])).values()
	]);
</script>

<aside class="offen" aria-label="Mustertext">
	<p class="kopf">
		<Icon name="notebook-pen" groesse={18} />
		<span>{RECHT_HINWEIS}</span>
	</p>
	{#if offen.length}
		<p class="zahlen">
			<span class="marke fehlt">{fehlt} fehlt</span>
			<span class="marke pruefen">{pruefen} prüfen</span>
			<span class="in">in</span>
			{#each abschnitte as a, i (a.id)}<a href="#{a.id}">{a.titel}</a
				>{#if i < abschnitte.length - 1}<span class="trenn" aria-hidden="true">·</span>{/if}{/each}
		</p>
	{/if}
</aside>

<style>
	.offen {
		display: grid;
		gap: 8px;
		padding: 12px 14px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, #c98a12 9%, var(--flaeche));
		box-shadow: inset 0 0 0 1px color-mix(in srgb, #c98a12 35%, transparent);
		font-size: var(--text-klein);
		line-height: 1.5;
	}
	.kopf {
		margin: 0;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 8px;
		align-items: start;
	}
	.kopf :global(svg) {
		margin-top: 1px;
		color: #9a6a0a;
	}
	:global(:root[data-modus='dunkel']) .kopf :global(svg) {
		color: #e5b85a;
	}
	.zahlen {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 6px;
		padding-left: 26px;
	}
	.marke {
		padding: 0 7px;
		border-radius: 4px;
		color: #fff;
		font-size: 12px;
		font-weight: 700;
	}
	.marke.fehlt {
		background: var(--farbe-wappen-rot);
	}
	.marke.pruefen {
		background: #9a6a0a;
	}
	.in,
	.trenn {
		color: var(--text-leise);
	}
	a {
		color: inherit;
	}
</style>
