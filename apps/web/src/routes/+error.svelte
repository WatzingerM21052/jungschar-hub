<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';

	/*
	 * Eigene Fehlerseite (User 28.11.: „höchst professionell“, 23.12.: „besser
	 * gestalten“). Die ganze Seite ist eine Weggabelung unter dem Himmel der
	 * Tageszeit. In der Mitte steht ein Wegweiser: Der Zettel sagt, was los ist,
	 * die Schilder sind die Wege weiter. Unbekannte Adressen landen über den
	 * `fallback: '404.html'` auch auf GitHub Pages hier.
	 */
	const nichtDa = $derived(page.status === 404);
</script>

<svelte:head
	><title>{nichtDa ? 'Seite nicht gefunden' : 'Etwas ist schiefgelaufen'} · Jungschar-Hub</title
	></svelte:head
>

<div class="welt fehler" class:nacht={dunkel()}>
	<div
		class="landschaft"
		style:background-image="url('{asset('bilder/szenen/weggabelung.svg')}')"
		aria-hidden="true"
	></div>
	<h1>{nichtDa ? 'Hier geht’s nicht weiter' : 'Da ist etwas schiefgelaufen'}</h1>
	<div class="wegweiser">
		<span class="pfosten" aria-hidden="true"></span>
		<svg class="gras" viewBox="0 0 120 40" aria-hidden="true">
			<path
				d="M22 38q-2-12-10-18M30 39q0-16-4-26M40 39q2-12-3-20M50 40q0-9 4-15M66 40q0-10-4-16M78 39q-2-14 4-22M88 39q1-15 7-24M97 38q3-10 11-15"
			/>
			<path
				class="hell"
				d="M26 39q-1-10-8-13M35 40q1-14 5-20M45 40q-1-8-5-12M72 40q1-12 5-17M83 40q0-12-4-18M93 39q0-9 6-13"
			/>
		</svg>
		<div class="zettel">
			<p class="was">
				{nichtDa ? 'Diese Seite gibt es nicht.' : 'Die Seite konnte nicht geladen werden.'}
			</p>
			<p>
				{nichtDa
					? 'Vielleicht ist der Link veraltet oder hat einen Tippfehler.'
					: 'Bitte versuch es gleich noch einmal.'}
			</p>
		</div>
		<nav aria-label="Wege weiter">
			<a class="schild rechts" href={resolve('/')}><span>Zur Startseite</span></a>
			{#if routeOffen('/kalender')}
				<a class="schild links" href={resolve('/kalender')}><span>Kalender</span></a>
			{/if}
			<a class="schild rechts" href={resolve('/spiele')}><span>Ideenkiste</span></a>
		</nav>
	</div>
</div>

<style>
	.fehler {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-5);
		min-height: 660px;
		padding: var(--abstand-5) 16px 110px;
		box-sizing: border-box;
		overflow: hidden;
	}
	/* Der Boden steht unten fest, darüber bleibt der Himmel der App frei. */
	.landschaft {
		position: absolute;
		inset: auto 0 0;
		height: min(82%, 760px);
		z-index: -1;
		background-position: center bottom;
		background-repeat: no-repeat;
		background-size: cover;
	}
	.nacht .landschaft {
		filter: brightness(0.42) saturate(0.75) hue-rotate(18deg);
	}
	/* Dicht über dem Wegweiser, damit oben Sonne und Mond frei bleiben. */
	h1 {
		margin: auto 0 0;
		text-align: center;
		text-wrap: balance;
		font-size: clamp(32px, 5vw, 52px);
		line-height: 1.1;
	}
	.wegweiser {
		--holz: #cfa96a;
		--holz-hell: #e6cb96;
		--holz-tief: #7d5c30;
		position: relative;
		display: grid;
		justify-items: center;
		gap: 14px;
		width: min(100%, 420px);
		padding: 30px 0 84px;
	}
	.nacht .wegweiser {
		--holz: #a78550;
		--holz-hell: #c2a068;
		--holz-tief: #5a4122;
	}
	.pfosten {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 50%;
		z-index: -1;
		width: 30px;
		translate: -50% 0;
		background:
			linear-gradient(
				90deg,
				rgb(255 240 205 / 0.35) 0 3px,
				transparent 6px 58%,
				rgb(40 22 4 / 0.4)
			),
			repeating-linear-gradient(
				91deg,
				transparent 0 6px,
				rgb(60 36 10 / 0.22) 6px 7px,
				transparent 7px 11px
			),
			#94703f;
		clip-path: polygon(0 12px, 50% 0, 100% 12px, 100% 100%, 0 100%);
	}
	/* Schatten und Gras am Fuß */
	.wegweiser::after {
		content: '';
		position: absolute;
		bottom: -9px;
		left: 50%;
		z-index: -2;
		width: 170px;
		height: 20px;
		translate: -42% 0;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgb(30 40 20 / 0.45), transparent);
	}
	.gras {
		position: absolute;
		bottom: -8px;
		left: 50%;
		width: 120px;
		translate: -50% 0;
		fill: none;
		stroke: #3f7d4b;
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.gras .hell {
		stroke: #a9d48a;
		stroke-width: 2;
	}
	.nacht .gras {
		filter: brightness(0.45) saturate(0.75);
	}
	.zettel {
		position: relative;
		box-sizing: border-box;
		width: min(100%, 330px);
		padding: 24px 22px 18px;
		background: linear-gradient(172deg, #fffdf6, #f2e8d0);
		color: #2d2616;
		text-align: center;
		rotate: -1.2deg;
		border-radius: 2px 3px 12px 2px;
		box-shadow:
			0 1px 1px rgb(40 26 8 / 0.3),
			0 12px 20px -8px rgb(40 26 8 / 0.5);
	}
	/* Nagel */
	.zettel::before {
		content: '';
		position: absolute;
		top: 8px;
		left: 50%;
		width: 10px;
		height: 10px;
		translate: -50% 0;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #f2f4f5, #7d868a 60%, #464d50);
		box-shadow: 1px 2px 2px rgb(40 26 8 / 0.45);
	}
	.zettel p {
		margin: 0;
	}
	.zettel .was {
		margin-bottom: 4px;
		font-size: 19px;
		font-weight: 700;
	}
	nav {
		display: grid;
		gap: 12px;
		width: 100%;
	}
	/* Schatten außen am Link, weil clip-path ihn am Brett abschneiden würde. */
	.schild {
		display: block;
		width: 82%;
		color: #2f1f08;
		font-family: var(--schrift-anzeige);
		font-size: 23px;
		text-decoration: none;
		filter: drop-shadow(0 5px 4px rgb(40 26 8 / 0.4));
	}
	.schild.rechts {
		justify-self: end;
		rotate: -1.5deg;
	}
	.schild.links {
		justify-self: start;
		rotate: 1.8deg;
	}
	.schild span {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 56px;
		padding: 0 34px;
		background:
			radial-gradient(circle at 50% 13px, #4a3a20 0 3px, transparent 3.6px),
			radial-gradient(circle at 50% calc(100% - 13px), #4a3a20 0 3px, transparent 3.6px),
			linear-gradient(
				var(--holz-hell) 0 2px,
				transparent 3px calc(100% - 5px),
				var(--holz-tief) calc(100% - 4px)
			),
			repeating-linear-gradient(
				178.6deg,
				transparent 0 7px,
				rgb(94 62 22 / 0.2) 7px 8px,
				transparent 8px 13px
			),
			var(--holz);
	}
	.schild.rechts span {
		background-position:
			-32% 0,
			-32% 0,
			0 0,
			0 0,
			0 0;
		clip-path: polygon(0 0, calc(100% - 26px) 0, 100% 50%, calc(100% - 26px) 100%, 0 100%, 5px 60%);
	}
	.schild.links span {
		background-position:
			32% 0,
			32% 0,
			0 0,
			0 0,
			0 0;
		clip-path: polygon(26px 0, 100% 0, calc(100% - 5px) 55%, 100% 100%, 26px 100%, 0 50%);
	}
	.schild:hover {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
	}
	.schild:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 3px;
	}
	/* Handy: Alles samt Fußzeile passt ohne Scrollen auf den Schirm. */
	@media (max-width: 959px) {
		.fehler {
			gap: var(--abstand-4);
			min-height: 0;
			padding-bottom: 72px;
		}
		.wegweiser {
			padding-bottom: 56px;
		}
	}
</style>
