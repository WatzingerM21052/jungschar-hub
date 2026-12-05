<script lang="ts">
	import { farbenFuer, formen, seeGlanz } from '#lib/landschaft/huegelland.ts';
	import { tageszeitJetzt } from '#lib/tageszeit.ts';

	/*
	 * Landschaft der Startseite und des Einloggens (Landschafts-Runde 5.12.,
	 * Entwurf Qm2uLEhta2NzPS7d2LgkhV): Hügelland mit Alpen, Kirche, See und
	 * Zeltlager, unten verankert. Formen fest (`lib/landschaft/huegelland.ts`),
	 * Himmel, Licht und Farben folgen der lokalen Uhrzeit wie beim
	 * Tageshimmel der Minis. Der Himmel füllt die ganze Fläche bis oben (5.12.:
	 * der frühere Übergang in den hellen Seitengrund wirkte wie ein Schleier);
	 * Schrift auf dem Himmel stellt die Seite abends und nachts hell.
	 * Rein dekorativ (`aria-hidden`), fängt keine Klicks.
	 *
	 * Bewegung nur hier, nie auf Klickzielen: Die Wolken treiben langsam, bei
	 * `prefers-reduced-motion: reduce` steht alles still.
	 *
	 * Der Elternblock braucht `position: relative` und `isolation: isolate`.
	 */
	let { jetzt }: { jetzt?: Date } = $props();

	let uhr = $state(new Date());
	$effect(() => {
		if (jetzt) return;
		const takt = setInterval(() => (uhr = new Date()), 60_000);
		return () => clearInterval(takt);
	});

	const zeit = $derived(tageszeitJetzt(jetzt ?? uhr));
	const f = $derived(farbenFuer(zeit));
	const glanz = $derived(seeGlanz(f.sonne.x));
	const uid = $props.id();
	const id = (name: string) => `${name}-${uid}`;
	const url = (name: string) => `url(#${id(name)})`;
	const k = formen;
</script>

<div
	class="landschaft"
	data-tageszeit={zeit}
	style:background-color={f.himmel[0]}
	aria-hidden="true"
>
	<svg class="szene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
		<defs>
			<linearGradient id={id('himmel')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0.16" stop-color={f.himmel[0]} />
				<stop offset="0.3" stop-color={f.himmel[1]} />
				<stop offset="0.42" stop-color={f.himmel[2]} />
				<stop offset="0.6" stop-color={f.himmel[3]} />
			</linearGradient>
			<radialGradient id={id('schein')}>
				<stop offset="0" stop-color={f.gestirn} stop-opacity="0.75" />
				<stop offset="1" stop-color={f.gestirn} stop-opacity="0" />
			</radialGradient>
			<radialGradient id={id('feuer')}>
				<stop offset="0" stop-color="#ffc56b" stop-opacity="0.8" />
				<stop offset="1" stop-color="#ffc56b" stop-opacity="0" />
			</radialGradient>
			<linearGradient id={id('horizont')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.gestirn} stop-opacity="0" />
				<stop offset="0.7" stop-color={f.gestirn} stop-opacity={f.glut} />
				<stop offset="1" stop-color={f.gestirn} stop-opacity="0" />
			</linearGradient>
			<linearGradient id={id('nebel')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.nebelFarbe} stop-opacity="0" />
				<stop offset="0.5" stop-color={f.nebelFarbe} stop-opacity="0.45" />
				<stop offset="1" stop-color={f.nebelFarbe} stop-opacity="0" />
			</linearGradient>
			<linearGradient id={id('see')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.seeOben} />
				<stop offset="1" stop-color={f.seeUnten} />
			</linearGradient>
			<linearGradient id={id('dunst')} x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color={f.dunst} stop-opacity="0" />
				<stop offset="1" stop-color={f.dunst} stop-opacity="0.45" />
			</linearGradient>
		</defs>

		<rect width="1440" height="900" fill={url('himmel')} />
		{#if f.sterne}
			<path d={k.sterne} fill="#fffbe9" opacity={f.sterne} />
			{#if f.mond}
				<ellipse
					cx="760"
					cy="230"
					rx="760"
					ry="70"
					transform="rotate(-12 760 230)"
					fill="#dfe6ff"
					opacity="0.1"
				/>
			{/if}
		{/if}
		<g transform="translate({f.sonne.x} {f.sonne.y})">
			<circle r="190" fill={url('schein')} />
			<circle r={f.sonne.r} fill={f.gestirn} />
			{#if f.mond}<circle r={f.sonne.r} cx="12" cy="-8" fill={f.himmel[1]} />{/if}
		</g>
		{#if f.wolken}
			<g class="wolken" fill={f.wolke} opacity={f.wolken}>
				<path
					d="M180 270c0-22 20-36 40-30 8-20 40-26 56-8 22-6 44 8 42 30 16 2 24 12 24 22H160c-8-8-2-16 20-14z"
				/>
				<path
					d="M760 230c0-16 16-26 30-22 6-15 30-19 42-6 16-4 32 6 30 22 12 1 18 9 18 16H746c-6-6-2-12 14-10z"
				/>
				<path
					d="M1180 300c0-18 17-30 34-25 7-17 34-22 47-7 19-5 37 7 36 25 13 2 20 10 20 18h-150c-7-7-2-13 13-11z"
				/>
			</g>
		{/if}
		{#if f.voegel}
			<path
				d={k.voegel}
				fill="none"
				stroke={f.vogel}
				stroke-width="1.6"
				stroke-linecap="round"
				opacity="0.7"
			/>
		{/if}
		<rect y="300" width="1440" height="220" fill={url('horizont')} />
		<path d={k.alpenFern} fill={f.alpenFern} />
		<path d={k.alpen} fill={f.alpen} />
		<path d={k.alpenLicht} fill={f.alpenLicht} opacity="0.55" />
		<path d={k.schnee} fill={f.schnee} />
		<rect y="380" width="1440" height="170" fill={url('dunst')} />
		<path d={k.fern} fill={f.fern} />
		<path d={k.fernWald} fill={f.fernWald} />
		<rect y="540" width="1440" height="90" fill={url('nebel')} opacity={f.nebel} />
		<path d={k.mitte} fill={f.mitte} />
		<path d={k.feld} fill={f.feld} opacity="0.85" />
		<path d={k.hecken} fill={f.hecke} />
		<path d={k.kirche.schiff} fill={f.kirche} />
		<path d={k.kirche.dach} fill={f.dach} />
		<path d={k.kirche.turm} fill={f.kircheLicht} />
		<path d={k.kirche.spitze} fill={f.dach} />
		<path d={k.kirche.fenster} fill={f.fenster} />
		<path d={k.see} fill={url('see')} />
		<path
			d={glanz}
			fill="none"
			stroke={f.gestirn}
			stroke-width="2"
			stroke-linecap="round"
			opacity={f.glanz}
		/>
		<path d={k.seeUfer} fill="none" stroke={f.licht} stroke-width="1.5" opacity="0.6" />
		<path d={k.nah} fill={f.nah} />
		<path d={k.nahKante} fill="none" stroke={f.licht} stroke-width="2.5" opacity="0.7" />
		<path d={k.weg} fill={f.weg} />
		<path d={k.zelte.licht} fill={f.zeltLicht} />
		<path d={k.zelte.schatten} fill={f.zeltSchatten} />
		<path d={k.zelte.tuer} fill={f.zeltTuer} />
		<g transform="translate({k.feuer.x} {k.feuer.y})">
			{#if f.feuer}<circle r="120" fill={url('feuer')} opacity={f.feuer} />{/if}
			<path d="M-16 4l32-8M-16-4l32 8" stroke={f.stamm} stroke-width="5" stroke-linecap="round" />
			{#if f.feuer}
				<path
					class="flamme"
					d="M0-30c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 5-10 6-16 2 5 4 7 6 8 1-6 0-10 0-14z"
					fill="#f6a03c"
					opacity={f.feuer}
				/>
				<path
					d="M0-14c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6 6-11z"
					fill="#ffe08a"
					opacity={f.feuer}
				/>
			{/if}
		</g>
		<path d={k.baeume.stamm} fill={f.stamm} />
		<path d={k.baeume.schatten} fill={f.baumSchatten} />
		<path d={k.baeume.krone} fill={f.baum} />
		<path d={k.baeume.licht} fill={f.baumLicht} />
		<path d={k.tannen.dunkel} fill={f.tanne} />
		<path d={k.tannen.hell} fill={f.tanneLicht} />
	</svg>
</div>

<style>
	.landschaft {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		transition: background-color 2s ease;
	}
	/* Unten verankert; darüber setzt die Fläche den Himmel in seiner oberen Farbe fort. */
	.szene {
		position: absolute;
		left: 50%;
		bottom: 0;
		/* Schmal bleibt die Mitte (See, Weg, Lager) im Bild, beide Ränder werden beschnitten. */
		translate: -50% 0;
		width: max(100%, 896px);
		height: auto;
		/* Ganze Szene sichtbar; schmal wird seitlich beschnitten statt oben. */
		aspect-ratio: 1440 / 900;
		display: block;
	}
	@media (prefers-reduced-motion: no-preference) {
		.wolken {
			animation: treiben 90s ease-in-out infinite alternate;
		}
		.flamme {
			transform-box: fill-box;
			transform-origin: 50% 100%;
			animation: flackern 2.4s ease-in-out infinite alternate;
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
	@keyframes flackern {
		from {
			scale: 1 1;
		}
		to {
			scale: 0.92 1.06;
		}
	}
</style>
