<script lang="ts">
	import { resolve } from '$app/paths';
	import { gruppenMarke, type KalenderTermin } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatUhrzeit } from '#lib/format.ts';

	// nurGruppe: in der Leitungsansicht die Gruppe statt der Kinder der Familie zeigen.
	let { termin, nurGruppe = false }: { termin: KalenderTermin; nurGruppe?: boolean } = $props();

	const abgesagt = $derived(demo.abgesagt.includes(termin.id));
	const ortZeile = $derived([termin.ort, termin.hinweis].filter(Boolean).join(' · '));
</script>

<li class="zeile gruppe-{termin.gruppe}" class:abgesagt>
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
	<span class="marke"
		>{!nurGruppe && termin.fuer ? `für ${termin.fuer}` : gruppenMarke[termin.gruppe]}</span
	>
</li>

<style>
	.zeile {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto;
		gap: 12px;
		align-items: start;
		padding: 14px 16px;
		background: var(--flaeche);
		border-radius: 18px;
		border-left: 5px solid var(--gruppenfarbe);
	}
	.gruppe-fuechse {
		--gruppenfarbe: var(--farbe-petrol-700);
	}
	.gruppe-wichtel {
		--gruppenfarbe: var(--farbe-petrol-500);
	}
	.gruppe-minis {
		--gruppenfarbe: var(--farbe-ocker);
	}
	.gruppe-pfarre {
		--gruppenfarbe: var(--farbe-wappen-gruen);
	}
	.gruppe-aktion {
		--gruppenfarbe: var(--farbe-gelb);
	}
	.abgesagt .titel,
	.abgesagt .zeit {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.abgesagt-hinweis {
		align-self: flex-start;
		margin-top: 4px;
		font-size: 12px;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: var(--radius-pille);
		background: #fdecea;
		color: var(--farbe-warnung);
	}
	.zeit {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}
	.bis {
		font-weight: 400;
		font-size: 13px;
		color: var(--text-leise);
	}
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: 2px;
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
		font-size: 12px;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		color: var(--text-leise);
		white-space: nowrap;
	}
</style>
