<script lang="ts">
	import { resolve } from '$app/paths';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { gruppenText } from '#lib/demo/familie.svelte.ts';
	import type { ProfilDaten } from '#lib/profil.ts';
	import ProfilKinder from './ProfilKinder.svelte';

	/*
	 * Profil „Türschild & Schlüsselbrett“ (Design-Runde 13.12.): an der Tür ein
	 * graviertes Messingschild mit dem Namen, darunter ein Emailschild mit den
	 * Angaben. Daneben das Schlüsselbrett der Familie: jedes Kind ein
	 * Anhänger am Haken, der zum Stammblatt führt.
	 */
	let { daten }: { daten: ProfilDaten } = $props();
</script>

<div class="flur" class:mit-familie={daten.familienName}>
	<section class="tuer" aria-labelledby="profil-person">
		<div class="messing">
			<span class="schraube l" aria-hidden="true"></span>
			<h2 id="profil-person">{daten.name}</h2>
			<span class="schraube r" aria-hidden="true"></span>
		</div>
		<div class="email-schild">
			<dl>
				{#each daten.zeilen as z (z.titel)}
					<div>
						<dt>{z.titel}</dt>
						<dd>{z.wert}</dd>
					</div>
				{/each}
			</dl>
		</div>
		<span class="klinke" aria-hidden="true"></span>
	</section>

	{#if daten.familienName}
		<section class="brett" aria-labelledby="profil-familie">
			<header class="brett-kopf">
				<h2 id="profil-familie">Familie</h2>
				<p><strong>{daten.familienName}</strong></p>
			</header>
			<ProfilKinder kinder={daten.kinder} klasse="haken">
				{#snippet eintrag(kind)}
					<a href={resolve('/mehr/kinder/[kind]', { kind: kind.id })} style:--kind={kind.farbe}>
						<span class="ring" aria-hidden="true"></span>
						<span class="anhaenger">
							<KindMarke {kind} groesse={30} />
							<span class="kind-text">{kind.vorname} · {gruppenText(kind)}</span>
						</span>
					</a>
				{/snippet}
			</ProfilKinder>
		</section>
	{/if}
</div>

<style>
	.flur {
		display: grid;
		gap: var(--abstand-5);
		align-items: start;
		margin-top: var(--abstand-2);
	}
	@media (min-width: 1024px) {
		.flur.mit-familie {
			grid-template-columns: minmax(0, 26rem) minmax(0, 1fr);
		}
	}
	/* Tür: lackiertes Holz mit zwei Kassetten. */
	.tuer {
		--holz: #7a4f2c;
		position: relative;
		display: grid;
		justify-items: center;
		gap: 22px;
		padding: 38px 28px 84px;
		border-radius: 10px 10px 4px 4px;
		background:
			linear-gradient(rgb(0 0 0 / 0.14), rgb(0 0 0 / 0.14)) 22px 22px / calc(100% - 44px) 2px
				no-repeat,
			linear-gradient(rgb(255 255 255 / 0.1), rgb(255 255 255 / 0.1)) 22px 24px / calc(100% - 44px)
				1px no-repeat,
			repeating-linear-gradient(
				90deg,
				rgb(0 0 0 / 0.06) 0 2px,
				transparent 2px 11px,
				rgb(255 255 255 / 0.04) 11px 13px,
				transparent 13px 29px
			),
			linear-gradient(90deg, #6a4224, var(--holz) 30%, #8b5c35 60%, #6a4224);
		box-shadow:
			inset 0 0 0 6px rgb(0 0 0 / 0.12),
			inset 0 0 0 7px rgb(255 255 255 / 0.06),
			0 18px 30px -18px rgb(0 0 0 / 0.55);
	}
	:global(:root[data-modus='dunkel']) .tuer {
		--holz: #4f331d;
		filter: brightness(0.92);
	}
	/* Messingschild: gebürstet, gravierte Schrift. */
	.messing {
		position: relative;
		width: min(100%, 20rem);
		padding: 16px 34px;
		border-radius: 6px;
		background:
			repeating-linear-gradient(90deg, rgb(255 255 255 / 0.08) 0 1px, transparent 1px 3px),
			linear-gradient(180deg, #f2d98f, #c9a14d 45%, #e7c878 70%, #b48a3a);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.6),
			inset 0 -2px 0 rgb(90 60 10 / 0.35),
			0 3px 6px rgb(0 0 0 / 0.35);
		text-align: center;
	}
	.messing h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.6rem;
		line-height: 1.2;
		color: #4a3410;
		text-shadow:
			0 1px 0 rgb(255 240 200 / 0.75),
			0 -1px 0 rgb(60 40 5 / 0.35);
		overflow-wrap: anywhere;
	}
	.schraube {
		position: absolute;
		top: 50%;
		width: 10px;
		height: 10px;
		margin-top: -5px;
		border-radius: 50%;
		background:
			linear-gradient(45deg, transparent 45%, rgb(60 40 5 / 0.6) 45% 55%, transparent 55%),
			radial-gradient(circle, #e8cf8a, #a37b30);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.4);
	}
	.schraube.l {
		left: 12px;
	}
	.schraube.r {
		right: 12px;
	}
	/* Emailschild: cremeweiß mit dunklem Rand, Angaben darauf. */
	.email-schild {
		width: min(100%, 20rem);
		padding: 14px 18px;
		border-radius: 10px;
		background: #f7f3e7;
		color: #1d2b2c;
		box-shadow:
			inset 0 0 0 3px #f7f3e7,
			inset 0 0 0 5px #0d4a50,
			0 3px 8px rgb(0 0 0 / 0.35);
	}
	dl {
		margin: 0;
		display: grid;
		gap: 8px;
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: #4c6366;
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.klinke {
		position: absolute;
		right: 22px;
		bottom: 30px;
		width: 46px;
		height: 12px;
		border-radius: 6px;
		background: linear-gradient(180deg, #f2d98f, #a37b30);
		box-shadow: 0 3px 4px rgb(0 0 0 / 0.4);
	}
	.klinke::before {
		content: '';
		position: absolute;
		right: -6px;
		top: -10px;
		width: 18px;
		height: 32px;
		border-radius: 9px;
		background: linear-gradient(90deg, #c9a14d, #8a6420);
		z-index: -1;
	}

	/* Schlüsselbrett: Eichenbrett mit Messinghaken, Anhänger hängen daran. */
	.brett {
		display: grid;
		gap: var(--abstand-4);
		padding: 20px 20px 26px;
		border-radius: 10px;
		background:
			repeating-linear-gradient(
				178deg,
				rgb(70 40 10 / 0.06) 0 2px,
				transparent 2px 10px,
				rgb(255 230 190 / 0.06) 10px 12px,
				transparent 12px 26px
			),
			linear-gradient(#c79a63, #a97a46);
		color: #2c1a08;
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.25),
			inset 0 -3px 0 rgb(0 0 0 / 0.15),
			0 16px 26px -18px rgb(0 0 0 / 0.55);
	}
	:global(:root[data-modus='dunkel']) .brett {
		background:
			repeating-linear-gradient(178deg, rgb(0 0 0 / 0.1) 0 2px, transparent 2px 12px),
			linear-gradient(#6a4a2a, #4f3519);
		color: #f4e6cf;
	}
	.brett-kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.5rem;
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.25);
	}
	.brett-kopf p {
		margin: 0;
	}
	.brett :global(.haken) {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 12.5rem), 1fr));
		gap: 22px 18px;
		padding-top: 14px;
	}
	.brett :global(.haken > li) {
		position: relative;
	}
	/* Der Haken über jedem Anhänger. */
	.brett :global(.haken > li)::before {
		content: '';
		position: absolute;
		left: 50%;
		top: -16px;
		width: 14px;
		height: 14px;
		margin-left: -7px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #f2d98f, #8a6420);
		box-shadow: 0 2px 2px rgb(0 0 0 / 0.4);
	}
	.brett :global(.haken a) {
		display: grid;
		justify-items: center;
		color: #1d2b2c;
		text-decoration: none;
	}
	.ring {
		width: 22px;
		height: 22px;
		margin-top: -12px;
		margin-bottom: -6px;
		border-radius: 50%;
		border: 3px solid #b8bec2;
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.3);
		position: relative;
		z-index: 1;
	}
	.anhaenger {
		width: 100%;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 10px;
		min-height: 56px;
		padding: 10px 12px;
		border-radius: 10px 10px 18px 18px;
		background:
			linear-gradient(var(--kind), var(--kind)) top / 100% 6px no-repeat,
			#fbf7ec;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.2),
			0 8px 12px -8px rgb(0 0 0 / 0.5);
	}
	.brett a:hover .anhaenger {
		box-shadow:
			0 0 0 3px var(--kind),
			0 8px 12px -8px rgb(0 0 0 / 0.5);
	}
	.brett :global(.haken a:focus-visible) {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 4px;
		border-radius: 12px;
	}
	.kind-text {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.brett :global(.mehr) {
		color: var(--text);
	}
	@media (max-width: 559px) {
		.tuer {
			padding: 28px 16px 38px;
		}
		.klinke {
			display: none;
		}
	}
</style>
