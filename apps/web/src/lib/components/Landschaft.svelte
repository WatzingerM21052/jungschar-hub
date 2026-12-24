<script lang="ts">
	import { dunkel as modusDunkel } from '#lib/darstellung/modus.svelte.ts';
	import { saison as saisonJetzt } from '#lib/darstellung/jahreszeit.svelte.ts';
	import { uhrTageszeit } from '#lib/darstellung/uhr.svelte.ts';
	import { szenenZeit } from '#lib/tageszeitDokument.ts';
	import { asset } from '$app/paths';
	import { theme as gewaehltesTheme, type ThemeId } from '#lib/darstellung/themes.svelte.ts';
	import {
		ebenenFuer,
		lichtFuer,
		wieseAb,
		wieseFuer,
		type EbenenBild
	} from '#lib/landschaft/ebenen.ts';
	import type { Saison } from '#lib/landschaft/saison.ts';
	import { SZENEN, type SzenenBild, type SzenenWelt } from '#lib/landschaft/szenen-liste.ts';
	import { browserSpeicher, inSaison, naechsteSzene } from '#lib/landschaft/szenenwahl.ts';
	import { HIMMEL, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';

	/*
	 * Landschaft der Startseite und des Einloggens (6.12., User: „die waren
	 * davor viel detaillierter und schöner“): die handgezeichneten Ebenen von
	 * Rework P6 (Wolken, Hügel mit Kirche, Waldrand, Lagerplatz, Erdschichten)
	 * über die ganze Höhe der Seite, dazu die Tageszeit aus der
	 * Landschafts-Runde 5.12.: Himmel je Tageszeit, die Ebenen getönt, nachts
	 * Mond und Sterne, abends und nachts glüht das Lagerfeuer. Die reine
	 * SVG-Szene vom 5.12. und eine veredelte Fassung hat der User im Vergleich
	 * verworfen („unvollständig, verrutscht, undetailliert“), siehe Git-Verlauf.
	 *
	 * Rein dekorativ (`aria-hidden`), fängt keine Klicks. Bewegung nur hier,
	 * nie auf Klickzielen: leichte Parallax über die Scroll-Timeline, treibende
	 * Wolken, funkelnde Sterne; bei `prefers-reduced-motion: reduce` steht
	 * alles still. Der Elternblock braucht `position: relative` und
	 * `isolation: isolate`.
	 */
	/**
	 * `theme`: feste Welt (Vergleichsseite), sonst das gewählte Theme.
	 * `szene`: feste Szene (Vergleichsseite), sonst die nächste aus dem Kartenstapel.
	 */
	/*
	 * `horizont`: zusätzlicher Himmel über den Hügeln (CSS-Länge), z. B. für die
	 * Sternkarte im Abenteuer-Pass (12.12.). Hügel, Wald und Wiese rutschen um
	 * so viel tiefer; ohne Angabe bleibt alles wie auf der Startseite.
	 */
	let {
		jetzt,
		theme,
		szene,
		horizont,
		rand = false,
		saison
	}: {
		jetzt?: Date;
		theme?: ThemeId;
		szene?: string;
		horizont?: string;
		/** Bäume, Zaun und Weg links und rechts der Mitte (Einloggen, breite Fenster). */
		rand?: boolean;
		/** Feste Jahreszeit (Vergleichsseite), sonst die aus den Einstellungen. */
		saison?: Saison;
	} = $props();
	const jahreszeit = $derived(saison ?? saisonJetzt());
	const welt = $derived(theme ?? gewaehltesTheme());
	const ebenen = $derived(ebenenFuer(welt, jahreszeit));
	const wiese = $derived(wieseFuer(welt, jahreszeit));
	const licht = $derived(lichtFuer(welt));
	const lager = $derived(ebenen.find((e) => e.id === 'lager'));

	let uhr = $state(new Date());
	$effect(() => {
		if (jetzt) return;
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});
	// Im Dunkeln die Nachtfassung (Runde 7.12.), außer eine Uhrzeit ist fest vorgegeben.
	const zeit = $derived(
		jetzt ? tageszeitJetzt(jetzt) : szenenZeit(uhrTageszeit(uhr), modusDunkel())
	);

	/** Gras und Ränder: im Sommer ohne Ordner. */
	const beiwerk = (name: 'wiese' | 'rand-links' | 'rand-rechts') =>
		`url("${asset(jahreszeit === 'sommer' ? `landschaft/${name}.svg` : `landschaft/${jahreszeit}/${name}.svg`)}")`;

	const bild = (datei: EbenenBild | SzenenBild) => `url("${asset(`landschaft/${datei}`)}")`;

	/*
	 * Szene je Tageszeit (6.12.): Menschen am Lagerplatz, die zur Tageszeit
	 * passen, gemischt wie ein Kartenstapel (siehe szenenwahl.ts). Gewählt wird
	 * erst im Browser: Die Seiten sind vorgerendert, und so bekommt jeder Besuch
	 * seine eigene Karte. Bis dahin bleibt der Lagerplatz leer.
	 */
	const szenenWelt = $derived<SzenenWelt>(welt in SZENEN ? (welt as SzenenWelt) : 'wald');
	const szenenListe = $derived(SZENEN[szenenWelt][zeit]);
	let gezogen = $state<{ schluessel: string; id: string } | null>(null);
	$effect(() => {
		const schluessel = `jh.szene.${szenenWelt}.${zeit}`;
		const ids = inSaison(szenenListe, jahreszeit).map((s) => s.id);
		if (szene || (gezogen?.schluessel === schluessel && ids.includes(gezogen.id))) return;
		const id = naechsteSzene(ids, schluessel, browserSpeicher);
		gezogen = id ? { schluessel, id } : null;
	});
	const aktuell = $derived(szenenListe.find((s) => s.id === (szene ?? gezogen?.id)) ?? null);
	const szenenBild = (licht: boolean) =>
		`${szenenWelt}/szene-${zeit}-${aktuell?.id}${licht ? '-licht' : ''}.svg` as SzenenBild;

	/*
	 * Himmel: am Vormittag der helle Himmel von P6, sonst die Verläufe der
	 * Tageszeit, gestaucht auf die Höhe bis zum Waldrand (dort beginnt die Wiese).
	 */
	const HIMMEL_HOEHE = 440;
	const himmel = $derived(
		zeit === 'vormittag'
			? 'radial-gradient(120% 340px at 0% 0%, rgba(251, 243, 224, 0.9), rgba(251, 243, 224, 0) 70%), linear-gradient(#e6f4f5 0, #f3f7f6 200px, #fbf3e0 320px)'
			: `linear-gradient(${HIMMEL[zeit].himmel
					.map(([o, f]) => `${f} ${Math.round(o * HIMMEL_HOEHE)}px`)
					.join(', ')})`
	);

	/* Ton über Hügeln, Wald, Wiese und Lager (multiply); der Himmel bleibt frei. */
	const TON: Record<Tageszeit, { farbe: string; anteil: number }> = {
		morgen: { farbe: '#f2b9a6', anteil: 18 },
		vormittag: { farbe: '#ffffff', anteil: 0 },
		nachmittag: { farbe: '#f3d48c', anteil: 12 },
		abend: { farbe: '#d9825a', anteil: 32 },
		nacht: { farbe: '#35528f', anteil: 86 }
	};
	const ton = $derived(TON[zeit]);
	const dunkel = $derived(zeit === 'abend' || zeit === 'nacht');

	// Sterne fest verteilt (gleich bei jedem Laden), nur nachts.
	const sterne = Array.from({ length: 46 }, (_, i) => {
		const z = Math.sin(i * 12.9898) * 43758.5453;
		const r = z - Math.floor(z);
		const z2 = Math.sin(i * 78.233) * 12543.123;
		const r2 = z2 - Math.floor(z2);
		return {
			x: (r * 100).toFixed(2),
			y: (r2 * 240 + 8).toFixed(0),
			g: i % 5 === 0 ? 2 : 1.2,
			v: (i % 7) * 0.6
		};
		// Links oben stehen Datum und Gruß: Dort sähe ein Stern wie ein Punkt in der Schrift aus.
	}).filter((s) => +s.x > 60 || +s.y > 116);
</script>

<div
	class="landschaft"
	data-tageszeit={zeit}
	aria-hidden="true"
	style="--wiese-ab: {wieseAb(ebenen, false)}px; --wiese-ab-handy: {wieseAb(
		ebenen,
		true
	)}px; --ton: {ton.farbe}; --ton-anteil: {ton.anteil}%; --wiese-oben: {wiese.oben}; --wiese-mitte: {wiese.mitte}; --wiese-unten: {wiese.unten}; --wiese-licht: {wiese.licht}"
	style:background={himmel}
	style:--horizont={horizont}
	style:--ton-ab={horizont ? '-340px' : undefined}
	style:--ton-weich={horizont ? '240px' : undefined}
>
	{#if zeit === 'nacht'}
		<svg class="sterne" width="100%" height="260">
			{#each sterne as s, i (i)}
				<circle cx="{s.x}%" cy={s.y} r={s.g} style:animation-delay="{s.v}s" />
			{/each}
		</svg>
		<span class="mond"></span>
	{/if}
	<div class="wiese">
		<div class="gras" style:background-image={beiwerk('wiese')}></div>
		{#if rand}
			<div class="rand links" style:background-image={beiwerk('rand-links')}></div>
			<div class="rand rechts" style:background-image={beiwerk('rand-rechts')}></div>
		{/if}
	</div>
	{#each ebenen as e (e.id)}
		<div
			class={['ebene', e.id, e.anker]}
			class:kachel={e.kachel}
			style="--versatz: {e.versatz}px; --hoehe: {e.hoehe}px; --versatz-handy: {e.handy?.versatz ??
				e.versatz}px; --hoehe-handy: {e.handy?.hoehe ?? e.hoehe}px; --tiefe: {e.tiefe}px"
		>
			<div class="bild" style:background-image={bild(e.bild)}></div>
		</div>
	{/each}
	{#if aktuell && lager}
		{#key `${szenenWelt}/${zeit}/${aktuell.id}`}
			<div
				class="ebene unten szene"
				style="--versatz: {lager.versatz}px; --hoehe: {lager.hoehe}px; --versatz-handy: {lager.handy
					?.versatz ?? lager.versatz}px; --hoehe-handy: {lager.handy?.hoehe ??
					lager.hoehe}px; --tiefe: {lager.tiefe}px"
			>
				<div class="bild" style:background-image={bild(szenenBild(false))}></div>
			</div>
		{/key}
	{/if}
	<div class="ton"></div>
	{#if zeit === 'nacht'}<div class="mondlicht"></div>{/if}
	{#if dunkel && licht && lager}
		<div
			class="ebene unten licht"
			style="--versatz: {lager.versatz}px; --hoehe: {lager.hoehe}px; --versatz-handy: {lager.handy
				?.versatz ?? lager.versatz}px; --hoehe-handy: {lager.handy?.hoehe ??
				lager.hoehe}px; --tiefe: {lager.tiefe}px"
		>
			<div class="bild" style:background-image={bild(licht)}></div>
		</div>
	{/if}
	{#if dunkel && aktuell?.licht && lager}
		<div
			class="ebene unten licht szene"
			style="--versatz: {lager.versatz}px; --hoehe: {lager.hoehe}px; --versatz-handy: {lager.handy
				?.versatz ?? lager.versatz}px; --hoehe-handy: {lager.handy?.hoehe ??
				lager.hoehe}px; --tiefe: {lager.tiefe}px"
		>
			<div class="bild" style:background-image={bild(szenenBild(true))}></div>
		</div>
	{/if}
	{#if dunkel}<div class="glut"></div>{/if}
</div>

<style>
	.landschaft {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
	}
	/* Wiese ab der Unterkante des Waldrands bis zum Boden, mit zwei Lichtflecken. */
	.wiese {
		position: absolute;
		inset: calc(var(--wiese-ab-handy) + var(--horizont, 0px) - 26px) 0 0;
		background:
			radial-gradient(70% 220px at 12% 22%, var(--wiese-licht), transparent 70%),
			radial-gradient(60% 260px at 92% 62%, var(--wiese-licht), transparent 70%),
			linear-gradient(var(--wiese-oben) 0, var(--wiese-mitte) 55%, var(--wiese-unten) 100%);
	}
	/* Gras, Blumen und Steine auf der freien Wiese, damit sie nicht leer wirkt (23.12.). */
	.gras {
		position: absolute;
		inset: 40px 0 0;
		background-size: 960px 640px;
		mask-image: linear-gradient(transparent, #000 120px);
	}
	.rand {
		display: none;
		position: absolute;
		top: 30px;
		width: calc(50% - 240px);
		height: 620px;
		background-repeat: no-repeat;
		background-size: 520px 620px;
	}
	.rand.links {
		left: 0;
		background-position: right top;
	}
	.rand.rechts {
		right: 0;
		background-position: left top;
	}
	@media (min-width: 1100px) {
		.rand {
			display: block;
		}
	}
	/* Ton der Tageszeit ab den Hügeln abwärts, oben weich eingeblendet. */
	.ton {
		position: absolute;
		inset: calc(var(--ton-ab, 90px) + var(--horizont, 0px)) 0 0;
		z-index: 5;
		background: color-mix(in oklab, var(--ton) var(--ton-anteil), transparent);
		mix-blend-mode: multiply;
		mask-image: linear-gradient(transparent, #000 var(--ton-weich, 90px));
	}
	/* Mondlicht über Himmel und Hügeln, damit die Nacht blau statt grau wirkt (23.12.). */
	.mondlicht {
		position: absolute;
		inset: 0;
		z-index: 5;
		background: radial-gradient(60% 520px at 86% 60px, rgb(170 196 255 / 0.2), transparent 75%);
	}
	/* Der Waldrand läuft unten in die Wiese aus, sonst bleibt je nach Welt eine Kante (23.12.). */
	.wald .bild {
		mask-image: linear-gradient(#000 calc(100% - 24px), transparent);
	}
	/* Wolken: abends in der Dämmerung (heller Gruß davor), nachts kaum noch zu sehen. */
	[data-tageszeit='abend'] .wolken {
		opacity: 0.6;
		filter: brightness(0.66) sepia(0.25) hue-rotate(200deg) saturate(1.7);
	}
	[data-tageszeit='nacht'] .wolken {
		opacity: 0.18;
	}
	/* Kinder der Szene über dem Nachtton, sonst verschwinden sie im Dunkel (24.12.). */
	[data-tageszeit='nacht'] .szene:not(.licht) {
		z-index: 6;
		filter: brightness(0.74) saturate(0.85);
	}
	.sterne {
		position: absolute;
		inset: 0 0 auto;
		fill: #f3f1e6;
	}
	.mond {
		position: absolute;
		z-index: 6;
		top: 54px;
		right: 12%;
		width: 46px;
		height: 46px;
		border-radius: 50%;
		background: #f3efe0;
		box-shadow:
			0 0 0 10px rgba(243, 239, 224, 0.08),
			0 0 40px 12px rgba(243, 239, 224, 0.25);
	}
	/* Lagerfeuer leuchtet abends und nachts: Lichthof über dem Feuer (Lager-Ebene, Mitte). */
	.glut {
		position: absolute;
		z-index: 6;
		left: calc(50% - 22px * var(--massstab) - 160px);
		bottom: calc(var(--lager-versatz) + 70px * var(--massstab) - 120px);
		width: 320px;
		height: 240px;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgba(255, 196, 102, 0.55), rgba(255, 196, 102, 0));
		mix-blend-mode: screen;
		--massstab: calc(250 / 300);
		--lager-versatz: 64px;
	}
	[data-tageszeit='abend'] .glut {
		opacity: 0.6;
	}
	/* Warme Fenster über dem Ton: abends gedämpft, nachts voll. */
	.licht {
		z-index: 6;
	}
	[data-tageszeit='abend'] .licht {
		opacity: 0.7;
	}
	.ebene {
		position: absolute;
		left: 0;
		right: 0;
		height: var(--hoehe-handy);
	}
	.ebene.oben {
		top: calc(var(--versatz-handy) + var(--horizont, 0px));
	}
	.ebene.unten {
		bottom: var(--versatz-handy);
	}
	.bild {
		position: absolute;
		inset: 0;
		background-repeat: no-repeat;
		background-position: center bottom;
		background-size: auto 100%;
	}
	.kachel .bild {
		background-repeat: repeat-x;
	}
	/* Die Wolken sind breiter als der Ausschnitt, damit beim Treiben kein Rand sichtbar wird. */
	.wolken .bild {
		inset: 0 -60px;
	}
	/* Am Handy läuft der Untertitel über die ganze Breite: Mond hoch neben den Titel. */
	@media (max-width: 639px) {
		.mond {
			/* Über der Begrüßung, damit er nicht auf langen Namen liegt. */
			top: 4px;
			right: 5%;
			width: 32px;
			height: 32px;
		}
	}
	@media (min-width: 960px) {
		.wiese {
			inset: calc(var(--wiese-ab) + var(--horizont, 0px) - 26px) 0 0;
		}
		.ebene {
			height: var(--hoehe);
		}
		.ebene.oben {
			top: calc(var(--versatz) + var(--horizont, 0px));
		}
		.ebene.unten {
			bottom: var(--versatz);
		}
		.glut {
			--massstab: 1;
			--lager-versatz: 84px;
		}
		.mond {
			width: 54px;
			height: 54px;
		}
	}

	/*
	 * Parallax über die Scroll-Timeline des Dokuments: ferne Ebenen bleiben
	 * länger im Bild (sinken mit), der Lagerplatz kommt am Ende ein Stück herauf.
	 * `translate` nur auf den Ebenen, nie auf Inhalt oder Klickzielen.
	 */
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: scroll()) {
			.ebene.oben {
				animation: sinken linear both;
				animation-timeline: scroll(root block);
			}
			.ebene.unten,
			.glut {
				animation: steigen linear both;
				animation-timeline: scroll(root block);
			}
		}
		.wolken .bild {
			animation: treiben 90s ease-in-out infinite alternate;
		}
		.sterne circle {
			animation: funkeln 4s ease-in-out infinite alternate;
		}
		/* Die Szene blendet sanft ein (nur Deckkraft, das Bild bewegt sich nicht). */
		.szene .bild {
			animation: einblenden 0.8s ease-out both;
		}
		.glut {
			--tiefe: 28px;
		}
	}
	@keyframes sinken {
		to {
			translate: 0 var(--tiefe);
		}
	}
	@keyframes steigen {
		from {
			translate: 0 var(--tiefe);
		}
	}
	@keyframes treiben {
		from {
			translate: -40px 0;
		}
		to {
			translate: 40px 0;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
	@keyframes funkeln {
		from {
			opacity: 1;
		}
		to {
			opacity: 0.35;
		}
	}
</style>
