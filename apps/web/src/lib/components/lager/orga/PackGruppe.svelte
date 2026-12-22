<!--
	Eine Kategorie der Packliste als Karte (20.12.2026): Symbol, Name, Zahl
	(fürs Team „x von y gepackt“ mit Balken), Posten mit Ziehgriff zum
	Umsortieren innerhalb der Kategorie. Material aus dem Programm ist fest
	(kein Griff, kein Entfernen).
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import Icon from '../../Icon.svelte';
	import type { IconName } from '../../../icons';
	import type { PackPosten } from '../../../demo/lagerorga';
	import { zieher } from '../../../ziehen.svelte';

	let {
		name,
		icon,
		posten,
		team = false,
		warn = false,
		fest = false,
		darf,
		gepackt,
		onhaken,
		onweg,
		onordnen
	}: {
		name: string;
		icon: IconName;
		posten: PackPosten[];
		/** Fürs Team: mit Haken zum Abhaken. */
		team?: boolean;
		/** „Bitte zu Hause lassen“: Warnfarbe. */
		warn?: boolean;
		/** Aus dem Programm: nicht umsortieren, nicht entfernen. */
		fest?: boolean;
		darf: boolean;
		gepackt: readonly string[];
		onhaken: (id: string, an: boolean) => void;
		onweg: (p: PackPosten) => void;
		onordnen: (ids: string[]) => void;
	} = $props();

	const uid = $props.id();
	// Eigene Kopie zum Ziehen; folgt der Liste, solange niemand zieht.
	let reihe = $state<PackPosten[]>([]);
	$effect(() => {
		const neu = posten;
		if (zieh.gezogen === null) reihe = [...neu];
	});

	let liste = $state<HTMLOListElement>();
	const zieh = zieher({
		liste: () => reihe,
		name: 'Posten',
		griff: (i) => liste?.querySelector<HTMLElement>(`[data-griff-pack="${i}"]`),
		geaendert: () => onordnen(reihe.map((p) => p.id))
	});
	const ziehbar = $derived(darf && !fest && posten.length > 1);
	const fertig = $derived(posten.filter((p) => gepackt.includes(p.id)).length);
</script>

<section class={['gruppe', { warn }]} aria-labelledby="{uid}-kopf">
	<header class="kopf">
		<span class="symbol" aria-hidden="true"><Icon name={icon} groesse={18} /></span>
		<h3 id="{uid}-kopf">{name}</h3>
		<span class="zahl-rechts">
			{#if team}
				{fertig} von {posten.length}
			{:else}
				{posten.length}
			{/if}
		</span>
	</header>
	{#if team}
		<span class="fortschritt" aria-hidden="true">
			<span style:width="{posten.length ? (fertig / posten.length) * 100 : 0}%"></span>
		</span>
	{/if}
	{#if ziehbar}<p class="unsichtbar" aria-live="polite">{zieh.ansage}</p>{/if}
	<ol class="posten-liste" bind:this={liste}>
		{#each reihe as p, i (p.id)}
			{@const an = gepackt.includes(p.id)}
			<li
				class={['posten', { an: team && an, zieht: zieh.gezogen === i }]}
				style:transform={zieh.gezogen === i && zieh.zugY ? `translateY(${zieh.zugY}px)` : undefined}
				animate:flip={{ duration: zieh.dauer(i) }}
			>
				{#if ziehbar}
					<button
						type="button"
						class="griff"
						aria-label="{p.text} verschieben, Stelle {i + 1} von {reihe.length}"
						data-griff-pack={i}
						onpointerdown={(ev) => zieh.runter(ev, i)}
						onkeydown={(ev) => zieh.taste(ev, i)}><Icon name="grip-vertical" groesse={16} /></button
					>
				{/if}
				{#if team}
					<label class="haken">
						<input
							type="checkbox"
							checked={an}
							disabled={!darf}
							onchange={(e) => onhaken(p.id, e.currentTarget.checked)}
						/>
						<span class="text">{p.text}</span>
					</label>
				{:else}
					<span class="text">{p.text}</span>
				{/if}
				{#if darf && !fest}
					<button
						type="button"
						class="weg"
						aria-label="Entfernen: {p.text}"
						onclick={() => onweg(p)}><Icon name="x" groesse={16} /></button
					>
				{/if}
			</li>
		{/each}
	</ol>
</section>

<style>
	.gruppe {
		break-inside: avoid;
		margin: 0 0 var(--abstand-3);
		padding: 12px 12px 6px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.gruppe.warn {
		border-color: var(--warnung-rand);
		background: color-mix(in srgb, var(--warnung-flaeche) 55%, var(--flaeche));
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 6px;
	}
	.symbol {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 10px;
		background: color-mix(in srgb, var(--akzent) 12%, var(--flaeche));
		color: var(--akzent);
	}
	.warn .symbol {
		background: color-mix(in srgb, var(--warnung-rand) 18%, var(--flaeche));
		color: var(--warnung-dunkel);
	}
	h3 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: 1rem;
		overflow-wrap: anywhere;
	}
	.zahl-rechts {
		color: var(--text-leise);
		font-size: var(--text-klein);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.fortschritt {
		display: block;
		height: 6px;
		margin: 0 0 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
		overflow: hidden;
	}
	.fortschritt span {
		display: block;
		height: 100%;
		background: var(--akzent);
		transition: width 0.3s ease;
	}
	.posten-liste {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.posten {
		position: relative;
		display: flex;
		align-items: center;
		gap: 2px;
		min-height: 44px;
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
	}
	.warn .posten {
		background: transparent;
	}
	.posten + .posten {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
	}
	.posten.zieht {
		z-index: 2;
		background: var(--flaeche);
		box-shadow: var(--schatten-schwebend);
	}
	.griff,
	.weg {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 40px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.griff {
		touch-action: none;
		cursor: grab;
	}
	.griff:hover,
	.weg:hover {
		background: color-mix(in srgb, var(--text) 8%, transparent);
		color: var(--text);
	}
	.weg {
		opacity: 0.55;
	}
	.posten:hover .weg,
	.weg:focus-visible {
		opacity: 1;
	}
	.haken {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 10px;
		min-width: 0;
		min-height: 44px;
		padding: 2px 6px;
		cursor: pointer;
	}
	.haken input {
		flex: none;
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.text {
		flex: 1;
		min-width: 0;
		padding: 0 6px;
		overflow-wrap: anywhere;
	}
	.haken .text {
		padding: 0;
	}
	.an .text {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	@media (hover: none) {
		.weg {
			opacity: 1;
		}
	}
</style>
