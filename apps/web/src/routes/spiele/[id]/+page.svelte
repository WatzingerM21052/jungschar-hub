<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielMenue from '#lib/components/spiele/SpielMenue.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import SchrittAnsicht from '#lib/components/spiele/SchrittAnsicht.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import SpielEckdaten from '#lib/components/spiele/SpielEckdaten.svelte';
	import { schritte } from '#lib/demo/spiele.ts';
	import { klassikerOrte, klassikerText } from '#lib/demo/orte.ts';
	import { formatTag } from '#lib/format.ts';
	import type { PageProps } from './$types';

	/*
	 * Spiel-Detailseite (Paket 4, Designplan 29.11.): fester Aufbau, damit man
	 * in der Gruppenstunde schnell findet, was man braucht: Worum geht’s,
	 * Material zum Abhaken, Ablauf in Schritten, Regeln. Das Abhaken gilt nur
	 * für diesen Besuch (nichts wird gespeichert).
	 */
	let { data }: PageProps = $props();
	const spiel = $derived(demo.spiele.find((s) => s.id === data.id));
	const ablauf = $derived(spiel ? schritte(spiel) : []);
	/* Klassiker je Ort (12.12.), eigener Ort zuerst; Herkunft (wer, wann) unten beim Ablauf. */
	const klassikerListe = $derived(
		spiel
			? klassikerOrte(spiel.klassiker).map((o) => ({
					...o,
					...(Array.isArray(spiel.klassiker) ? spiel.klassiker : []).find((k) => k.ort === o.ort)
				}))
			: []
	);
	const herkunft = $derived(
		klassikerListe
			.filter((k) => k.von)
			.map(
				(k) =>
					`${klassikerText(k)}: gekennzeichnet von ${demo.personen.find((p) => p.id === k.von)?.name ?? 'der Leitung'}${k.am ? ` am ${formatTag(k.am)}` : ''}`
			)
	);
	let abgehakt = $state<string[]>([]);
	const alles = $derived(
		!!spiel && spiel.material.length > 0 && spiel.material.every((m) => abgehakt.includes(m))
	);
	let schrittweise = $state(false);
</script>

<svelte:head><title>{spiel?.titel ?? 'Spiel'} · Spielesammlung · Jungschar-Hub</title></svelte:head>

{#if !spiel}
	<RueckLink
		href={resolve('/spiele')}
		text="Spielesammlung"
		bezeichnung="Zurück zur Spielesammlung"
	/>
	<SeitenKopf titel="Spiel" />
	<Leer
		titel="Dieses Spiel gibt es nicht (mehr)"
		text="Vielleicht wurde es gelöscht. In der Sammlung findest du alle anderen."
	/>
{:else}
	<!--
	Immersiver Kopf (User 30.11.): Das Stimmungsbild reicht randlos über die ganze
	Breite, Titel und Eckdaten steigen auf einer Glasfläche von unten ins Bild,
	die Inhaltskarten überlappen den unteren Bildrand.
-->
	<header class="held randlos-oben">
		<div class="held-bild"><SpielBild {spiel} breit /></div>
		<div class="held-leiste">
			<span class="glas-pille">
				<RueckLink
					href={resolve('/spiele')}
					text="Spielesammlung"
					bezeichnung="Zurück zur Spielesammlung"
				/>
			</span>
			<span class="leiste-rechts">
				{#if demo.rolle === 'leitung'}
					<span class="glas-pille menue">
						<SpielMenue {spiel} ongeloescht={() => goto(resolve('/spiele'))} />
					</span>
				{/if}
				<MerkKnopf id={spiel.id} titel={spiel.titel} />
			</span>
		</div>
		<div class="held-innen">
			<div class="held-glas">
				{#if klassikerListe.length}
					<ul class="klassiker-liste" aria-label="Klassiker">
						{#each klassikerListe as k (k.ort)}
							<li class="klassiker"><Icon name="star" groesse={13} />{klassikerText(k)}</li>
						{/each}
					</ul>
				{/if}
				<h1>{spiel.titel}</h1>
				<p class="kurz">{spiel.kurz}</p>
				<SpielEckdaten {spiel} />
			</div>
		</div>
	</header>

	<!-- Kompakt nebeneinander (User 30.11.): links Material und Regeln, rechts der Ablauf. -->
	<div class="teile">
		<section class="teil material-teil" aria-labelledby="material">
			<h2 id="material">Material</h2>
			{#if spiel.material.length === 0}<p class="ohne">Kein Material nötig.</p>{/if}
			<ul class="material">
				{#each spiel.material as m (m)}
					<li>
						<label>
							<input type="checkbox" bind:group={abgehakt} value={m} />
							<span>{m}</span>
						</label>
					</li>
				{/each}
			</ul>
			{#if alles}<p class="bereit" role="status">
					<Icon name="check" groesse={16} /> Alles da.
				</p>{/if}
		</section>

		<section class="teil ablauf-teil" aria-labelledby="ablauf">
			<h2 id="ablauf">So geht’s</h2>
			<ol class="schritte">
				{#each ablauf as schritt, i (i)}
					<li style:--i={i}>{schritt}</li>
				{/each}
			</ol>
			{#if ablauf.length > 1}
				<button type="button" class="schrittweise" onclick={() => (schrittweise = true)}>
					<Icon name="footprints" groesse={18} /> Schritt für Schritt
				</button>
			{/if}
		</section>

		{#if spiel.regeln?.length}
			<section class="teil regeln-teil" aria-labelledby="regeln">
				<h2 id="regeln">Regeln</h2>
				<dl class="regeln">
					{#each spiel.regeln as r (r.titel)}
						<dt>{r.titel}</dt>
						<dd>{r.text}</dd>
					{/each}
				</dl>
			</section>
		{/if}
		{#if spiel.varianten?.length}
			<section class="teil varianten-teil" aria-labelledby="varianten">
				<h2 id="varianten">Varianten</h2>
				<ul class="varianten">
					{#each spiel.varianten as v (v)}
						<li>{v}</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if spiel.quelle}<p class="quelle">Idee aus: {spiel.quelle.replace(/^Idee: /, '')}</p>{/if}
		{#each herkunft as h (h)}<p class="quelle">{h}</p>{/each}
	</div>

	<SchrittAnsicht {spiel} schritte={ablauf} bind:offen={schrittweise} />
{/if}

<style>
	/* Herkunft der Idee (User 30.11.): klein und ruhig unter den Karten. */
	.quelle {
		grid-column: 1 / -1;
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.ohne {
		margin: 0;
		color: var(--text-leise);
	}
	.leiste-rechts {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.held {
		position: relative;
		margin: 0 calc(-1 * var(--inhalt-rand, 16px));
		min-height: clamp(340px, 42vw, 560px);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		overflow: hidden;
	}
	.held-bild {
		position: absolute;
		inset: 0;
	}
	/* Unten weich in den Seitengrund, damit die Karten darunter „aus dem Bild“ kommen. */
	.held-bild::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to bottom, transparent 55%, var(--hintergrund));
	}
	.held-leiste {
		position: relative;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--inhalt-rand, 16px) 0;
		max-width: 1440px;
		width: 100%;
		margin: 0 auto;
		box-sizing: border-box;
	}
	.glas-pille {
		display: inline-flex;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 82%, transparent);
		backdrop-filter: blur(10px);
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.12);
	}
	.glas-pille :global(.zurueck) {
		margin: 0;
	}
	/* Die Glastafel steht links in der Inhaltsspalte; rechts bleibt die Szene frei. */
	.held-innen {
		position: relative;
		width: min(100% - 2 * var(--inhalt-rand, 16px), 1360px);
		margin: 0 auto 72px;
	}
	.held-glas {
		max-width: 720px;
		box-sizing: border-box;
		display: grid;
		gap: var(--abstand-2);
		justify-items: start;
		padding: var(--abstand-4) var(--abstand-5) var(--abstand-5);
		border-radius: var(--radius-gross);
		border: 1px solid color-mix(in srgb, var(--flaeche) 55%, transparent);
		background: color-mix(in srgb, var(--flaeche) 74%, transparent);
		backdrop-filter: blur(16px) saturate(1.3);
		box-shadow: 0 12px 32px rgb(11 74 80 / 0.16);
	}
	.held-glas h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(2rem, 4.4vw, 3.4rem);
		line-height: 1.05;
		text-wrap: balance;
	}
	.held-glas .kurz {
		margin: 0;
		font-size: 1.1rem;
		color: var(--text-leise);
	}
	.held-glas :global(.eckdaten) {
		color: var(--text);
		font-size: 15px;
		margin-top: var(--abstand-1);
	}
	.klassiker-liste {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.klassiker {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 3px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	@media (max-width: 559px) {
		.held {
			min-height: 320px;
		}
		.held-glas {
			padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		}
		.held-innen {
			margin-bottom: 48px;
		}
	}
	/* Auftritt: Bild zieht sich leicht zurück, die Glasfläche steigt auf. */
	@media (prefers-reduced-motion: no-preference) {
		.held-bild {
			animation: held-bild 1.2s cubic-bezier(0.2, 0.7, 0.2, 1) both;
		}
		.held-glas {
			animation: held-glas 0.7s 0.15s cubic-bezier(0.2, 0.7, 0.2, 1) both;
		}
	}
	@keyframes held-bild {
		from {
			scale: 1.08;
		}
	}
	@keyframes held-glas {
		from {
			opacity: 0;
			translate: 0 24px;
		}
	}
	.schrittweise {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-top: var(--abstand-4);
		padding: 0 var(--abstand-4);
		border: 0;
		border-radius: var(--radius-pille);
		background: var(--navigation);
		color: #fff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.schrittweise:hover {
		background: var(--akzent);
	}
	.schrittweise:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	@media (min-width: 900px) {
		.teile {
			grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
			align-items: start;
		}
		.material-teil {
			grid-column: 1;
			grid-row: 1;
		}
		.ablauf-teil {
			grid-column: 2;
			grid-row: 1 / span 2;
			display: flex;
			flex-direction: column;
		}
		.regeln-teil {
			grid-column: 1;
			grid-row: 2;
		}
	}
	/* Die Karten ragen ins Bild hinein. */
	.teile {
		position: relative;
		display: grid;
		gap: var(--abstand-4);
		max-width: 1360px;
		margin: -40px auto 0;
	}
	.teil {
		box-shadow: 0 6px 20px rgb(11 74 80 / 0.08);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2 {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.material {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--abstand-1);
	}
	.material label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		cursor: pointer;
	}
	.material input {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.material input:checked + span {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.bereit {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: var(--abstand-2) 0 0;
		color: var(--akzent);
		font-weight: 700;
	}
	/* Schritte mit großer Nummer: auch vom Handy aus der Hand gut zu lesen. */
	.schritte {
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: schritt;
		display: grid;
		gap: var(--abstand-3);
	}
	.schritte li {
		counter-increment: schritt;
		display: grid;
		grid-template-columns: 2.25rem minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
		line-height: 1.5;
	}
	.schritte li::before {
		content: counter(schritt);
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-family: var(--schrift-anzeige);
		font-size: 1.15rem;
	}
	@media (prefers-reduced-motion: no-preference) {
		.schritte li {
			animation: schritt-rein 0.3s ease-out both;
			animation-delay: calc(var(--i, 0) * 60ms);
		}
	}
	@keyframes schritt-rein {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	.regeln {
		margin: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.regeln dt {
		font-weight: 700;
	}
	.regeln dd {
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
	}
	.varianten {
		margin: 0;
		padding-left: 1.2em;
		display: grid;
		gap: var(--abstand-2);
	}
	.varianten li::marker {
		color: var(--akzent);
	}
</style>
