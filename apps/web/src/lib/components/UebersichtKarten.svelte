<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import type { MenueEintrag } from '#lib/navigation.ts';

	/*
	 * Karten einer Kategorieübersicht (Rework P3, Spez. §5): je Eintrag ein Link
	 * mit Icon, Name, Hinweis und optionaler Vorschauzeile, Optik wie die Karten
	 * auf `/aktivitaeten`. Die Einträge kommen aus `pcKategorien`, nie von Hand.
	 * `vorschau` nach `eintrag.id`; fehlt ein Wert, bleibt nur der Hinweis.
	 */
	let {
		eintraege,
		vorschau = {}
	}: { eintraege: MenueEintrag[]; vorschau?: Record<string, string> } = $props();
</script>

<ul class="karten">
	{#each eintraege as e (e.id)}
		<li>
			<a class="karte" class:hilfe={e.id === 'hilfe'} href={resolve(e.pfad as '/')}>
				<span class="icon"><Icon name={e.icon} groesse={24} /></span>
				<span class="text">
					<strong>{e.label}</strong>
					<span>{e.hinweis}</span>
					{#if vorschau[e.id]}<span class="vorschau">{vorschau[e.id]}</span>{/if}
				</span>
				<Icon name="chevron-right" groesse={18} />
			</a>
		</li>
	{/each}
</ul>

<style>
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.karten {
			grid-template-columns: 1fr 1fr;
			max-width: 960px;
		}
	}
	.karte {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		height: 100%;
		box-sizing: border-box;
		padding: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	.karte > :global(svg:last-child) {
		margin-left: auto;
		align-self: center;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.karte:hover,
	.karte:focus-visible {
		background: var(--akzent-hell);
	}
	.icon {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .vorschau {
		color: var(--text);
		font-weight: 600;
	}
</style>
