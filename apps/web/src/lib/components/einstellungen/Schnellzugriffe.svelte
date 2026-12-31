<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import {
		SCHNELL_MAX,
		schnellAn,
		schnellAnSetzen,
		schnellWahlSetzen
	} from '#lib/darstellung/schnellzugriffe.svelte.ts';
	import {
		meineSchnellwege,
		moeglicheWege,
		schnellOrt,
		standardWege
	} from '#lib/demo/schnellwege.svelte.ts';

	/* Einstellungen → „Listen und Seiten“: eigene Schnellzugriffe (0033), freiwillig. */
	const ort = $derived(schnellOrt());
	const jetzt = $derived(meineSchnellwege(ort));
	const alle = $derived(moeglicheWege(ort));
	// Zwei ältere Ansichten des Leitungsraums haben keine Werkzeug-Kacheln.
	const ohneKacheln = $derived(
		ort === 'leitung' && ['klassisch', 'spalten'].includes(design('leitungsraum'))
	);
	let offen = $state(false);
	let wahl = $state<string[]>([]);

	function oeffnen() {
		wahl = jetzt.map((w) => w.id);
		offen = true;
	}
	function tippen(id: string) {
		if (wahl.includes(id)) wahl = wahl.filter((w) => w !== id);
		else if (wahl.length < SCHNELL_MAX) wahl = [...wahl, id];
	}
	const voll = $derived(wahl.length >= SCHNELL_MAX);
</script>

<div class="karte">
	<Schalter
		id="schnellzugriffe"
		label="Eigene Schnellzugriffe"
		beschreibung={ort === 'leitung'
			? 'Such dir aus, welche vier Werkzeuge im Leitungsraum stehen.'
			: 'Bis zu vier Wege, die du oft brauchst, auf der Startseite.'}
		bind:an={() => schnellAn(), (an) => schnellAnSetzen(an)}
	/>
	{#if schnellAn()}
		<div class="stand">
			<span>{jetzt.map((w) => w.kurz).join(', ')}</span>
			<Knopf onclick={oeffnen}><Icon name="pencil" groesse={18} />Auswählen</Knopf>
		</div>
		{#if ohneKacheln}
			<p class="leise">
				Deine Ansicht des Leitungsraums zeigt keine Werkzeuge. Unter „Designs gestalten“ kannst du
				eine andere wählen.
			</p>
		{/if}
	{/if}
</div>

<Bestaetigung
	bind:offen
	titel="Schnellzugriffe"
	icon="zap"
	groesse="mittel"
	bestaetigenText="Übernehmen"
	pruefen={() => wahl.length > 0}
	onbestaetigen={() => schnellWahlSetzen(ort, wahl)}
>
	<div class="kopfzeile">
		<p role="status">
			{wahl.length === 0
				? 'Wähl mindestens einen aus.'
				: voll
					? 'Vier sind gewählt. Zum Tauschen tipp zuerst einen weg.'
					: `${wahl.length} von ${SCHNELL_MAX} gewählt`}
		</p>
		<button
			type="button"
			class="standard"
			onclick={() => (wahl = standardWege(ort).map((w) => w.id))}>Standard</button
		>
	</div>
	<div class="wahl" role="group" aria-label="Schnellzugriffe">
		{#each alle as w (w.id)}
			{@const platz = wahl.indexOf(w.id) + 1}
			<button
				type="button"
				aria-pressed={platz > 0}
				aria-disabled={voll && !platz}
				onclick={() => tippen(w.id)}
			>
				<Icon name={w.icon} groesse={18} />
				<span>{w.kurz}</span>
				{#if platz}<b aria-hidden="true">{platz}</b>{/if}
			</button>
		{/each}
	</div>
</Bestaetigung>

<style>
	.stand,
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.stand {
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.stand span,
	.leise {
		color: var(--text-leise);
	}
	p {
		margin: 0;
	}
	.leise {
		padding-top: var(--abstand-2);
		font-size: var(--text-klein);
	}
	.standard {
		min-height: 44px;
		padding: 0;
		border: none;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.wahl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
		gap: var(--abstand-2);
		padding-top: var(--abstand-2);
	}
	.wahl button {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
		min-height: 48px;
		padding: var(--abstand-1) 10px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		line-height: 1.2;
		text-align: left;
		cursor: pointer;
	}
	.wahl button > :global(svg) {
		flex: none;
	}
	.wahl button span {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.wahl button:hover:not([aria-disabled='true']) {
		border-color: var(--akzent);
	}
	.wahl button[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-weight: 700;
	}
	.wahl button[aria-disabled='true'] {
		color: var(--text-leise);
		cursor: default;
	}
	b {
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-klein);
	}
</style>
