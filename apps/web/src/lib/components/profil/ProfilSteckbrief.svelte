<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { gruppenText } from '#lib/demo/familie.svelte.ts';
	import type { ProfilDaten } from '#lib/profil.ts';
	import ProfilKinder from './ProfilKinder.svelte';

	/*
	 * Profil „Steckbrief“ (Design-Runde 13.12.): eine karierte Seite im
	 * Jungscharheft mit Spiralbindung. Ein eingeklebtes Sofortbild mit den
	 * Initialen, die Angaben auf Punktlinien. Auf der rechten Seite die Familie,
	 * jedes Kind als Sticker mit Link zum Stammblatt.
	 */
	let { daten }: { daten: ProfilDaten } = $props();
</script>

<div class="heft" class:mit-familie={daten.familienName}>
	<span class="spirale" aria-hidden="true"></span>
	<section class="seite" aria-labelledby="profil-person">
		<p class="ueber" aria-hidden="true">Steckbrief</p>
		<figure class="sofortbild" aria-hidden="true">
			<span class="bild" style:--farbe={daten.farbe}>{daten.initialen}</span>
			<span class="klebe"></span>
			<figcaption>{daten.kontoart}</figcaption>
		</figure>
		<h2 id="profil-person">{daten.name}</h2>
		<dl>
			{#each daten.zeilen as z (z.titel)}
				<div>
					<dt>{z.titel}</dt>
					<dd>{z.wert}</dd>
				</div>
			{/each}
		</dl>
	</section>

	{#if daten.familienName}
		<section class="seite rechts" aria-labelledby="profil-familie">
			<p class="ueber" aria-hidden="true">Meine Leute</p>
			<h2 id="profil-familie">Familie</h2>
			<p class="name"><strong>{daten.familienName}</strong></p>
			<ProfilKinder kinder={daten.kinder} klasse="sticker">
				{#snippet eintrag(kind)}
					<a href={resolve('/mehr/kinder/[kind]', { kind: kind.id })} style:--kind={kind.farbe}>
						<KindMarke {kind} groesse={32} />
						<span class="kind-text">{kind.vorname} · {gruppenText(kind)}</span>
						<Icon name="chevron-right" groesse={16} />
					</a>
				{/snippet}
			</ProfilKinder>
		</section>
	{/if}
</div>

<style>
	.heft {
		--blatt: #fdfbf4;
		--karo: rgb(70 120 160 / 0.13);
		--tinte: #22406e;
		position: relative;
		display: grid;
		margin-top: var(--abstand-2);
		max-width: 62rem;
		border-radius: 6px;
		background:
			linear-gradient(var(--karo) 1px, transparent 1px) 0 0 / 100% 20px,
			linear-gradient(90deg, var(--karo) 1px, transparent 1px) 0 0 / 20px 100%,
			var(--blatt);
		color: #1d2b2c;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.12),
			6px 6px 0 -2px #e9e3d2,
			0 20px 32px -20px rgb(0 0 0 / 0.45);
	}
	:global(:root[data-modus='dunkel']) .heft {
		--blatt: #e7e1d0;
		--karo: rgb(40 80 120 / 0.16);
		box-shadow:
			6px 6px 0 -2px #4a4638,
			0 20px 32px -20px rgb(0 0 0 / 0.7);
	}
	@media (min-width: 900px) {
		.heft.mit-familie {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.heft.mit-familie .spirale {
			display: block;
		}
		.rechts {
			border-left: 1px solid rgb(0 0 0 / 0.08);
			box-shadow: inset 14px 0 18px -16px rgb(0 0 0 / 0.25);
		}
	}
	/* Spiralbindung in der Mitte (nur bei zwei Seiten). */
	.spirale {
		display: none;
		position: absolute;
		left: 50%;
		top: 18px;
		bottom: 18px;
		width: 26px;
		margin-left: -13px;
		background: radial-gradient(
				ellipse 12px 5px at 50% 50%,
				transparent 55%,
				#8d9499 58% 78%,
				transparent 82%
			)
			0 0 / 26px 22px repeat-y;
		z-index: 1;
		pointer-events: none;
	}
	.seite {
		position: relative;
		display: block;
		padding: 26px 30px 30px;
		min-width: 0;
	}
	.ueber {
		margin: 0 0 8px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #8a5d06;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.7rem;
		line-height: 1.15;
	}
	.rechts h2 {
		padding-right: 0;
	}
	/* Sofortbild mit Klebestreifen, leicht schräg. */
	.sofortbild {
		position: relative;
		float: right;
		margin: -4px 0 8px 18px;
		width: 7.2rem;
		padding: 7px 7px 0;
		background: #fff;
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.2),
			0 8px 14px -8px rgb(0 0 0 / 0.45);
		rotate: 3deg;
	}
	.bild {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		background:
			radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.25), transparent 50%), var(--farbe);
		color: #fff;
		font-size: 1.7rem;
		font-weight: 700;
	}
	figcaption {
		padding: 4px 0 6px;
		font-family: 'Caveat', 'Segoe Print', cursive;
		font-size: 1.1rem;
		text-align: center;
		color: var(--tinte);
	}
	.klebe {
		position: absolute;
		top: -10px;
		left: 50%;
		width: 64px;
		height: 20px;
		margin-left: -32px;
		background: rgb(240 225 170 / 0.75);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.08);
		rotate: -5deg;
	}
	dl {
		clear: both;
		margin: 10px 0 0;
		display: grid;
		gap: 4px;
	}
	dl > div {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: baseline;
		gap: 10px;
		min-height: 40px;
		padding-top: 8px;
		border-bottom: 1.5px dotted rgb(30 50 80 / 0.35);
	}
	dt {
		font-size: var(--text-klein);
		font-weight: 700;
		color: #4c6366;
		min-width: 5.5rem;
	}
	dd {
		margin: 0;
		color: var(--tinte);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.name {
		margin: 6px 0 14px;
	}
	.rechts :global(.sticker) {
		display: grid;
		gap: 10px;
	}
	.rechts :global(.sticker a) {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 54px;
		padding: 8px 12px;
		border-radius: 14px;
		background: #fff;
		color: #1d2b2c;
		text-decoration: none;
		box-shadow:
			0 0 0 2px #fff,
			0 0 0 3px color-mix(in srgb, var(--kind) 55%, transparent),
			0 4px 8px -4px rgb(0 0 0 / 0.3);
	}
	.rechts :global(.sticker li:nth-child(odd) a) {
		rotate: -0.6deg;
	}
	.rechts :global(.sticker li:nth-child(even) a) {
		rotate: 0.5deg;
	}
	.rechts :global(.sticker a:hover) {
		box-shadow:
			0 0 0 2px #fff,
			0 0 0 4px var(--kind),
			0 4px 8px -4px rgb(0 0 0 / 0.3);
	}
	.rechts :global(.sticker a:focus-visible) {
		outline: 3px solid var(--tinte);
		outline-offset: 4px;
	}
	.kind-text {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.rechts :global(.sticker a > svg:last-child) {
		color: #6b7a7c;
	}
	@media (max-width: 559px) {
		.seite {
			padding: 20px 16px 24px;
		}
		.sofortbild {
			width: 5.4rem;
		}
		h2 {
			font-size: 1.4rem;
		}
		dl > div {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
</style>
