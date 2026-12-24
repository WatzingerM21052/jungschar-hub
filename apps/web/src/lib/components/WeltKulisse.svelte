<!--
	Fußzeilen-Kulisse der eigenen Theme-Welten (6.12., User: „Ausschnitt der
	Theme-Welt“, „dieselbe Szene“): Wo der Wald die gezeichnete Wiesenkulisse
	hat, zeigen die anderen Themes die Mitte ihrer Startseiten-Welt, verkleinert
	und blass auf der Hügelkante der Fußzeile: Waldrand und Lagerplatz der Welt,
	darunter die Wiese in ihren Farben, darauf dieselbe Szene, die gerade auf der
	Startseite dran ist (`aktuelleSzene`, es wird keine neue Karte gezogen).

	Tageszeit wie überall über `data-tageszeit` am <html>: Ton der Tageszeit
	über dem Bild, abends und nachts leuchten Fenster, Laternen und Lampen.
	Reine Dekoration, ohne Bewegung (die Szene blendet nur ein), ohne Filter.
	Maße wie die Wiesenkulisse, damit die Fußzeile gleich hoch bleibt.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { saison } from '#lib/darstellung/jahreszeit.svelte.ts';
	import type { ThemeId } from '#lib/darstellung/themes.svelte.ts';
	import { ebenenFuer, lichtFuer, wieseFuer, type EbenenBild } from '#lib/landschaft/ebenen.ts';
	import { SZENEN, type SzenenBild, type SzenenWelt } from '#lib/landschaft/szenen-liste.ts';
	import { aktuelleSzene, browserSpeicher, inSaison } from '#lib/landschaft/szenenwahl.ts';
	import { tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';
	import { tageszeitBeobachten } from '#lib/tageszeitDokument.ts';

	let { welt }: { welt: ThemeId } = $props();

	let zeit = $state<Tageszeit>(tageszeitJetzt(new Date()));
	onMount(() => tageszeitBeobachten((z) => (zeit = z)));

	const ebenen = $derived(ebenenFuer(welt, saison()));
	const wald = $derived(ebenen.find((e) => e.id === 'wald')!);
	const lager = $derived(ebenen.find((e) => e.id === 'lager')!);
	const wiese = $derived(wieseFuer(welt, saison()));
	const licht = $derived(lichtFuer(welt));
	const dunkel = $derived(zeit === 'abend' || zeit === 'nacht');

	const szenenWelt = $derived<SzenenWelt>(welt in SZENEN ? (welt as SzenenWelt) : 'wald');
	const liste = $derived(inSaison(SZENEN[szenenWelt][zeit], saison()));
	let szeneId = $state<string | undefined>();
	$effect(() => {
		const ids = liste.map((s) => s.id);
		szeneId = aktuelleSzene(ids, `jh.szene.${szenenWelt}.${zeit}`, browserSpeicher);
	});
	const szene = $derived(liste.find((s) => s.id === szeneId));

	const bild = (datei: EbenenBild | SzenenBild) => `url("${asset(`landschaft/${datei}`)}")`;
	const szenenBild = (id: string, mitLicht: boolean) =>
		`${szenenWelt}/szene-${zeit}-${id}${mitLicht ? '-licht' : ''}.svg` as SzenenBild;
</script>

<div
	class="kulisse"
	aria-hidden="true"
	data-tageszeit={zeit}
	style="--wiese-oben: {wiese.oben}; --wiese-unten: {wiese.unten}"
>
	<div class="blass">
		<div class="wiese"></div>
		<div class="ebene wald" style:background-image={bild(wald.bild)}></div>
		<div class="ebene lager" style:background-image={bild(lager.bild)}></div>
		{#if szene}
			{#key szene.id}
				<div
					class="ebene lager szene"
					style:background-image={bild(szenenBild(szene.id, false))}
				></div>
			{/key}
		{/if}
	</div>
	<!-- Ton nur auf den gezeichneten Flächen (Maske aus denselben Bildern), der Himmel bleibt frei. -->
	<div
		class="ton"
		style:mask-image="{bild(wald.bild)}, {bild(lager.bild)}{szene
			? `, ${bild(szenenBild(szene.id, false))}`
			: ''}, linear-gradient(#000, #000)"
	></div>
	{#if dunkel}<div class="glut"></div>{/if}
	{#if dunkel && licht}
		<div class="ebene lager leuchten" style:background-image={bild(licht)}></div>
	{/if}
	{#if dunkel && szene?.licht}
		<div
			class="ebene lager leuchten szene"
			style:background-image={bild(szenenBild(szene.id, true))}
		></div>
	{/if}
</div>

<style>
	/* Gleiche Maße wie die Wiesenkulisse: im Fluss, Fuß hinter der Hügelkante. */
	.kulisse {
		--k: 0.5;
		position: relative;
		z-index: -1;
		height: 136px;
		margin-bottom: -16px;
		overflow: hidden;
		pointer-events: none;
		mask-image: linear-gradient(to bottom, transparent 0, #000 26%);
	}
	@media (min-width: 960px) {
		.kulisse {
			--k: 0.62;
			height: 170px;
			margin-bottom: -22px;
		}
	}
	/* Blass wie die Wiesenkulisse: Text und Karten darüber bleiben klar lesbar. */
	.blass {
		position: absolute;
		inset: 0;
		opacity: 0.62;
	}
	.wiese {
		position: absolute;
		inset: auto 0 0;
		height: calc(150px * var(--k));
		background: linear-gradient(var(--wiese-oben), var(--wiese-unten));
		mask-image: linear-gradient(to bottom, transparent 0, #000 40px);
	}
	.ebene {
		position: absolute;
		left: 0;
		right: 0;
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: auto 100%;
	}
	/* Waldrand der Welt hinter dem Lagerplatz, gekachelt wie auf der Startseite. */
	.wald {
		bottom: calc(12px * var(--k));
		height: calc(240px * var(--k));
		background-repeat: repeat-x;
	}
	.lager {
		bottom: 0;
		height: calc(300px * var(--k));
	}
	/*
	 * Ton der Tageszeit (wie auf der Startseite). Die Maske besteht aus denselben
	 * Bildern mit denselben Maßen (Wald, Lager, Szene) plus der Wiese unten.
	 */
	.ton {
		position: absolute;
		inset: 0;
		background: var(--szene-ton, #fff);
		mix-blend-mode: multiply;
		opacity: 0;
		mask-repeat: repeat-x, no-repeat, no-repeat, no-repeat;
		mask-position:
			left 50% bottom calc(12px * var(--k)),
			50% 100%,
			50% 100%,
			50% 100%;
		mask-size:
			auto calc(240px * var(--k)),
			auto calc(300px * var(--k)),
			auto calc(300px * var(--k)),
			100% calc(110px * var(--k));
	}
	/* Feuerschein abends und nachts: das Feuer steht in allen Welten bei M − 22, y 246. */
	.glut {
		position: absolute;
		left: calc(50% - 22px * var(--k) - 90px);
		bottom: calc(54px * var(--k) - 50px);
		width: 180px;
		height: 120px;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(255, 196, 102, 0.5), rgba(255, 196, 102, 0));
		mix-blend-mode: screen;
	}
	[data-tageszeit='abend'] .glut {
		opacity: 0.6;
	}
	[data-tageszeit='morgen'] .ton {
		opacity: 0.18;
	}
	[data-tageszeit='nachmittag'] .ton {
		opacity: 0.12;
	}
	[data-tageszeit='abend'] .ton {
		opacity: 0.32;
	}
	[data-tageszeit='nacht'] .ton {
		opacity: 0.55;
	}
	[data-tageszeit='abend'] .leuchten {
		opacity: 0.7;
	}
	@media (prefers-reduced-motion: no-preference) {
		.szene {
			animation: einblenden 0.8s ease-out both;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
</style>
