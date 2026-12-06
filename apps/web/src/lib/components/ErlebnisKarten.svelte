<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import type { ErlebnisId, ErlebnisKarte } from '#lib/startseite.ts';

	/*
	 * Kacheln „Weitere Erlebnisse“ der Startseite (Rework P6, Spez. §2 Nr. 5):
	 * Icon, Name und eine Zeile Live-Vorschau. Verwandt mit `UebersichtKarten`
	 * (P3), aber kompakter: am Handy zwei Spalten, ab 720 px so viele Spalten
	 * wie Karten. Welche Karten es gibt, bestimmt `erlebnisKarten()`.
	 */
	let {
		karten,
		vorschau = {}
	}: { karten: ErlebnisKarte[]; vorschau?: Partial<Record<ErlebnisId, string>> } = $props();
</script>

<ul class="kacheln" style="--spalten: {karten.length}">
	{#each karten as k (k.id)}
		<li>
			<a class="kachel theme-karte" href={resolve(k.pfad as '/')}>
				<span class="icon" aria-hidden="true"><Icon name={k.icon} groesse={22} /></span>
				<strong>{k.label}</strong>
				{#if vorschau[k.id]}<span class="vorschau">{vorschau[k.id]}</span>{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-3);
	}
	/* Ungerade Anzahl am Handy: die letzte Kachel über die ganze Breite. */
	.kacheln li:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}
	@media (min-width: 720px) {
		.kacheln {
			grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
		}
		.kacheln li:last-child:nth-child(odd) {
			grid-column: auto;
		}
	}
	.kachel {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-1);
		height: 100%;
		min-height: 112px;
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.kachel:hover,
	.kachel:focus-visible {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.icon {
		width: 44px;
		height: 44px;
		margin-bottom: var(--abstand-1);
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	strong {
		font-size: 16px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.vorschau {
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
	}
</style>
