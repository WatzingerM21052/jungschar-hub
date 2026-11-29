<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielEckdaten from '#lib/components/spiele/SpielEckdaten.svelte';
	import { schritte } from '#lib/demo/spiele.ts';
	import type { PageProps } from './$types';

	/*
	 * Spiel-Detailseite (Paket 4, Designplan 29.11.): fester Aufbau, damit man
	 * in der Gruppenstunde schnell findet, was man braucht: Worum geht’s,
	 * Material zum Abhaken, Ablauf in Schritten, Regeln. Das Abhaken gilt nur
	 * für diesen Besuch (nichts wird gespeichert).
	 */
	let { data }: PageProps = $props();
	const spiel = $derived(data.spiel);
	const ablauf = $derived(schritte(spiel));
	let abgehakt = $state<string[]>([]);
	const alles = $derived(spiel.material.every((m) => abgehakt.includes(m)));
</script>

<svelte:head><title>{spiel.titel} · Spielesammlung · Jungschar-Hub</title></svelte:head>

<RueckLink
	href={resolve('/spiele')}
	text="Spielesammlung"
	bezeichnung="Zurück zur Spielesammlung"
/>
<SeitenKopf
	titel={spiel.titel}
	ueber={spiel.klassiker ? 'Hofkirchner Klassiker' : undefined}
	untertitel={spiel.kurz}
	schmal
/>

<SpielEckdaten {spiel} gross />

<div class="teile">
	<section class="teil" aria-labelledby="material">
		<h2 id="material">Material</h2>
		<ul class="material">
			{#each spiel.material as m (m)}
				<li>
					<label>
						<input type="checkbox" bind:group={abgehakt} value={m} />
						<span>{m}</span>
					</label>
				</li>
			{/each}
		</ul>
		{#if alles}<p class="bereit" role="status"><Icon name="check" groesse={16} /> Alles da.</p>{/if}
	</section>

	<section class="teil" aria-labelledby="ablauf">
		<h2 id="ablauf">So geht’s</h2>
		<ol class="schritte">
			{#each ablauf as schritt, i (i)}
				<li style:--i={i}>{schritt}</li>
			{/each}
		</ol>
	</section>

	{#if spiel.regeln?.length}
		<section class="teil" aria-labelledby="regeln">
			<h2 id="regeln">Regeln</h2>
			<dl class="regeln">
				{#each spiel.regeln as r (r.titel)}
					<dt>{r.titel}</dt>
					<dd>{r.text}</dd>
				{/each}
			</dl>
		</section>
	{/if}
</div>

<style>
	.teile {
		display: grid;
		gap: var(--abstand-4);
		margin-top: var(--abstand-5);
	}
	.teil {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2 {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.material {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--abstand-1);
	}
	.material label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		cursor: pointer;
	}
	.material input {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.material input:checked + span {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.bereit {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: var(--abstand-2) 0 0;
		color: var(--akzent);
		font-weight: 700;
	}
	/* Schritte mit großer Nummer: auch vom Handy aus der Hand gut zu lesen. */
	.schritte {
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: schritt;
		display: grid;
		gap: var(--abstand-3);
	}
	.schritte li {
		counter-increment: schritt;
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
		line-height: 1.5;
	}
	.schritte li::before {
		content: counter(schritt);
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--navigation);
		font-family: var(--schrift-anzeige);
		font-size: 1.15rem;
	}
	@media (prefers-reduced-motion: no-preference) {
		.schritte li {
			animation: schritt-rein 0.3s ease-out both;
			animation-delay: calc(var(--i, 0) * 60ms);
		}
	}
	@keyframes schritt-rein {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	.regeln {
		margin: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.regeln dt {
		font-weight: 700;
	}
	.regeln dd {
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
	}
</style>
