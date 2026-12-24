<script lang="ts">
	import IdeenBild from '#lib/components/IdeenBild.svelte';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import RitualDruck from '#lib/components/druck/RitualDruck.svelte';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import MaterialMarke from '#lib/components/material/MaterialMarke.svelte';
	import { anlassText } from '#lib/demo/gruppenstunden.ts';
	import { RITUAL_ART_TEXT, RITUAL_WANN_TEXT, startRituale } from '#lib/demo/rituale.ts';
	import { stationen } from '#lib/demo/spielgeschichten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Ritual oder Impuls im Detail (Block D, 15.12.): Ablauf in Schritten,
	 * bei Impulsen der Text zum Vorlesen, Material und wo es schon vorkommt.
	 */
	let { data }: PageProps = $props();
	const r = $derived(startRituale.find((x) => x.id === data.id));
	let druckenOffen = $state(false);
	const inStunden = $derived(
		r ? demo.gruppenstunden.filter((g) => g.phasen.some((p) => p.ritual === r.id)) : []
	);
	const inGeschichten = $derived(
		r ? demo.spielgeschichten.filter((g) => stationen(g).some((p) => p.ritual === r.id)) : []
	);
</script>

<svelte:head><title>{r?.titel ?? 'Ritual'} · Rituale · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/rituale')} text="Rituale" bezeichnung="Zurück zu: Rituale" />
{#if !r}
	<SeitenKopf titel="Ritual" />
	<Leer titel="Dieses Ritual gibt es nicht" text="In der Sammlung findest du alle anderen." />
{:else}
	<header class="kopf" data-art={r.art}>
		<IdeenBild idee={r} kopf />
		<div class="kopf-zeile">
			<span class="band">
				<Icon name={r.art === 'impuls' ? 'church' : 'flame'} groesse={16} />
				{RITUAL_ART_TEXT[r.art]} · {RITUAL_WANN_TEXT[r.wann]}
			</span>
			<button
				type="button"
				class="rund"
				aria-label="Ritual drucken"
				title="Drucken"
				onclick={() => (druckenOffen = true)}><Icon name="printer" groesse={18} /></button
			>
		</div>
		<h1>{r.titel}</h1>
		<p class="kurz">{r.kurz}</p>
		<ul class="eckdaten" aria-label="Eckdaten">
			<li><Icon name="smile" groesse={18} />{r.alterVon}–{r.alterBis} J.</li>
			<li><Icon name="clock" groesse={18} />{r.minuten} Min</li>
			{#if r.anlass}<li><Icon name="calendar-days" groesse={18} />{anlassText(r.anlass)}</li>{/if}
		</ul>
	</header>

	<div class="teile">
		<section class="teil" aria-labelledby="ri-ablauf">
			<h2 id="ri-ablauf">So geht's</h2>
			<ol class="schritte">
				{#each r.ablauf as schritt, i (i)}<li>{schritt}</li>{/each}
			</ol>
			{#if r.text}
				<figure class="vorlesen">
					<figcaption>Zum Vorlesen</figcaption>
					<blockquote>{r.text}</blockquote>
				</figure>
			{/if}
		</section>
		<div class="seite">
			<section class="teil" aria-labelledby="ri-material">
				<h2 id="ri-material">Material</h2>
				{#if r.material.length === 0}
					<p class="leise">Kein Material nötig.</p>
				{:else}
					<ul class="material">
						{#each r.material as m (m)}
							<li><span>{m}</span><MaterialMarke zeile={m} /></li>
						{/each}
					</ul>
				{/if}
			</section>
			{#if inStunden.length || inGeschichten.length}
				<section class="teil" aria-labelledby="ri-vorkommen">
					<h2 id="ri-vorkommen">Kommt vor in</h2>
					<ul class="vorkommen">
						{#each inStunden as g (g.id)}
							<li>
								<Icon name="notebook-pen" groesse={16} />
								<a href={resolve('/gruppenstunden/[id]', { id: g.id })}>{g.titel}</a>
							</li>
						{/each}
						{#each inGeschichten as g (g.id)}
							<li>
								<Icon name="book-open" groesse={16} />
								<a href={resolve('/spielgeschichten/[id]', { id: g.id })}>{g.titel}</a>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>
	</div>
	{#if r.quelle}<p class="quelle">Nach: {r.quelle}</p>{/if}

	<DruckDialog bind:offen={druckenOffen} />
	<RitualDruck ritual={r} bunt={druckWahl.farbe === 'bunt'} />
{/if}

<style>
	.kopf {
		--ton: var(--warnung-dunkel);
		--ton-flaeche: var(--warnung-flaeche);
		max-width: 1360px;
		margin: var(--abstand-2) auto var(--abstand-4);
		padding: var(--abstand-4) var(--abstand-5) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border-top: 5px solid var(--ton);
		box-shadow: 0 6px 20px rgb(11 74 80 / 0.08);
		box-sizing: border-box;
	}
	.kopf[data-art='impuls'] {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
	}
	.kopf-zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-2);
	}
	.rund {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}
	.rund:hover {
		border-color: var(--akzent);
	}
	.band {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: 4px 12px;
		border-radius: var(--radius-pille);
		background: var(--ton-flaeche);
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	h1 {
		margin: var(--abstand-3) 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 5vw, 44px);
		line-height: 1.1;
	}
	.kurz {
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
	}
	.eckdaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-4);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.eckdaten :global(svg) {
		color: var(--ton);
	}
	.teile {
		max-width: 1360px;
		margin: 0 auto;
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.teile {
			grid-template-columns: 1.4fr 1fr;
		}
	}
	.seite {
		display: grid;
		gap: var(--abstand-4);
	}
	.teil {
		padding: var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: 0 6px 20px rgb(11 74 80 / 0.06);
	}
	h2 {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.schritte {
		margin: 0;
		padding-left: 1.3em;
		display: grid;
		gap: var(--abstand-2);
	}
	.vorlesen {
		margin: var(--abstand-4) 0 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-left: 4px solid var(--ton, var(--akzent));
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	figcaption {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	blockquote {
		margin: var(--abstand-1) 0 0;
		font-size: 1.05rem;
		line-height: 1.5;
	}
	.material,
	.vorkommen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.material li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.vorkommen li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.vorkommen :global(svg) {
		color: var(--akzent);
		flex: none;
	}
	.vorkommen a {
		color: var(--text);
		font-weight: 700;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.quelle {
		max-width: 1360px;
		margin: var(--abstand-4) auto 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
