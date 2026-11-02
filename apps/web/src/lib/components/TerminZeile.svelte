<script lang="ts">
	import { resolve } from '$app/paths';
	import KindMarke from './KindMarke.svelte';
	import { eigeneKinder, kinderFuer } from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit } from '#lib/format.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';

	// nurGruppe: in der Leitungsansicht die Gruppe statt der Kinder der Familie zeigen.
	let { termin, nurGruppe = false }: { termin: KalenderTermin; nurGruppe?: boolean } = $props();

	const abgesagt = $derived(demo.abgesagt.includes(termin.id));
	// Welche eigenen Kinder betrifft der Termin? Die Leitung sieht nur die Gruppe.
	const kinder = $derived(nurGruppe ? [] : kinderFuer(termin, eigeneKinder()));
	// „Jonas · Minis“ bzw. „Lena, Jonas · Gruppe Füchse“
	const markenText = $derived(
		(kinder.length ? `${kinder.map((k) => k.vorname).join(', ')} · ` : '') +
			gruppenMarke(termin.gruppe)
	);
	const ortZeile = $derived([termin.ort, termin.hinweis].filter(Boolean).join(' · '));
</script>

<!-- Klasse gruppe-<id> nur als Kennung (Tests), die Farbe kommt aus gruppenFarbe(). -->
<li
	class="zeile gruppe-{termin.gruppe}"
	class:abgesagt
	style="--gruppenfarbe: {gruppenFarbe(termin.gruppe)}"
>
	<span class="zeit">
		{formatUhrzeit(termin.start)}{#if termin.ende}<span class="bis"
				>–{formatUhrzeit(termin.ende)}</span
			>{/if}
	</span>
	<span class="inhalt">
		<span class="titel">
			{#if termin.aktionId}
				<a href={resolve('/aktionen/[id]', { id: termin.aktionId })}>{termin.titel}</a>
			{:else}
				{termin.titel}
			{/if}
		</span>
		<span class="ort">{ortZeile}</span>
		{#if abgesagt}<span class="abgesagt-hinweis">Abgesagt</span>{/if}
	</span>
	<span class="marke">
		{#each kinder as kind (kind.id)}<KindMarke {kind} groesse={18} />{/each}
		<span>{markenText}</span>
	</span>
</li>

<style>
	.zeile {
		display: grid;
		/* Schmal: Marke unter dem Text, damit der Titel nicht gequetscht wird. */
		grid-template-columns: 64px minmax(0, 1fr);
		grid-template-areas: 'zeit inhalt' 'zeit marke';
		gap: var(--abstand-2) var(--abstand-3);
		align-items: start;
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		/* Gruppenfarbe aus `gruppenFarbe()` (B1 §1), gleich wie der Kalender-Punkt. */
		border-left: 5px solid var(--gruppenfarbe);
	}
	.abgesagt .titel,
	.abgesagt .zeit {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.abgesagt-hinweis {
		align-self: flex-start;
		margin-top: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.zeit {
		grid-area: zeit;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}
	.bis {
		font-weight: 400;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.inhalt {
		grid-area: inhalt;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.titel {
		font-weight: 700;
	}
	.ort {
		font-size: 14px;
		color: var(--text-leise);
	}
	.marke {
		grid-area: marke;
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		color: var(--text-leise);
		white-space: nowrap;
	}
	@media (min-width: 640px) {
		.zeile {
			grid-template-columns: 64px minmax(0, 1fr) auto;
			grid-template-areas: 'zeit inhalt marke';
		}
	}
</style>
