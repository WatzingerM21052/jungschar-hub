<script lang="ts">
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import type { DankesblattDaten } from '#lib/demo/minisAbschied.svelte.ts';

	/*
	 * Dankesblatt für ehemalige Minis (Rework P9f2b, Spez. §3.4): schlicht,
	 * ein A4-Blatt zum Drucken oder als PDF. Am Bildschirm mittig als Blatt,
	 * am Handy volle Breite; gedruckt nur das Blatt ohne Rahmen.
	 */
	let { daten }: { daten: DankesblattDaten } = $props();
</script>

<article class="dankesblatt">
	<img class="zeichen" src={zeichen} alt="Jungschar-Zeichen" width="96" height="96" />
	<h1>Danke, {daten.name}!</h1>
	<p class="zeitraum">{daten.zeitraum}</p>
	<p class="dienste">{daten.dienste === 1 ? '1 Dienst' : `${daten.dienste} Dienste`}</p>
	<p class="text">
		Danke für deinen Dienst als Mini. Du hast unsere Gottesdienste mitgetragen, und wir freuen uns,
		wenn wir uns weiter sehen.
	</p>
	<div class="linien">
		<p class="linie">Datum</p>
		<p class="linie">Unterschrift</p>
	</div>
</article>

<style>
	.dankesblatt {
		box-sizing: border-box;
		width: 100%;
		max-width: 210mm;
		min-height: 297mm;
		margin: 0 auto;
		padding: 20mm;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		background: var(--flaeche);
		color: var(--text);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		font-family: var(--schrift-text);
	}
	.zeichen {
		width: 96px;
		height: 96px;
		object-fit: contain;
		margin-bottom: var(--abstand-5);
	}
	h1 {
		margin: 0 0 var(--abstand-3);
		font-size: 34px;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.zeitraum {
		margin: 0;
		color: var(--text-leise);
		font-size: 17px;
	}
	.dienste {
		margin: var(--abstand-6) 0;
		font-size: 44px;
		font-weight: 700;
		color: var(--akzent);
	}
	.text {
		margin: 0;
		max-width: 34em;
		font-size: 18px;
		line-height: 1.55;
	}
	.linien {
		margin-top: auto;
		padding-top: 30mm;
		width: 100%;
		display: flex;
		gap: 16mm;
	}
	.linie {
		flex: 1;
		margin: 0;
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--text);
		font-size: 14px;
		color: var(--text-leise);
		text-align: left;
	}
	@media (max-width: 600px) {
		.dankesblatt {
			min-height: 0;
			padding: var(--abstand-6) var(--abstand-4);
			border-left: 0;
			border-right: 0;
			border-radius: 0;
		}
		.linien {
			padding-top: 48px;
			gap: var(--abstand-5);
		}
	}
	@media print {
		@page {
			size: A4;
			margin: 20mm;
		}
		/* Nur das Blatt: alles ausblenden, was es nicht enthält (wie PlanDruck). */
		:global(
			body:has(.dankesblatt) *:not(:has(.dankesblatt)):not(.dankesblatt):not(.dankesblatt *)
		) {
			display: none !important;
		}
		:global(body:has(.dankesblatt) *:has(.dankesblatt)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			max-width: none !important;
			width: auto !important;
			min-height: 0 !important;
			background: none !important;
			box-shadow: none !important;
			overflow: visible !important;
		}
		:global(html:has(.dankesblatt)),
		:global(body:has(.dankesblatt)) {
			background: #fff !important;
		}
		.dankesblatt {
			max-width: none;
			min-height: 250mm;
			padding: 0;
			border: 0;
			border-radius: 0;
			background: #fff;
			color: #000;
		}
		.zeitraum,
		.linie {
			color: #333;
		}
		.dienste {
			color: #000;
		}
		.linie {
			border-top-color: #000;
		}
	}
</style>
