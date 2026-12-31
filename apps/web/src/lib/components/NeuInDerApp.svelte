<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		meineNeuheiten,
		neuheitenGesehen,
		neuheitenOffen,
		neuheitenZeigen,
		ungeseheneNeuheiten
	} from '#lib/neuInDerApp.svelte.ts';
	import { pwa } from '#lib/pwa/zustand.svelte.ts';
	import Bestaetigung from './Bestaetigung.svelte';
	import HinweisLeiste from './HinweisLeiste.svelte';
	import Icon from './Icon.svelte';

	/* „Neu in der App“ (0033): einmal ein kleiner Hinweis, die Liste öffnet nur auf Wunsch. */
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' });
	const liste = $derived(neuheitenOffen() ? meineNeuheiten() : []);
	const monate = $derived([...new Set(liste.map((n) => n.seit.slice(0, 7)))]);
</script>

{#if !pwa.neueVersion && !neuheitenOffen() && ungeseheneNeuheiten().length}
	<HinweisLeiste
		name="Neu in der App"
		text="Neues in der App"
		knopf="Ansehen"
		zuText="Ausblenden"
		onlos={() => neuheitenZeigen(true)}
		onzu={neuheitenGesehen}
	/>
{/if}

{#snippet inhalt(n: (typeof liste)[number])}
	<span class="symbol" aria-hidden="true"><Icon name={n.icon} groesse={20} /></span>
	<span class="worte"><strong>{n.titel}</strong><span>{n.text}</span></span>
	{#if n.pfad}<Icon name="chevron-right" groesse={18} />{/if}
{/snippet}

<Bestaetigung
	bind:offen={() => neuheitenOffen(), (offen) => neuheitenZeigen(offen)}
	titel="Neu in der App"
	icon="sparkles"
	groesse="mittel"
	abbrechen={false}
	bestaetigenText="Alles klar"
>
	{#each monate as m (m)}
		<h3>{monat.format(new Date(`${m}-15T12:00`))}</h3>
		<ul>
			{#each liste.filter((n) => n.seit.startsWith(m)) as n (n.titel)}
				<li>
					{#if n.pfad}
						<a href={resolve(n.pfad as '/')} onclick={() => neuheitenZeigen(false)}
							>{@render inhalt(n)}</a
						>
					{:else}
						<div class="zeile">{@render inhalt(n)}</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
</Bestaetigung>

<style>
	h3 {
		margin: var(--abstand-3) 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	h3:first-child {
		margin-top: 0;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	a,
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-2) 0;
		color: var(--text);
		text-decoration: none;
	}
	a > :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	a:hover strong {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.symbol {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.worte {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
		line-height: 1.35;
	}
	.worte span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
