<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import NotfallDruck from '#lib/components/druck/NotfallDruck.svelte';
	import { notfallkarteOeffnen } from '#lib/demo/zustand.svelte.ts';
	import { druckWahl, druckWahlSetzen, type DruckFarbe } from '#lib/druckwahl.svelte.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';

	/*
	 * Notfallblatt drucken (H8): nur über diesen Dialog, nie mit Strg+P. Das
	 * Blatt gibt es nur während dieses einen Drucks. Für jede Karte, die aufs
	 * Papier kommt, steht ein Eintrag im Protokoll, wie beim Öffnen am Bildschirm.
	 */
	let { titel, kinder, stichtag }: { titel: string; kinder: readonly Kind[]; stichtag: string } =
		$props();

	let offen = $state(false);
	let druckt = $state(false);
	let farbe = $state<DruckFarbe>('sw');

	async function drucken() {
		druckWahlSetzen({ farbe });
		for (const k of kinder)
			if (gesundheitGueltig(k.einwilligung, stichtag)) notfallkarteOeffnen(k.id);
		druckt = true;
		await tick();
		window.print();
	}
</script>

<svelte:window onafterprint={() => (druckt = false)} />

<Knopf
	onclick={() => {
		farbe = druckWahl.farbe;
		offen = true;
	}}><Icon name="printer" groesse={18} />Notfallblatt</Knopf
>

<Bestaetigung
	bind:offen
	icon="heart-pulse"
	titel="Notfallblatt drucken?"
	bestaetigenText="Drucken"
	onbestaetigen={drucken}
>
	<div class="inhalt">
		<p>
			Mit Allergien, Medikamenten und Notfallnummern von {kinder.length}
			{kinder.length === 1 ? 'Kind' : 'Kindern'}. Nur für die Leitung: nicht liegen lassen und nach
			der Aktion vernichten. Der Druck wird protokolliert.
		</p>
		<KachelWahl
			bezeichnung="Farbe"
			bind:wert={farbe}
			optionen={[
				{ wert: 'sw', text: 'Schwarz-Weiß', icon: 'printer', hinweis: 'spart Tinte' },
				{ wert: 'bunt', text: 'Bunt', icon: 'palette', hinweis: 'Allergien in Rot' }
			]}
		/>
	</div>
</Bestaetigung>

{#if druckt}<NotfallDruck {titel} {kinder} {stichtag} bunt={farbe === 'bunt'} />{/if}

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-4);
	}
	p {
		margin: 0;
	}
</style>
