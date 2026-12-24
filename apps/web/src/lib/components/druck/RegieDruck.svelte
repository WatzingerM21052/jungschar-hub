<script lang="ts">
	import { ideenszene } from '#lib/ideenszene.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import { ORT_TEXT, anlassText } from '#lib/demo/gruppenstunden.ts';
	import { startRituale } from '#lib/demo/rituale.ts';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import {
		NACHT_CHECKLISTE,
		SG_ART_TEXT,
		sgAchtungListe,
		sgMaterialListe,
		type Kapitel,
		type Posten,
		type Spielgeschichte
	} from '#lib/demo/spielgeschichten.ts';
	import DruckBlatt from './DruckBlatt.svelte';
	import Notizen from './Notizen.svelte';

	/*
	 * Regiebuch einer Spielgeschichte (H8 Runde 2): Überblick für die
	 * Spielleitung mit Platz für die Namen, Ablauf, Vorbereitung und Posten.
	 */
	let {
		spielgeschichte: g,
		spiele,
		bunt
	}: { spielgeschichte: Spielgeschichte; spiele: readonly Spiel[]; bunt: boolean } = $props();

	const material = $derived(sgMaterialListe(g, spiele));
	const achtung = $derived(sgAchtungListe(g, spiele));
	const kinder = $derived(g.rollen.filter((r) => r.wer === 'kinder'));
	type Zeile = { von: number; k: Kapitel };
	const ablauf = $derived.by((): Zeile[] => {
		const ende: Zeile = { von: g.dauer - g.abschluss.minuten, k: g.abschluss };
		if (g.art === 'posten')
			return [
				{ von: 0, k: g.einstieg },
				{
					von: g.einstieg.minuten,
					k: {
						titel: 'Spielzeit: Gruppen ziehen frei',
						minuten: g.spielzeit,
						text: `Alle Posten sind gleichzeitig offen. Die Gruppen wählen selbst die Reihenfolge${
							g.posten.some((p) => p.erstNach) ? ', manche Posten gehen erst später' : ''
						}.`
					}
				},
				ende
			];
		let von = g.einstieg.minuten;
		return [
			{ von: 0, k: g.einstieg },
			...g.kapitel.map((k) => {
				const z = { von, k };
				von += k.minuten;
				return z;
			}),
			ende
		];
	});
	const spieleVon = (ids?: readonly string[]) => spiele.filter((s) => ids?.includes(s.id));
	const bringtVon = (p: Posten) =>
		g.art !== 'posten' || !p.bringen
			? ''
			: p.bringen.von === 'zentrale'
				? `gibt es bei ${g.zentrale.titel}`
				: p.bringen.von === 'gelaende'
					? 'im Gelände versteckt'
					: `von ${g.posten.find((x) => x.id === p.bringen?.von)?.titel ?? p.bringen.von}`;
	const erst = (p: Posten) =>
		g.art !== 'posten' || !p.erstNach
			? ''
			: p.erstNach === 'alle'
				? 'allen anderen Posten'
				: p.erstNach.map((x) => g.posten.find((q) => q.id === x)?.titel ?? x).join(', ');
</script>

<DruckBlatt art="{SG_ART_TEXT[g.art]} · {anlassText(g.anlass)}" {bunt} anleitung>
	{#if bunt}<div class="bild flach">
			<SpielBild spiel={g} breit tag szene={ideenszene(g)} />
		</div>{/if}
	<h1 class:mit-bild={bunt}>{g.titel}</h1>
	<ul class="fakten">
		<li><Icon name="smile" groesse={17} />{g.alterVon}–{g.alterBis} Jahre</li>
		<li><Icon name="clock" groesse={17} />{g.dauer} Minuten</li>
		<li><Icon name="users" groesse={17} />ab {g.kinderAb} Kindern, {g.leitung} Leitende</li>
		<li>
			<Icon name="map-pin" groesse={17} />{ORT_TEXT[g.ort]}{g.abends ? ', nachts' : ''}
		</li>
	</ul>
	<p class="geschichte"><b>Die Geschichte:</b> {g.geschichte}</p>
	{#if g.art === 'posten'}<p class="geschichte"><b>Geschafft, wenn:</b> {g.ziel}</p>{/if}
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
	<section class="block">
		<h2>Wer spielt wen?</h2>
		<ul class="rollen">
			{#each g.rollen.filter((r) => r.wer === 'leitung') as r (r.name)}
				<li>
					<div>
						<b>{r.name}</b>{#if r.verkleidung}<small>{r.verkleidung}</small>{/if}
					</div>
					<span>{r.aufgabe}</span><i></i>
				</li>
			{/each}
		</ul>
		{#each kinder as r (r.name)}<p class="dazu">
				<b>Die Kinder sind {r.name}:</b>
				{r.aufgabe}
			</p>{/each}
		{#if g.art === 'posten'}
			<p class="dazu"><b>Gruppen:</b> {g.gruppen.groesse}, {g.gruppen.wie}.</p>
			<p class="dazu">
				<b>{g.zentrale.titel} (Zentrale):</b>
				{g.zentrale.aufgabe}
				{#if g.zentrale.gibt?.length}Gibt aus: {g.zentrale.gibt.join(', ')}.{/if}
				{#if g.versteckt?.length}Im Gelände versteckt: {g.versteckt.join(', ')}.{/if}
			</p>
		{/if}
	</section>
	{#if g.abends}
		<section class="block">
			<h2>Spielen in der Nacht</h2>
			{#if g.alternative?.length}<p class="dazu">
					<b>Alternative zur gleichen Zeit:</b>
					{g.alternative.join(' ')}
				</p>{/if}
			{#if g.lichtstation}<p class="dazu"><b>Lichtstation:</b> {g.lichtstation}</p>{/if}
			{#if g.happyEnd}<p class="dazu"><b>Gutes Ende:</b> {g.happyEnd}</p>{/if}
			<ul class="haken nacht">
				{#each NACHT_CHECKLISTE as c (c)}<li>{c}</li>{/each}
			</ul>
		</section>
	{/if}
	<div class="spalten regie">
		<div>
			<h2>Ablauf</h2>
			{#if g.art === 'reise' && g.ritual}<p class="dazu">
					<b>Nach jedem Kapitel:</b>
					{g.ritual}
				</p>{/if}
			<ol class="phasen">
				{#each ablauf as { von, k }, i (i)}
					{@const ritual = startRituale.find((x) => x.id === k.ritual)}
					<li>
						<b>{von}–{von + k.minuten}</b>
						<div>
							<h3>{k.titel}</h3>
							{#if k.text}<p>{k.text}</p>{/if}
							{#each k.ueberleitung ?? [] as u, n (n)}<p><b>{u.rolle}:</b> {u.stichworte}</p>{/each}
							{#if ritual}<p class="feld"><b>{ritual.titel}:</b> {ritual.kurz}</p>{/if}
							{#each spieleVon(k.spiele) as s (s.id)}<p class="feld">
									<b>{s.titel}:</b>
									{s.kurz}
								</p>{/each}
						</div>
					</li>
				{/each}
			</ol>
		</div>
		<div>
			<h2>Vorher</h2>
			<ul class="haken">
				{#each g.vorbereitung as v (v)}<li>{v}</li>{/each}
			</ul>
		</div>
	</div>
	{#if material.length}
		<section class="block">
			<h2>Material</h2>
			<ul class="haken dreispaltig">
				{#each material as m (m.text)}<li>
						<span
							>{m.text}{#if m.spiele.length}<small>{m.spiele.join(', ')}</small>{/if}</span
						>
					</li>{/each}
			</ul>
		</section>
	{/if}
	{#if g.art === 'posten'}
		<section class="block">
			<h2>Die Posten</h2>
			<ul class="posten">
				{#each g.posten as p (p.id)}
					<li>
						<div>
							<h3>{p.titel}</h3>
							<small>{p.rolle}, etwa {p.minuten} Min</small>
						</div>
						<div>
							{#if p.bringen}<p><b>Bringen:</b> {p.bringen.was} ({bringtVon(p)})</p>{/if}
							<p>{p.aufgabe}</p>
							{#each spieleVon(p.spiele) as s (s.id)}<p><b>Spiel:</b> {s.titel}</p>{/each}
							{#if p.erstNach}<p><b>Erst nach:</b> {erst(p)}</p>{/if}
						</div>
						<p><b>Bekommt:</b> {p.belohnung}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if g.varianten?.length}
		<section class="block">
			<h2>{g.varianten.length === 1 ? 'Variante' : 'Varianten'}</h2>
			<ul class="punkte">
				{#each g.varianten as v (v)}<li>{v}</li>{/each}
			</ul>
		</section>
	{/if}
	{#if g.quelle}<p class="quelle">Quelle: {g.quelle}</p>{/if}
	<Notizen />
</DruckBlatt>

<style>
	.flach {
		height: 26mm !important;
	}
	.geschichte {
		margin-top: 3.5mm !important;
		font-size: 11.5pt;
	}
	.block {
		margin-top: 5mm;
	}
	.dazu {
		margin-top: 2mm !important;
		font-size: 11pt;
		line-height: 1.38;
	}
	.rollen {
		margin-top: 2mm !important;
	}
	.rollen li,
	.posten li {
		display: grid;
		grid-template-columns: 43mm minmax(0, 1fr) 40mm;
		gap: 4mm;
		padding: 2mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 11pt;
		line-height: 1.34;
	}
	.rollen i {
		align-self: end;
		border-bottom: 0.25mm solid var(--tinte);
	}
	.posten p + p {
		margin-top: 0.8mm;
	}
	.dreispaltig {
		columns: 3;
		column-gap: 7mm;
	}
	.nacht {
		columns: 2;
		column-gap: 8mm;
	}
	.regie {
		grid-template-columns: minmax(0, 1fr) 60mm !important;
		margin-top: 5mm !important;
	}
	.phasen {
		margin-top: 2mm !important;
	}
	.phasen > li {
		display: grid;
		grid-template-columns: 16mm minmax(0, 1fr);
		gap: 3mm;
		padding: 2.3mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 11pt;
		line-height: 1.36;
	}
	.phasen p {
		margin-top: 1mm;
	}
	.phasen .feld {
		margin-top: 1.5mm;
		padding: 1.4mm 2.5mm;
		border: 0.3mm solid var(--ton-rand);
		border-radius: 1.8mm;
		background: var(--ton-flaeche);
	}
</style>
