<script lang="ts">
	import { schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import { asset } from '$app/paths';
	import { aktionsBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import DruckBlatt from './DruckBlatt.svelte';

	/* Aktionszettel (H8 Runde 2): für Familien oder als Aushang. Keine Namen, keine Anmeldezahlen. */
	let {
		aktion: a,
		vorbei,
		bunt
	}: { aktion: AktionDetail; vorbei: boolean; bunt: boolean } = $props();
	const bild = $derived(asset(aktionsBild(a.motiv)));
</script>

<svelte:head>
	{#if bunt}<link rel="preload" as="image" href={bild} />{/if}
</svelte:head>

<DruckBlatt art={a.art === 'lager' ? 'Lager' : 'Aktion'} {bunt}>
	{#if bunt}<img class="titelbild" src={bild} alt="" />{/if}
	<p class="wann" class:ohne-bild={!bunt}>{zeitraumText(a)}</p>
	<h1>{a.titel}</h1>
	<p class="worum">{a.beschreibung}</p>
	<dl class="eckdaten">
		<div>
			<Icon name="map-pin" groesse={20} />
			<dt>Wo</dt>
			<dd>{a.ort}</dd>
		</div>
		{#if a.fuer}
			<div>
				<Icon name="users" groesse={20} />
				<dt>Für wen</dt>
				<dd>{a.fuer}</dd>
			</div>
		{/if}
		{#if a.kosten}
			<div>
				<Icon name="tag" groesse={20} />
				<dt>Kosten</dt>
				<dd>{a.kosten}</dd>
			</div>
		{/if}
	</dl>
	<div class="zwei">
		{#if a.ablauf.length}
			<section>
				<h2>{a.art === 'lager' ? 'So läuft das Lager' : 'So läuft der Tag'}</h2>
				<ol class="ablauf">
					{#each a.ablauf as s, i (i)}<li><b>{s.wann}</b><span>{s.was}</span></li>{/each}
				</ol>
			</section>
		{/if}
		{#if a.mitbringen.length}
			<section>
				<h2>Bitte mitbringen</h2>
				<ul class="haken">
					{#each a.mitbringen as m (m)}<li>{m}</li>{/each}
				</ul>
			</section>
		{/if}
	</div>
	{#if !vorbei}
		<p class="achtung anmelden">
			<b>Anmeldung bis {schlussText(a)}</b> im Jungschar-Hub oder bei der Gruppenleitung.
		</p>
	{/if}
</DruckBlatt>

<style>
	.titelbild {
		display: block;
		width: 100%;
		height: 62mm;
		margin-top: 5mm;
		border-radius: 3.5mm;
		object-fit: cover;
		object-position: center 62%;
	}
	.wann {
		margin-top: 6mm !important;
		font-size: 16pt;
		font-weight: 700;
		color: var(--ton);
	}
	.wann.ohne-bild {
		margin-top: 12mm !important;
	}
	h1 {
		font-size: 42pt !important;
	}
	.worum {
		margin-top: 3.5mm !important;
		font-size: 14pt;
	}
	.eckdaten {
		margin-top: 5mm !important;
		border-bottom: 0.25mm solid var(--haarlinie);
	}
	.eckdaten div {
		display: grid;
		grid-template-columns: 7mm 24mm minmax(0, 1fr);
		align-items: center;
		padding: 2.3mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 12.5pt;
	}
	dd {
		font-weight: 700;
	}
	.zwei {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 66mm;
		gap: 9mm;
		margin-top: 7mm;
	}
	.ablauf {
		margin-top: 2mm !important;
	}
	.ablauf li {
		display: grid;
		grid-template-columns: 25mm minmax(0, 1fr);
		gap: 2mm;
		padding: 2.3mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 12.5pt;
	}
	.haken li {
		font-size: 12.5pt !important;
	}
	.anmelden {
		margin-top: 7mm !important;
		padding: 4mm 5mm !important;
		font-size: 13pt;
	}
</style>
