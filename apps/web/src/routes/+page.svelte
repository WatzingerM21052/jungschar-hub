<script lang="ts">
	import AbenteuerPass from '#lib/components/AbenteuerPass.svelte';
	import AktionKarte from '#lib/components/AktionKarte.svelte';
	import MiniDienstKarte from '#lib/components/MiniDienstKarte.svelte';
	import TerminKarte from '#lib/components/TerminKarte.svelte';
	import TestdatenHinweis from '#lib/components/TestdatenHinweis.svelte';
	import { abenteuerPass, familie, lager, miniDienst, naechsterTermin } from '#lib/demo/daten.ts';
	import { formatDatumLang } from '#lib/format.ts';
</script>

<svelte:head><title>Start · Jungschar-Hub</title></svelte:head>

<div class="blatt" aria-hidden="true"></div>

<header class="kopf">
	<div class="zeile">
		<span class="datum">{formatDatumLang(new Date())}</span>
		<TestdatenHinweis />
	</div>
	<h1>Hallo, {familie.name}</h1>
	<p class="testversion">Testversion: alle Inhalte sind erfunden.</p>
</header>

<div class="raster">
	<div class="spalte">
		<TerminKarte termin={naechsterTermin} />
		<MiniDienstKarte dienst={miniDienst} />
	</div>
	<div class="spalte">
		<AktionKarte aktion={lager} kind="Lena" />
		<AbenteuerPass kind={abenteuerPass.kind} abzeichen={abenteuerPass.abzeichen} />
	</div>
</div>

<style>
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
	.raster {
		display: grid;
		gap: 14px;
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	@media (min-width: 960px) {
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
