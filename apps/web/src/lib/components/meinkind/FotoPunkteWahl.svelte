<script lang="ts">
	import Schalter from '#lib/components/Schalter.svelte';
	import {
		FOTO_HINWEIS_GALERIE,
		FOTO_PUNKTE,
		fotoVoraussetzung,
		type FotoPunkt
	} from '#lib/verwaltung/fotos.ts';

	/*
	 * Die sieben Foto-Punkte zum Wählen (Design-Runde D2, Spez. §3): oben der
	 * Hauptschalter F1, darunter „Wo dürfen Fotos gezeigt werden?“ mit F2, F7
	 * (eingerückt unter F2), F3, F4, F5, dann F6. Ein Unterpunkt ist gesperrt
	 * und steht aus, solange seine Voraussetzung fehlt; die Wahl bleibt aber
	 * gemerkt und kommt zurück, sobald die Voraussetzung wieder da ist.
	 * Gespeichert wird erst beim Aufrufer, bereinigt (`fotosBereinigt`).
	 * Genutzt im Foto-Dialog und im Papier-Formular.
	 */
	let {
		punkte = $bindable([]),
		vergleich
	}: {
		punkte?: FotoPunkt[];
		/** Kleine Zeile unter einem Punkt, z. B. bei 14–17 „Eltern: ja · du: nein → gilt: nein“. */
		vergleich?: (punkt: FotoPunkt) => string | undefined;
	} = $props();

	const uid = $props.id();
	const menge = $derived(new Set(punkte));
	const text = (p: FotoPunkt) => FOTO_PUNKTE.find((x) => x.punkt === p)!.text;
	const frei = (p: FotoPunkt) => fotoVoraussetzung(p, menge);

	function setzen(p: FotoPunkt, an: boolean) {
		punkte = an ? [...punkte.filter((x) => x !== p), p] : punkte.filter((x) => x !== p);
	}
</script>

{#snippet punkt(p: FotoPunkt, beschreibung?: string)}
	{@const zeile = vergleich?.(p)}
	<Schalter
		id="{uid}-{p}"
		label={text(p)}
		{beschreibung}
		gesperrt={!frei(p)}
		bind:an={() => menge.has(p) && frei(p), (an: boolean) => setzen(p, an)}
	/>
	{#if zeile}<p class="vergleich" data-punkt={p}>{zeile}</p>{/if}
{/snippet}

<div class="wahl">
	{@render punkt('F1')}
	<h3 class="ueberschrift">Wo dürfen Fotos gezeigt werden?</h3>
	{@render punkt('F2', FOTO_HINWEIS_GALERIE)}
	<div class="eingerueckt">{@render punkt('F7')}</div>
	{@render punkt('F3')}
	{@render punkt('F4')}
	{@render punkt('F5')}
	<div class="vorname">{@render punkt('F6')}</div>
</div>

<style>
	.wahl {
		display: grid;
		min-width: 0;
		color: var(--text);
	}
	.ueberschrift {
		margin: 0;
		padding: 14px 0 2px;
		border-top: 1px solid var(--farbe-linie);
		font-size: 15px;
	}
	.eingerueckt {
		padding-left: 20px;
	}
	.vorname {
		margin-top: 6px;
	}
	.vergleich {
		margin: -8px 0 10px;
		font-size: 13px;
		color: var(--text-leise);
	}
</style>
