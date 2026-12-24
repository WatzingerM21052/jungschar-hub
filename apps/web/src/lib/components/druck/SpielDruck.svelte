<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import { ORT_TEXT } from '#lib/demo/gruppenstunden.ts';
	import { schritte, type Spiel } from '#lib/demo/spiele.ts';
	import DruckBlatt from './DruckBlatt.svelte';
	import Notizen from './Notizen.svelte';

	/*
	 * Spielblatt (H8, Wahl 23.12.: Variante A): links Material und Varianten,
	 * rechts die Schritte groß, darunter Regeln und Platz für Notizen.
	 */
	let { spiel, bunt }: { spiel: Spiel; bunt: boolean } = $props();

	/** Spiele mit vielen Regeln enger setzen, damit auch sie auf eine Seite passen. */
	const dicht = $derived(
		(spiel.regeln ?? []).reduce((s, r) => s + r.text.length + 60, 0) +
			schritte(spiel).reduce((s, x) => s + x.length + 40, 0) >
			950
	);
</script>

<DruckBlatt art="Spiel" {bunt} anleitung {dicht}>
	{#if bunt}<div class="bild"><SpielBild {spiel} breit tag /></div>{/if}
	<h1 class:mit-bild={bunt}>{spiel.titel}</h1>
	<p class="kurz">{spiel.kurz}</p>
	<ul class="fakten">
		<li><Icon name="smile" groesse={18} />{spiel.alterVon}–{spiel.alterBis} Jahre</li>
		<li>
			<Icon name="map-pin" groesse={18} />{ORT_TEXT[spiel.ort]}{spiel.abends ? ', abends' : ''}
		</li>
		<li><Icon name="clock" groesse={18} />{spiel.dauer} Minuten</li>
		{#if spiel.gruppe}<li><Icon name="users" groesse={18} />{spiel.gruppe}</li>{/if}
	</ul>
	{#if spiel.achtung?.length}
		<section class="achtung">
			<h2>Darauf achten</h2>
			<ul class="punkte">
				{#each spiel.achtung as a (a)}<li>{a}</li>{/each}
			</ul>
		</section>
	{/if}
	<div class="spalten">
		<div>
			<h2>Material</h2>
			{#if spiel.material.length}
				<ul class="haken">
					{#each spiel.material as m (m)}<li>{m}</li>{/each}
				</ul>
			{:else}<p class="ohne">Kein Material nötig.</p>{/if}
			{#if spiel.varianten?.length}
				<h2 class="weiter">{spiel.varianten.length === 1 ? 'Variante' : 'Varianten'}</h2>
				<ul class="punkte">
					{#each spiel.varianten as v (v)}<li>{v}</li>{/each}
				</ul>
			{/if}
		</div>
		<div>
			<h2>So geht’s</h2>
			<ol class="schritte">
				{#each schritte(spiel) as s, i (i)}<li><b>{i + 1}</b><span>{s}</span></li>{/each}
			</ol>
		</div>
	</div>
	{#if spiel.regeln?.length}
		<section class="regeln">
			<h2>Regeln</h2>
			<dl>
				{#each spiel.regeln as r (r.titel)}
					<div>
						<dt>{r.titel}</dt>
						<dd>{r.text}</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}
	{#if spiel.quelle}<p class="quelle">Idee aus: {spiel.quelle.replace(/^Idee: /, '')}</p>{/if}
	<Notizen />
</DruckBlatt>

<style>
	.regeln {
		margin-top: 6mm;
	}
	.regeln dl {
		margin-top: 2mm;
		columns: 2;
		column-gap: 9mm;
	}
	.regeln dl div {
		break-inside: avoid;
		padding-bottom: 2.5mm;
		font-size: 11pt;
		line-height: 1.4;
	}
	:global(.druckblatt.dicht) .regeln {
		margin-top: 4mm;
	}
	:global(.druckblatt.dicht) .regeln dl div {
		padding-bottom: 1.6mm;
		font-size: 10pt;
		line-height: 1.32;
	}
	.regeln dt {
		font-weight: 700;
	}
</style>
