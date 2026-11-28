<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { passtZurSuche } from '#lib/archiv.ts';

	/*
	 * „Archiv“ beim Ding selbst (Entscheidung 28.11., Issue #146): eingeklappt,
	 * damit die Seite ruhig bleibt; aufgeklappt mit Suche (alle Wörter müssen
	 * vorkommen) und zuerst `start` Einträgen, dann „Alle n zeigen“. Die Seite
	 * liefert die Einträge schon nach Recht gefiltert und neueste zuerst.
	 */
	let {
		titel = 'Archiv',
		beschreibung,
		eintraege,
		suchtext,
		zeile,
		leer = 'Noch nichts im Archiv.',
		start = 15
	}: {
		titel?: string;
		/** Eine Zeile, was hier landet, z. B. „Vergangene und gelöschte Termine“. */
		beschreibung?: string;
		eintraege: readonly T[];
		/** Text, in dem gesucht wird. */
		suchtext: (e: T) => string;
		zeile: Snippet<[T]>;
		leer?: string;
		start?: number;
	} = $props();

	const uid = $props.id();
	let offen = $state(false);
	let suche = $state('');
	let alle = $state(false);
	const treffer = $derived(eintraege.filter((e) => passtZurSuche(suche, suchtext(e))));
	const sichtbar = $derived(alle || suche ? treffer : treffer.slice(0, start));
</script>

<details class="archiv" bind:open={offen}>
	<summary>
		<Icon name="history" groesse={18} />
		<span class="titel">{titel}</span>
		<span class="anzahl">{eintraege.length}</span>
		<span class="pfeil" aria-hidden="true"><Icon name="chevron-down" groesse={18} /></span>
	</summary>
	{#if offen}
		<div class="inhalt">
			{#if beschreibung}<p class="beschreibung">{beschreibung}</p>{/if}
			{#if eintraege.length}
				<label class="suche" for="archiv-suche-{uid}">
					<Icon name="search" groesse={18} />
					<input
						id="archiv-suche-{uid}"
						aria-label="{titel} durchsuchen"
						type="search"
						placeholder="Suchen …"
						autocomplete="off"
						bind:value={suche}
					/>
				</label>
				{#if treffer.length}
					<ul class="liste">
						{#each sichtbar as e, i (i)}
							<li>{@render zeile(e)}</li>
						{/each}
					</ul>
					{#if sichtbar.length < treffer.length}
						<button type="button" class="mehr" onclick={() => (alle = true)}
							>Alle {treffer.length} zeigen</button
						>
					{/if}
				{:else}
					<p class="leise" role="status">Nichts gefunden.</p>
				{/if}
			{:else}
				<p class="leise">{leer}</p>
			{/if}
		</div>
	{/if}
</details>

<style>
	.archiv {
		margin-top: var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	summary {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		cursor: pointer;
		list-style: none;
		color: var(--text);
		font-weight: 700;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
		border-radius: var(--radius-mittel);
	}
	.anzahl {
		padding: 0 var(--abstand-2);
		border-radius: 999px;
		background: var(--farbe-linie);
		font-size: var(--text-klein);
		font-weight: 600;
	}
	.pfeil {
		margin-left: auto;
		display: inline-flex;
		transition: rotate 0.15s;
	}
	.archiv[open] .pfeil {
		rotate: 180deg;
	}
	.inhalt {
		padding: 0 var(--abstand-4) var(--abstand-4);
	}
	.beschreibung,
	.leise {
		margin: 0 0 var(--abstand-3);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-bottom: var(--abstand-3);
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text-leise);
	}
	.suche:focus-within {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}
	.liste {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.liste li {
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: 0;
	}
	.mehr {
		min-height: 44px;
		margin-top: var(--abstand-2);
		padding: 0;
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	@media (prefers-reduced-motion: reduce) {
		.pfeil {
			transition: none;
		}
	}
	/* Aufklappen: Der Inhalt blendet sanft ein und rutscht ein Stück nach. */
	.inhalt {
		animation: aufklappen 0.25s ease-out;
	}
	@keyframes aufklappen {
		from {
			opacity: 0;
			translate: 0 -6px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.inhalt {
			animation: none;
		}
	}
</style>
