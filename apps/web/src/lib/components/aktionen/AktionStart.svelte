<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	/* Womit eine neue Aktion beginnt: Angefangenes, leer oder von einer anderen. */
	let {
		angefangen,
		fruehere,
		onweiter,
		onleer,
		onfrueher
	}: {
		angefangen: { titel: string; zeit: number } | null;
		/** Die neuesten zuerst. */
		fruehere: readonly AktionDetail[];
		onweiter: () => void;
		onleer: () => void;
		onfrueher: (a: AktionDetail) => void;
	} = $props();

	const uid = $props.id();
	const GLEICH = 3;
	const wann = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit'
	});
</script>

{#snippet wahl(icon: 'pen-line' | 'plus' | 'copy', titel: string, text: string, los: () => void)}
	<button type="button" onclick={los}>
		<span class="icon" aria-hidden="true"><Icon name={icon} groesse={20} /></span>
		<span class="worte"><b>{titel}</b><small>{text}</small></span>
		<Icon name="chevron-right" groesse={18} />
	</button>
{/snippet}

<div class="start">
	{#if angefangen}
		{@render wahl(
			'pen-line',
			'Weitermachen',
			`${angefangen.titel ? `„${angefangen.titel}“` : 'Aktion ohne Namen'}, zuletzt ${wann.format(angefangen.zeit)}`,
			onweiter
		)}
	{/if}
	{@render wahl('plus', 'Leer beginnen', 'Alles selbst eintragen', onleer)}
	{#if fruehere.length}
		<section aria-labelledby="frueher-{uid}">
			<h3 id="frueher-{uid}">Von einer anderen Aktion</h3>
			<p>Übernimmt alles außer den Terminen.</p>
			{#each fruehere.slice(0, GLEICH) as a (a.id)}
				{@render wahl('copy', a.titel, zeitraumText(a), () => onfrueher(a))}
			{/each}
			{#if fruehere.length > GLEICH}
				<Klappwahl
					art="feld"
					aria-label="Weitere Aktionen"
					platzhalter="Weitere Aktionen"
					wert=""
					optionen={fruehere
						.slice(GLEICH)
						.map((a) => ({ wert: a.id, text: `${a.titel} (${a.beginn.slice(0, 4)})` }))}
					onwahl={(id) => {
						const a = fruehere.find((x) => x.id === id);
						if (a) onfrueher(a);
					}}
				/>
			{/if}
		</section>
	{/if}
</div>

<style>
	.start,
	section {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		color: var(--text);
	}
	section {
		margin-top: var(--abstand-3);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-h3);
		font-weight: 700;
	}
	p {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	button {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 60px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	button:hover {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: var(--radius-klein);
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.worte {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	small {
		display: block;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
