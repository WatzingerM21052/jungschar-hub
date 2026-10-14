<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import TestdatenHinweis from '#lib/components/TestdatenHinweis.svelte';
	import { aktionen as alleAktionen } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { ichLeitung } from '#lib/demo/gruppen.ts';
	import {
		anwesenheitOffen,
		aufgaben,
		freieDienste,
		offeneAnmeldungen,
		termineDerWoche,
		wartendeTausche
	} from '#lib/leitung.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	const woche = $derived(termineDerWoche(demo.termine, heute));
	const frei = $derived(freieDienste(demo.dienstplan, heute));
	const wartend = $derived(wartendeTausche(demo.tausch));
	const anmeldungen = offeneAnmeldungen(alleAktionen, heute);
	const liste = $derived(
		aufgaben({
			wartend: wartend.length,
			frei: frei.length,
			fundGemeldet: demo.fundGemeldet.length,
			anwesenheitOffen: anwesenheitOffen(demo.termine, demo.anwesenheit, ichLeitung.gruppen, heute)
				.length
		})
	);

	const kennzahlen = $derived([
		{ id: 'woche', zahl: woche.length, text: 'Termine in den nächsten 7 Tagen', pfad: '/kalender' },
		{ id: 'frei', zahl: frei.length, text: 'Mini-Dienste noch frei', pfad: '/leitung/minis' },
		{
			id: 'tausch',
			zahl: wartend.length,
			text: 'Tausche zu bestätigen',
			pfad: '/leitung/minis'
		},
		{
			id: 'anmeldungen',
			zahl: anmeldungen,
			text: 'Anmeldungen zu offenen Aktionen',
			pfad: '/leitung/aktionen'
		}
	]);
</script>

<svelte:head><title>Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsbereich"
	titel="Übersicht"
	untertitel="Was in den nächsten Tagen ansteht und was noch zu tun ist."
>
	{#snippet aktionen()}<TestdatenHinweis />{/snippet}
</SeitenKopf>

<ul class="kennzahlen" aria-label="Kennzahlen">
	{#each kennzahlen as k (k.id)}
		<li>
			<a href={resolve(k.pfad as '/')} class="kennzahl">
				<span class="zahl">{k.zahl}</span>
				<span class="text">{k.text}</span>
			</a>
		</li>
	{/each}
</ul>

<div class="raster">
	<section aria-labelledby="aufgaben-titel">
		<h2 id="aufgaben-titel">Zu tun</h2>
		{#if liste.length === 0}
			<Leer titel="Alles erledigt" text="Gerade wartet nichts auf euch." />
		{:else}
			<ul class="aufgaben">
				{#each liste as a (a.id)}
					<li>
						<a href={resolve(a.pfad as '/')} class="aufgabe" class:dringend={a.dringend}>
							<span class="punkt" aria-hidden="true"></span>
							<span class="aufgabe-text">{a.text}</span>
							<span class="pfeil" aria-hidden="true">→</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section aria-labelledby="woche-titel">
		<h2 id="woche-titel">Die nächsten 7 Tage</h2>
		{#if woche.length === 0}
			<Leer titel="Keine Termine" />
		{:else}
			<div class="woche">
				{#each woche as termin (termin.id)}
					<div class="mit-tag">
						<span class="tag">{formatTag(termin.start)}</span>
						<ul><TerminZeile {termin} nurGruppe /></ul>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>

<div class="hinweis">
	<InfoBox titel="Datenschutz im Leitungsbereich">
		Leiter*innen sehen nur die Daten ihrer eigenen Gruppen. Notfall- und Gesundheitsdaten kommen
		erst nach der Freigabe durch das Datenschutzreferat dazu (Phase 2). In der Testversion ist alles
		erfunden.
	</InfoBox>
</div>

<style>
	.kennzahlen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	.kennzahl {
		display: flex;
		flex-direction: column;
		gap: 4px;
		height: 100%;
		padding: 16px;
		background: var(--flaeche);
		border-radius: 22px;
		color: var(--text);
		text-decoration: none;
	}
	.kennzahl:hover {
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.zahl {
		font-family: var(--schrift-anzeige);
		font-size: 40px;
		line-height: 1;
		color: var(--navigation);
		font-variant-numeric: tabular-nums;
	}
	.text {
		font-size: 14px;
		color: var(--text-leise);
		line-height: 1.35;
	}
	.raster {
		display: grid;
		gap: 26px;
		padding-top: 26px;
	}
	h2 {
		margin: 0 0 10px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.aufgaben {
		display: grid;
		gap: 8px;
	}
	.aufgabe {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		padding: 12px 16px;
		background: var(--flaeche);
		border-radius: 18px;
		color: var(--text);
		text-decoration: none;
		font-weight: 700;
	}
	.punkt {
		width: 10px;
		height: 10px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--akzent);
	}
	.dringend .punkt {
		background: var(--farbe-gelb);
		box-shadow: 0 0 0 3px var(--farbe-ocker-hell);
	}
	.aufgabe-text {
		flex: 1;
	}
	.pfeil {
		color: var(--akzent);
	}
	.woche {
		display: grid;
		gap: 10px;
	}
	.mit-tag {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.tag {
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
		padding-left: 4px;
	}
	.hinweis {
		padding-top: 26px;
	}
	@media (min-width: 960px) {
		.kennzahlen {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 16px;
		}
		.kennzahl {
			padding: 20px;
		}
		.raster {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
			gap: 28px;
			align-items: start;
		}
	}
</style>
