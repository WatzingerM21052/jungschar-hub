<script lang="ts">
	import { tick } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { RITUAL_ART_TEXT, passtAn, startRituale } from '#lib/demo/rituale.ts';

	/*
	 * Ritual oder Impuls für eine Phase wählen (Block D, 15.12.), neben den
	 * Spielen. Höchstens eins je Phase. Die Liste zeigt nur, was an diese
	 * Stelle passt (Einstieg in der ersten Phase, Abschluss in der letzten)
	 * und zum Alter der Stunde.
	 */
	let {
		ritual = $bindable(),
		name,
		stelle,
		alterVon,
		alterBis
	}: {
		ritual?: string;
		name: string;
		stelle: 'einstieg' | 'abschluss' | 'mitte';
		alterVon: number | null;
		alterBis: number | null;
	} = $props();

	const gewaehlt = $derived(ritual ? startRituale.find((r) => r.id === ritual) : undefined);
	const passend = $derived(
		startRituale.filter(
			(r) =>
				passtAn(r, stelle) &&
				(alterVon == null || r.alterBis >= alterVon) &&
				(alterBis == null || r.alterVon <= alterBis)
		)
	);
	const vorschlaege = $derived(
		passend.map((r) => ({ wert: r.titel, gruppe: `${RITUAL_ART_TEXT[r.art]}e` }))
	);

	let suchen = $state(false);
	let suche = $state('');
	let knopf = $state<HTMLButtonElement>();
	let wurzel = $state<HTMLElement>();

	async function oeffnen() {
		suchen = true;
		await tick();
		wurzel?.querySelector('input')?.focus();
	}
	async function schliessen() {
		suchen = false;
		suche = '';
		await tick();
		knopf?.focus();
	}
	function waehlen(titel: string) {
		const r = passend.find((x) => x.titel === titel);
		if (!r) return;
		ritual = r.id;
		void schliessen();
	}
</script>

<div class="ritual-wahl">
	{#if gewaehlt}
		<div class="gewaehlt">
			<Icon name={gewaehlt.art === 'impuls' ? 'church' : 'flame'} groesse={16} />
			<span
				><strong>{gewaehlt.titel}</strong>
				<small>{RITUAL_ART_TEXT[gewaehlt.art]} · {gewaehlt.minuten} Min</small></span
			>
			<button
				type="button"
				class="werkzeug-knopf"
				aria-label="Ritual „{gewaehlt.titel}“ aus {name} entfernen"
				title="Entfernen"
				onclick={() => (ritual = undefined)}><Icon name="x" groesse={16} /></button
			>
		</div>
		<!-- Block-D-Rest (19.12.): Nach dem Verschieben kann ein Abschluss-Ritual vorne stehen. -->
		{#if !passtAn(gewaehlt, stelle)}
			<p class="stelle-hinweis" role="status">
				<Icon name="triangle-alert" groesse={14} />
				Passt eher {gewaehlt.wann === 'abschluss' ? 'an den Schluss' : 'an den Anfang'} der Stunde.
			</p>
		{/if}
	{:else if suchen}
		<!-- Escape schließt nur die Suche, wie in der Spiele-Auswahl. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<div
			class="suche"
			bind:this={wurzel}
			role="group"
			aria-label="Ritual für {name} suchen"
			onkeydown={(e) => {
				if (e.key === 'Escape' && !e.defaultPrevented) {
					e.preventDefault();
					e.stopPropagation();
					void schliessen();
				}
			}}
		>
			<Auswahlfeld
				icon="search"
				aria-label="Ritual suchen ({name})"
				listeName="Passende Rituale und Impulse"
				placeholder="Ritual suchen …"
				{vorschlaege}
				bind:wert={suche}
				onwahl={waehlen}
			/>
			<button type="button" class="werkzeug-knopf" aria-label="Suche schließen" onclick={schliessen}
				><Icon name="x" groesse={18} /></button
			>
		</div>
	{:else}
		<button type="button" class="hinzu" bind:this={knopf} onclick={oeffnen}>
			<Icon name="flame" groesse={16} /> Ritual hinzufügen
		</button>
	{/if}
</div>

<style>
	.stelle-hinweis {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 4px 0 0;
		font-size: var(--text-klein);
		color: var(--hinweis-text);
	}
	.gewaehlt {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		padding: 4px 4px 4px var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--warnung);
		background: color-mix(in srgb, var(--warnung-flaeche) 55%, var(--flaeche));
	}
	.gewaehlt :global(svg) {
		color: var(--warnung-dunkel);
	}
	.gewaehlt span {
		display: grid;
		line-height: 1.25;
	}
	small {
		color: var(--text-leise);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.suche > :global(:first-child) {
		flex: 1;
		min-width: 0;
	}
	.werkzeug-knopf {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--text-leise);
		cursor: pointer;
	}
	.werkzeug-knopf:hover {
		background: var(--flaeche-zart);
		color: var(--text);
	}
	.hinzu {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px dashed var(--warnung);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--warnung-dunkel);
		font: inherit;
		font-weight: 700;
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.hinzu:hover {
		background: var(--warnung-flaeche);
	}
	.hinzu:focus-visible,
	.werkzeug-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
