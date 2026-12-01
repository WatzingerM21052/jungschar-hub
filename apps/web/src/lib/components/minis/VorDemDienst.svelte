<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { und } from '#lib/minis/dran.ts';

	/*
	 * Karte „Vor dem Dienst“ (Rework P9f2b, Spez. §1.2): ein Einschub in der
	 * „Nächsten Dienstwoche“ auf /minis (nicht auf der Startseite) und als
	 * Vorschau in der Einstellung der Leitung. Text der Leitung, je eigenem Kind
	 * die Gewandgröße, dazu der Obermini des Teams (keiner: Zeile fehlt). In der
	 * Dienstkarte steht der Zeitraum schon, darum zeigt ihn nur die Vorschau.
	 */
	let {
		text,
		zeitraum,
		kinder,
		oberminis,
		fuerKind,
		vorschau = false
	}: {
		text: string;
		zeitraum: string;
		kinder: { name: string; gewand?: string }[];
		oberminis: string[];
		/** Eltern bzw. mehrere Kinder: je Zeile der Name davor. */
		fuerKind: boolean;
		vorschau?: boolean;
	} = $props();

	const uid = $props.id();
	// Svelte kürzt Leerraum an Blockrändern: Trenner als Ausdruck.
	const TRENNER = ' · ';
	const gewandZeile = (k: { gewand?: string }) =>
		k.gewand === undefined ? 'Gewandgröße noch nicht eingetragen' : `Gewand: ${k.gewand}`;
</script>

<section
	class="vor-dienst"
	class:vorschau
	aria-labelledby={vorschau ? undefined : `vor-dienst-${uid}`}
	aria-label={vorschau ? 'Vorschau: Vor dem Dienst' : undefined}
>
	<h3 id="vor-dienst-{uid}">Vor dem Dienst</h3>
	{#if vorschau}<p class="leise">{zeitraum}</p>{/if}
	<p class="text">{text}</p>
	<ul class="zeilen">
		{#each kinder as k, i (i)}
			<li>
				<span class="icon" aria-hidden="true"><Icon name="shirt" groesse={16} /></span>
				<span>{fuerKind ? `${k.name}${TRENNER}${gewandZeile(k)}` : gewandZeile(k)}</span>
			</li>
		{/each}
		{#if oberminis.length}
			<li>
				<span class="icon" aria-hidden="true"><Icon name="star" groesse={16} /></span>
				<span>Obermini: {und(oberminis)}</span>
			</li>
		{/if}
	</ul>
</section>

<style>
	.vor-dienst {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-2) var(--abstand-3);
		/* Hinweis, keine Warnung (Review K6): Rand wie AufgabenKarte. */
		border: 1px solid color-mix(in srgb, var(--hinweis) 55%, var(--flaeche));
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		min-width: 0;
	}
	.vorschau {
		border-style: dashed;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	p {
		margin: 0;
		font-size: var(--text-klein);
		overflow-wrap: anywhere;
	}
	.leise {
		opacity: 0.85;
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.zeilen li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.icon {
		display: inline-flex;
		flex: none;
	}
</style>
