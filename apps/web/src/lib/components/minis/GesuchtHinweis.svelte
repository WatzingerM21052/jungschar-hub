<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';

	/*
	 * „Gesucht“-Hinweis auf „Meine Wochen“ (Rework P9f2b §0b.3): eine Zeile
	 * mit gestricheltem Rand, „3× werden Minis gesucht“, darunter die
	 * Kurzliste („Begräbnis, Hochzeit, eine Vertretung“) und „Ansehen“ →
	 * Reiter „Gesucht“. Ersetzt den Abschnitt „Vertretung gesucht“. Ohne
	 * Gesuchtes (anzahl 0) nichts.
	 */
	let {
		anzahl,
		kurz,
		onansehen
	}: {
		/** Dieselbe Zahl wie am Reiter „Gesucht (n)“. */
		anzahl: number;
		kurz: readonly string[];
		onansehen: () => void;
	} = $props();

	const uid = $props.id();
	const satz = $derived(
		anzahl === 1 ? '1\u00d7 wird ein Mini gesucht' : `${anzahl}\u00d7 werden Minis gesucht`
	);
</script>

{#if anzahl > 0}
	<section class="gesucht-hinweis theme-karte" aria-labelledby="gesucht-{uid}">
		<span class="kachel" aria-hidden="true"><Icon name="bell" groesse={20} /></span>
		<div class="worte">
			<h2 class="satz" id="gesucht-{uid}">{satz}</h2>
			{#if kurz.length}<p class="kurz">{kurz.join(', ')}</p>{/if}
		</div>
		<span class="knopf"
			><Knopf variante="neben" aria-label="Ansehen: {satz}" onclick={onansehen}>Ansehen</Knopf
			></span
		>
	</section>
{/if}

<style>
	/* Schmal (Handy): „Ansehen“ rutscht rechts unter den Text. */
	.gesucht-hinweis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	.kachel {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.worte {
		flex: 1 1 190px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.satz {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-lesen);
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.knopf {
		margin-left: auto;
	}
	.kurz {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
</style>
