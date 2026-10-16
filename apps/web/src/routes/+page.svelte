<script lang="ts">
	import AbenteuerPass from '#lib/components/AbenteuerPass.svelte';
	import AktionKarte from '#lib/components/AktionKarte.svelte';
	import MiniDienstKarte from '#lib/components/MiniDienstKarte.svelte';
	import TerminKarte from '#lib/components/TerminKarte.svelte';
	import TestdatenHinweis from '#lib/components/TestdatenHinweis.svelte';
	import KinderLeiste from '#lib/components/KinderLeiste.svelte';
	import { lager, miniDienst, naechsterTermin, type Abzeichen } from '#lib/demo/daten.ts';
	import { termineFuer } from '#lib/demo/familie.ts';
	import { konten } from '#lib/demo/konten.ts';
	import { abzeichenKatalog } from '#lib/demo/gruppen.ts';
	import { formatDatumLang } from '#lib/format.ts';
	import { resolve } from '$app/paths';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { freieDienste, wartendeTausche } from '#lib/leitung.ts';
	import { abTag, tagSchluessel } from '#lib/kalender.ts';

	// Die nächsten Termine nach dem hervorgehobenen (Testdaten).
	const naechste = $derived(
		abTag(termineFuer(demo.termine, demo.rolle, demo.kind), demoStichtag(tagSchluessel(new Date())))
			.filter((t) => t.id !== 'f-1016')
			.sort((a, b) => a.start.localeCompare(b.start))
			.slice(0, 4)
	);
	// Abenteuer-Pass von Lena aus dem gemeinsamen Zustand, plus ein freies Feld.
	const passAbzeichen = $derived<Abzeichen[]>([
		...abzeichenKatalog
			.filter((a) => demo.abzeichen['k-lena']?.includes(a.id))
			.map((a) => ({ id: a.id, titel: a.titel, farbe: a.farbe, erhalten: true })),
		{ id: 'frei', titel: 'noch frei', farbe: 'petrol', erhalten: false }
	]);

	// Neueste Info der Leitung an Lenas Gruppe (Füchse).
	const neuesteInfo = $derived(demo.infos.find((i) => i.gruppe === 'fuechse'));
	const infoZeit = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});

	// Einstieg in den Leitungsbereich (nur in der Ansicht „Leitung“).
	const offeneAufgaben = $derived(
		wartendeTausche(demo.tausch).length +
			freieDienste(demo.dienstplan, demoStichtag(tagSchluessel(new Date()))).length
	);
	const tag = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});
</script>

<svelte:head><title>Start · Jungschar-Hub</title></svelte:head>

<div class="blatt" aria-hidden="true"></div>

<header class="kopf">
	<div class="zeile">
		<span class="datum">{formatDatumLang(new Date())}</span>
		<TestdatenHinweis />
	</div>
	<h1>Hallo, {konten[demo.rolle].name}</h1>
	<p class="testversion">Testversion: alle Inhalte sind erfunden.</p>
</header>

{#if demo.rolle === 'eltern'}
	<div class="kinder"><KinderLeiste /></div>
{/if}

{#if demo.rolle === 'leitung'}
	<a class="leitung" href={resolve('/leitung')}>
		<span class="leitung-text">
			<strong>Leitungsbereich</strong>
			<span
				>{offeneAufgaben === 0
					? 'Gerade ist nichts offen.'
					: `${offeneAufgaben} offene Punkte bei Tauschen und Mini-Diensten`}</span
			>
		</span>
		<span class="pfeil" aria-hidden="true">→</span>
	</a>
{/if}

{#if neuesteInfo}
	<section class="info" aria-labelledby="info-titel">
		<span class="info-meta"
			>Info an die Gruppe Füchse · {infoZeit.format(new Date(neuesteInfo.zeit))} · von {neuesteInfo.von}</span
		>
		<h2 id="info-titel">{neuesteInfo.betreff}</h2>
		<p>{neuesteInfo.text}</p>
	</section>
{/if}

<div class="raster">
	<div class="spalte">
		<TerminKarte termin={naechsterTermin} />
		<MiniDienstKarte dienst={miniDienst} />
	</div>
	<div class="spalte">
		<AktionKarte aktion={lager} kind="Lena" />
		<AbenteuerPass kind="Lena" abzeichen={passAbzeichen} />
	</div>
</div>

<section class="naechste" aria-labelledby="naechste-titel">
	<div class="naechste-kopf">
		<h2 id="naechste-titel">Als Nächstes</h2>
		<a href={resolve('/kalender')}>Ganzer Kalender →</a>
	</div>
	<div class="liste">
		{#each naechste as termin (termin.id)}
			<div class="mit-tag">
				<span class="tag">{tag.format(new Date(termin.start))}</span>
				<ul><TerminZeile {termin} /></ul>
			</div>
		{/each}
	</div>
</section>

<style>
	.kinder {
		margin-bottom: 16px;
	}
	.blatt {
		position: fixed;
		top: -100px;
		right: -80px;
		width: 280px;
		height: 250px;
		border-radius: 58% 42% 55% 45% / 50% 60% 40% 50%;
		background: var(--akzent-hell);
		z-index: -1;
	}
	.kopf {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-bottom: 18px;
	}
	.zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.datum {
		font-size: 14px;
		color: var(--text-leise);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(32px, 5vw, 44px);
		line-height: 1.05;
	}
	.testversion {
		margin: 0;
		font-size: 13px;
		color: var(--text-leise);
	}
	.leitung {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-bottom: 14px;
		padding: 16px 18px;
		min-height: 64px;
		border-radius: 22px;
		background: var(--navigation);
		color: var(--navigation-text);
		text-decoration: none;
	}
	.leitung-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 14px;
	}
	.leitung strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
		color: #ffffff;
	}
	.pfeil {
		font-size: 20px;
		color: var(--farbe-gelb);
	}
	.info {
		margin-bottom: 14px;
		padding: 16px 18px;
		border-radius: 22px;
		background: var(--zweit-flaeche);
		border-left: 6px solid var(--zweit-akzent);
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.info-meta {
		font-size: 12px;
		font-weight: 700;
		color: var(--zweit-text);
	}
	.info h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
	}
	.info p {
		margin: 0;
		line-height: 1.5;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.raster {
		display: grid;
		gap: 14px;
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.naechste {
		padding-top: 26px;
	}
	.naechste-kopf {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding-bottom: 10px;
	}
	.naechste-kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.naechste-kopf a {
		font-weight: 700;
		text-decoration: none;
	}
	.liste {
		display: grid;
		gap: 10px;
	}
	.liste ul {
		list-style: none;
		margin: 0;
		padding: 0;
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
	@media (min-width: 960px) {
		.liste {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.raster {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px;
			align-items: start;
		}
		.spalte {
			gap: 20px;
		}
	}
</style>
