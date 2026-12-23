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
</script>

<DruckBlatt art="Spiel" {bunt}>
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
	.bild {
		height: 37mm;
		margin-top: 5mm;
		border-radius: 3.5mm;
		overflow: hidden;
	}
	h1 {
		margin-top: 8mm !important;
	}
	h1.mit-bild {
		margin-top: 5mm !important;
	}
	.kurz {
		margin-top: 2mm !important;
		font-size: 13pt;
	}
	.fakten {
		justify-content: space-between;
		margin-top: 5mm !important;
		padding: 3mm 0 !important;
		border-block: 0.4mm solid var(--ton);
	}
	h1.mit-bild ~ .fakten {
		padding: 3mm 4mm !important;
		border: 0;
		border-radius: 3mm;
		background: var(--ton-flaeche);
	}
	.spalten {
		display: grid;
		grid-template-columns: 52mm minmax(0, 1fr);
		gap: 9mm;
		margin-top: 6mm;
	}
	.weiter {
		margin-top: 6mm !important;
	}
	.ohne {
		margin-top: 2mm !important;
		font-size: 11pt;
	}
	.schritte {
		margin-top: 2.5mm !important;
	}
	.schritte li {
		display: grid;
		grid-template-columns: 12mm minmax(0, 1fr);
		align-items: baseline;
		padding: 2.8mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 13pt;
	}
	.schritte b {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 23pt;
		line-height: 1;
		color: var(--ton);
	}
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
	.regeln dt {
		font-weight: 700;
	}
	.quelle {
		margin-top: 5mm !important;
		font-size: 9pt;
	}
</style>
