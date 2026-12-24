<script lang="ts">
	import { ideenszene } from '#lib/ideenszene.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import {
		ART_TEXT,
		ORT_TEXT,
		achtungListe,
		anlassText,
		materialListe,
		verknuepfteRituale,
		verknuepfteSpiele,
		type Gruppenstunde
	} from '#lib/demo/gruppenstunden.ts';
	import { schritte, type Spiel } from '#lib/demo/spiele.ts';
	import type { StundeUmfang } from '#lib/druckwahl.svelte.ts';
	import DruckBlatt from './DruckBlatt.svelte';
	import Notizen from './Notizen.svelte';

	/*
	 * Gruppenstunde auf Papier (H8, Wahl 23.12.): Ablauf mit Zeiten zum
	 * Abhaken, daneben Material und Notizen (A). Mit `umfang="spiele"` folgen
	 * ab der nächsten Seite die Anleitungen aller Spiele und Rituale (C).
	 */
	let {
		stunde: g,
		spiele,
		umfang,
		bunt
	}: {
		stunde: Gruppenstunde;
		spiele: readonly Spiel[];
		umfang: StundeUmfang;
		bunt: boolean;
	} = $props();

	const material = $derived(materialListe(g, spiele));
	const achtung = $derived(achtungListe(g, spiele));
	const dabei = $derived(verknuepfteSpiele(g, spiele));
	const rituale = $derived(verknuepfteRituale(g));
	/** Volle Stunden enger setzen, damit auch sie auf eine Seite passen. */
	const dicht = $derived(
		achtung.reduce((s, a) => s + a.text.length + 40, 0) +
			g.phasen.reduce((s, p) => s + p.text.length + 90 + (p.spiele?.length ?? 0) * 90, 0) >
			1500
	);
	const start = $derived(
		g.phasen.map((_, i) => g.phasen.slice(0, i).reduce((s, p) => s + p.minuten, 0))
	);
	const anleitungen = $derived(
		umfang === 'spiele'
			? [
					...rituale.map((r) => ({
						id: r.id,
						titel: r.titel,
						minuten: r.minuten,
						material: r.material,
						schritte: r.ablauf,
						text: r.text,
						regeln: [] as { titel: string; text: string }[],
						varianten: [] as string[]
					})),
					...dabei.map((s) => ({
						id: s.id,
						titel: s.titel,
						minuten: s.dauer,
						material: s.material,
						schritte: schritte(s),
						text: undefined,
						regeln: s.regeln ?? [],
						varianten: s.varianten ?? []
					}))
				]
			: []
	);
</script>

<DruckBlatt art="{ART_TEXT[g.art]} · {anlassText(g.anlass)}" {bunt}>
	<div class="oben" class:bunt>
		<div>
			<h1>{g.titel}</h1>
			<ul class="fakten">
				<li><Icon name="smile" groesse={17} />{g.alterVon}–{g.alterBis} Jahre</li>
				<li><Icon name="clock" groesse={17} />{g.dauer} Minuten</li>
				<li><Icon name="map-pin" groesse={17} />{ORT_TEXT[g.ort]}{g.abends ? ', abends' : ''}</li>
			</ul>
			{#if g.ziel}<p class="ziel"><b>Worum es geht:</b> {g.ziel}</p>{/if}
		</div>
		{#if bunt}<div class="bild"><SpielBild spiel={g} tag szene={ideenszene(g)} /></div>{/if}
	</div>
	{#if achtung.length}
		<section class="achtung">
			<h2>Darauf achten</h2>
			<ul class="punkte">
				{#each achtung as a (a.text)}<li>
						{a.text}{#if a.spiele.length}<small>{a.spiele.join(', ')}</small>{/if}
					</li>{/each}
			</ul>
		</section>
	{/if}
	<div class="spalten" class:dicht>
		<div>
			<h2>Ablauf</h2>
			<ol class="phasen">
				{#each g.phasen as p, i (i)}
					{@const ritual = rituale.find((r) => r.id === p.ritual)}
					<li>
						<div class="zeit">
							<b>{start[i]}–{start[i] + p.minuten}</b><small>{p.minuten} Min</small>
						</div>
						<div>
							<h3>{p.titel || `Phase ${i + 1}`}</h3>
							{#if p.text}<p>{p.text}</p>{/if}
							{#if ritual}<p class="dazu"><b>{ritual.titel}:</b> {ritual.kurz}</p>{/if}
							{#each dabei.filter((s) => p.spiele?.includes(s.id)) as s (s.id)}
								<p class="dazu"><b>{s.titel}:</b> {s.kurz}</p>
							{/each}
						</div>
						<span class="kasten"></span>
					</li>
				{/each}
			</ol>
		</div>
		<div class="rand">
			<h2>Material</h2>
			{#if material.length}
				<ul class="haken">
					{#each material as m (m.text)}<li>
							<span
								>{m.text}{#if m.spiele.length}<small>{m.spiele.join(', ')}</small>{/if}</span
							>
						</li>{/each}
				</ul>
			{:else}<p class="ohne">Kein Material nötig.</p>{/if}
			{#if g.varianten?.length}
				<h2 class="weiter">{g.varianten.length === 1 ? 'Variante' : 'Varianten'}</h2>
				<ul class="punkte">
					{#each g.varianten as v (v)}<li>{v}</li>{/each}
				</ul>
			{/if}
			<Notizen />
		</div>
	</div>
	{#if anleitungen.length}
		<section class="anleitungen">
			<h1>
				{rituale.length ? (dabei.length ? 'Spiele und Rituale' : 'Rituale') : 'So gehen die Spiele'}
			</h1>
			<p class="zu">{g.titel}</p>
			<div class="satz">
				{#each anleitungen as a (a.id)}
					<section>
						<h2>{a.titel}</h2>
						<p class="kopf">{[`${a.minuten} Min`, ...a.material].join(' · ')}</p>
						<ol>
							{#each a.schritte as s, i (i)}<li><b>{i + 1}</b><span>{s}</span></li>{/each}
						</ol>
						{#if a.text}<p class="absatz vorlesen">{a.text}</p>{/if}
						{#each a.regeln as r (r.titel)}<p class="absatz"><b>{r.titel}:</b> {r.text}</p>{/each}
						{#if a.varianten.length}
							<p class="absatz">
								<b>{a.varianten.length === 1 ? 'Variante' : 'Varianten'}:</b>
								{a.varianten.join(' ')}
							</p>
						{/if}
					</section>
				{/each}
			</div>
		</section>
	{/if}
</DruckBlatt>

<style>
	.oben {
		margin-top: 4mm;
	}
	.oben.bunt {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 54mm;
		gap: 8mm;
	}
	.oben h1 {
		font-size: 30pt;
	}
	.oben.bunt h1 {
		font-size: 25pt;
	}
	.bild {
		height: 36mm;
		border-radius: 3.5mm;
		overflow: hidden;
	}
	/* Rechter Teil des Bildes: Dort stehen Jungscharheim, Bäume und Spielsachen. */
	.bild :global(svg) {
		width: 82.3mm;
		margin-left: -28.3mm;
	}
	.oben .fakten {
		margin-top: 3mm !important;
	}
	.ziel {
		margin-top: 3mm !important;
	}
	.spalten {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 54mm;
		gap: 8mm;
		margin-top: 5mm;
	}
	.rand {
		display: flex;
		flex-direction: column;
	}
	.weiter {
		margin-top: 6mm !important;
	}
	.ohne {
		margin-top: 2mm !important;
		font-size: 11pt;
	}
	.phasen {
		margin-top: 2.5mm !important;
	}
	.phasen li {
		display: grid;
		grid-template-columns: 17mm minmax(0, 1fr) 4mm;
		gap: 3mm;
		padding: 1.8mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 10.5pt;
		line-height: 1.36;
	}
	.zeit b {
		font-size: 12.5pt;
	}
	.phasen h3 {
		font-size: 13pt;
	}
	/* Lange Materiallisten sollen mit dem Ablauf auf eine Seite passen. */
	.rand .haken li {
		margin-top: 1.5mm;
		font-size: 10.5pt;
		line-height: 1.3;
	}
	.phasen h3 + p {
		margin-top: 0.8mm !important;
	}
	.phasen .dazu {
		margin-top: 1.2mm !important;
		padding: 1mm 2.8mm !important;
		border: 0.25mm solid var(--ton-rand);
		border-radius: 2.3mm;
		background: var(--ton-flaeche);
	}
	.dicht {
		margin-top: 3.5mm;
	}
	.dicht .phasen li {
		padding: 1.2mm 0;
		font-size: 9.7pt;
		line-height: 1.28;
	}
	.dicht .phasen h3 {
		font-size: 12pt;
	}
	.dicht .phasen .dazu {
		margin-top: 0.8mm !important;
		padding: 0.6mm 2.4mm !important;
	}
	.anleitungen {
		break-before: page;
	}
	.anleitungen h1 {
		font-size: 24pt;
	}
	.zu {
		margin-top: 1mm !important;
	}
	.satz {
		columns: 2;
		column-gap: 9mm;
		margin-top: 6mm;
	}
	.satz section {
		break-inside: avoid;
		margin-bottom: 7mm;
		padding-top: 3mm;
		border-top: 0.5mm solid var(--ton);
		font-size: 10.5pt;
		line-height: 1.4;
	}
	.satz h2 {
		color: var(--tinte);
	}
	.satz .kopf {
		margin-top: 0.8mm !important;
		font-size: 9.5pt;
		font-weight: 700;
	}
	.satz ol {
		margin-top: 1.5mm !important;
	}
	.satz li {
		display: grid;
		grid-template-columns: 6mm minmax(0, 1fr);
		margin-top: 1.4mm;
	}
	.satz li b {
		color: var(--ton);
	}
	.absatz {
		margin-top: 2.2mm !important;
	}
	.vorlesen {
		white-space: pre-line;
		font-style: italic;
	}
</style>
