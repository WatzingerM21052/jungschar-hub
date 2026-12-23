<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { anlassText } from '#lib/demo/gruppenstunden.ts';
	import { RITUAL_ART_TEXT, RITUAL_WANN_TEXT, type Ritual } from '#lib/demo/rituale.ts';
	import DruckBlatt from './DruckBlatt.svelte';
	import KerzenBild from './KerzenBild.svelte';
	import Notizen from './Notizen.svelte';

	/* Ritual oder Impuls auf Papier (H8 Runde 2), Aufbau wie das Spielblatt. */
	let { ritual: r, bunt }: { ritual: Ritual; bunt: boolean } = $props();
	/* Ein Bild gibt es nur, wenn es zeigt, was wirklich vorkommt. */
	const bild = $derived(bunt && r.material.some((m) => /kerze/i.test(m)));
</script>

<DruckBlatt art="{RITUAL_ART_TEXT[r.art]} · {RITUAL_WANN_TEXT[r.wann]}" {bunt} anleitung>
	{#if bild}<div class="bild"><KerzenBild /></div>{/if}
	<h1 class:mit-bild={bild}>{r.titel}</h1>
	<p class="kurz">{r.kurz}</p>
	<ul class="fakten">
		<li><Icon name="smile" groesse={18} />{r.alterVon}–{r.alterBis} Jahre</li>
		<li>
			<Icon name="clock" groesse={18} />{r.minuten}
			{r.minuten === 1 ? 'Minute' : 'Minuten'}
		</li>
		{#if r.anlass}<li><Icon name="calendar-days" groesse={18} />{anlassText(r.anlass)}</li>{/if}
	</ul>
	<div class="spalten">
		<div>
			<h2>Material</h2>
			{#if r.material.length}
				<ul class="haken">
					{#each r.material as m (m)}<li>{m}</li>{/each}
				</ul>
			{:else}<p class="ohne">Kein Material nötig.</p>{/if}
		</div>
		<div>
			<h2>So geht’s</h2>
			<ol class="schritte">
				{#each r.ablauf as s, i (i)}<li><b>{i + 1}</b><span>{s}</span></li>{/each}
			</ol>
		</div>
	</div>
	{#if r.text}
		<section class="vorlesen">
			<h2>Zum Vorlesen</h2>
			<p>{r.text}</p>
		</section>
	{/if}
	{#if r.quelle}<p class="quelle">Nach: {r.quelle}</p>{/if}
	<Notizen />
</DruckBlatt>

<style>
	.vorlesen {
		margin-top: 6mm;
		padding: 4mm 5mm 5mm;
		border: 0.4mm solid var(--ton-rand);
		border-radius: 3mm;
		background: var(--ton-flaeche);
		break-inside: avoid;
	}
	.vorlesen p {
		margin-top: 2mm !important;
		font-size: 13.5pt;
		line-height: 1.55;
		white-space: pre-line;
	}
</style>
