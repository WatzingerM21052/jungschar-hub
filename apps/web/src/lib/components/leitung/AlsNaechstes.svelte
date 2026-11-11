<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';

	/*
	 * „Als Nächstes“ im Leitungsraum (Rework P7, Spez. §2.1): der nächste Termin
	 * mit Tag, Uhrzeit, Titel und Ort, das Ganze ein Link in den Kalender. Welcher
	 * Termin das ist, entscheidet die Seite.
	 */
	let { termin }: { termin: KalenderTermin | undefined } = $props();
	const uid = $props.id();
</script>

<section class="karte" aria-labelledby="{uid}-titel">
	<h2 id="{uid}-titel" class="ueberzeile">Als Nächstes</h2>
	{#if termin}
		<a
			class="termin"
			href={resolve('/kalender')}
			style="--gruppenfarbe: {gruppenFarbe(termin.gruppe)}"
		>
			<span class="wann">{formatTag(termin.start)} · {formatUhrzeit(termin.start)}</span>
			<strong class="titel">{termin.titel}</strong>
			<span class="wo">{[termin.ort, gruppenMarke(termin.gruppe)].filter(Boolean).join(' · ')}</span
			>
		</a>
	{:else}
		<p class="nichts">
			<Icon name="calendar" groesse={20} />
			<span>Diese Woche nichts geplant</span>
		</p>
	{/if}
</section>

<style>
	.karte {
		height: 100%;
		padding: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		display: flex;
		flex-direction: column;
	}
	.ueberzeile {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.termin {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-height: 44px;
		padding: var(--abstand-1) var(--abstand-3);
		border-left: 5px solid var(--gruppenfarbe);
		border-radius: var(--radius-klein);
		color: var(--text);
		text-decoration: none;
	}
	.termin:hover {
		background: var(--akzent-hell);
	}
	.wann {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
		font-variant-numeric: tabular-nums;
	}
	.titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
		line-height: 1.2;
	}
	.wo {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.nichts {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		min-height: 44px;
		color: var(--text-leise);
	}
</style>
