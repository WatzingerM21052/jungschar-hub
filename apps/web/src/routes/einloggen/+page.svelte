<script lang="ts">
	import { onMount } from 'svelte';
	import { offeneAlbenHolen } from '#lib/testraum/alben.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Fusszeile from '#lib/components/Fusszeile.svelte';
	import KontoRollen from '#lib/components/konto/KontoRollen.svelte';
	import LoginFormular from '#lib/components/LoginFormular.svelte';
	import { eingeloggt, server } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoMerken } from '#lib/testraum/konto.ts';
	import { hatServer } from '#lib/testraum/verbindung.ts';
	import Landschaft from '#lib/components/Landschaft.svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { konten, type Ansicht } from '#lib/demo/konten.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Login-Seite der Testversion (Paket 1b, seit B2 unter /einloggen). Im
	 * Echtbetrieb loggt man sich mit E-Mail und Passwort oder Passkey ein
	 * (Entscheidung 0004); hier wählt man, als wer man die App ausprobiert.
	 *
	 * Durchsicht 15.11.: Der erste Eindruck war eine dunkle Fläche. Jetzt steht
	 * die Karte vor derselben Landschaft wie die Startseite (`Landschaft.svelte`),
	 * unten bleibt der Lagerplatz frei, die Fußzeile ist die helle mit Hügelkante.
	 */
	const abgelaufen = $derived(!!server.konto && server.status === 'abgelaufen');
	const familien: Ansicht[] = ['eltern', 'grossfamilie', 'jugend', 'mitglied'];
	const leitung: Ansicht[] = [
		'leitung',
		'leitungWichtel',
		'verantwortlich',
		'verantwortlich2',
		'admin'
	];

	/** Der Link steht nur da, wenn es öffentlich etwas zu sehen gibt. */
	let fotosOffen = $state(false);
	onMount(async () => {
		if (hatServer) fotosOffen = !!(await offeneAlbenHolen())?.alben.length;
	});

	function los(ansicht: Ansicht) {
		if (abgelaufen) {
			// Bewusst ohne Konto weiter: Die abgelaufene Sitzung wird vergessen.
			kontoMerken(null);
			anmelden(ansicht);
			location.assign(resolve(konten[ansicht].start));
			return;
		}
		anmelden(ansicht);
		goto(resolve(konten[ansicht].start));
	}
</script>

{#snippet wahl(ansicht: Ansicht)}
	{@const konto = konten[ansicht]}
	<button type="button" class="wahl" onclick={() => los(ansicht)}>
		<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true">
			{konto.initialen}
		</span>
		<span class="text">
			<strong>Als {konto.titel} einloggen</strong>
			<span>{konto.name}{konto.zusatz ? ` · ${konto.zusatz}` : ''}</span>
		</span>
	</button>
{/snippet}

<svelte:head><title>{wortschatz.einloggen.name} · Jungschar-Hub</title></svelte:head>

<div class="rahmen">
	<div class="buehne">
		<Landschaft rand />
		<main class="seite" id="inhalt">
			<div class="karte">
				<header>
					<img src={zeichen} alt="" width="56" height="56" />
					<p class="marke">Jungschar-Hub <span>Hofkirchen a. d. Trattnach</span></p>
					<h1>{wortschatz.einloggen.name}</h1>
					<p>
						{#if abgelaufen}
							Deine Sitzung ist abgelaufen. Logg dich neu ein, dann sind deine Daten wieder da.
						{:else if server.konto}
							Eingeloggt als {server.konto}. Wähle, als wer du die App ansehen willst.
						{:else}
							Testversion mit erfundenen Daten. Mit dem Testkonto bleiben deine Änderungen
							gespeichert.
						{/if}
					</p>
				</header>

				{#if server.konto && !abgelaufen}
					<section aria-labelledby="dein-konto">
						<h2 id="dein-konto">Dein Konto</h2>
						<KontoRollen />
					</section>
					<p class="ohne">Oder die Testversion ansehen:</p>
				{/if}
				{#if hatServer && (!server.konto || abgelaufen)}
					<section aria-labelledby="konto-titel">
						<h2 id="konto-titel">Mit Konto</h2>
						<LoginFormular
							mitAnbieter
							onfertig={async (email) => {
								if ((await eingeloggt(email)) === 'speicher')
									return 'Dein Browser erlaubt hier kein Speichern.';
								if (geraet.echt) location.assign(resolve('/'));
							}}
						/>
					</section>
					{#if !geraet.echt}<p class="ohne">Oder ohne Konto ausprobieren:</p>{/if}
				{/if}

				{#if !geraet.echt}
					<section aria-labelledby="familien-titel">
						<h2 id="familien-titel">Familien</h2>
						{#each familien as ansicht (ansicht)}
							{@render wahl(ansicht)}
						{/each}
					</section>

					<section aria-labelledby="leitung-titel">
						<h2 id="leitung-titel">Leitung</h2>
						{#each leitung as ansicht (ansicht)}
							{@render wahl(ansicht)}
						{/each}
					</section>
				{/if}

				{#if fotosOffen}
					<a class="hilfe" href={resolve('/alben')}>Fotos ansehen, ohne Einloggen</a>
				{/if}
				<a class="hilfe" href={resolve('/hilfe')}>{wortschatz.hilfe.name}, ohne Einloggen</a>
			</div>
		</main>
	</div>
	<!-- Derselbe Footer wie im Rahmen (Rework P4); die Hügelkante liegt über dem Boden der Landschaft. -->
	<Fusszeile />
</div>

<style>
	.rahmen {
		min-height: 100vh;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		background: var(--hintergrund);
	}
	/* Wie auf der Startseite: Die Hügelkante überdeckt den Boden der Landschaft. */
	.rahmen > :global(.fusszeile) {
		position: relative;
		z-index: 1;
		width: 100%;
		margin-top: -40px;
		--inhalt-breite: 1180px;
	}
	/*
	 * Bezugsrahmen und eigene Ebene für die Landschaft dahinter. Sie endet über
	 * der Fußzeile, damit der Lagerplatz auch am Handy über ihr steht.
	 */
	.buehne {
		position: relative;
		isolation: isolate;
		flex: 1 0 auto;
		display: flex;
		flex-direction: column;
	}
	/* Unten bleibt der Lagerplatz mit Zelt und Feuer frei. */
	.seite {
		position: relative;
		z-index: 1;
		flex: 1 0 auto;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding: var(--abstand-5) var(--abstand-4) 240px;
	}
	@media (min-width: 960px) {
		.seite {
			padding: 48px var(--abstand-4) 300px;
		}
	}
	.karte {
		width: 100%;
		max-width: 440px;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		padding: var(--abstand-6) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-schwebend);
	}
	.marke {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-size: 18px;
		color: var(--akzent-dunkel);
	}
	.marke span {
		font-family: var(--schrift-text);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-2);
		text-align: center;
	}
	header img {
		border-radius: var(--radius-mittel);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 28px;
	}
	header p:not(.marke) {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.ohne {
		margin: 0;
		padding-top: var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	h2 {
		margin: 0 0 2px;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		width: 100%;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		text-align: left;
		cursor: pointer;
		font: inherit;
	}
	.wahl:hover {
		background: var(--akzent-hell);
		border-color: var(--akzent-hell);
	}
	.kreis {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.text {
		display: flex;
		flex-direction: column;
		line-height: 1.3;
		min-width: 0;
	}
	.text strong {
		font-size: 14px;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.hilfe {
		align-self: center;
		margin-top: var(--abstand-1);
		min-height: 44px;
		display: flex;
		align-items: center;
		font-size: var(--text-klein);
		color: var(--akzent);
		text-align: center;
	}
	/*
	 * Auftritt (User 28.11.): Die Karte steigt sanft vor der Landschaft auf,
	 * das Zeichen setzt sich, die Wahl-Knöpfe folgen kurz nacheinander.
	 * Knapp gehalten, weil man hier beim Ausprobieren oft vorbeikommt.
	 */
	.karte {
		animation: karte-auf 0.45s cubic-bezier(0.3, 0, 0.2, 1) both;
	}
	@keyframes karte-auf {
		from {
			opacity: 0;
			translate: 0 14px;
		}
	}
	header img {
		animation: zeichen-auf 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) 0.15s backwards;
	}
	@keyframes zeichen-auf {
		from {
			opacity: 0;
			scale: 0.6;
			rotate: -12deg;
		}
	}
	section :global(.wahl) {
		animation: wahl-auf 0.35s ease-out backwards;
		animation-delay: calc(0.2s + var(--n, 0) * 40ms);
	}
	section :global(.wahl:nth-of-type(2)) {
		--n: 1;
	}
	section :global(.wahl:nth-of-type(3)) {
		--n: 2;
	}
	section :global(.wahl:nth-of-type(4)) {
		--n: 3;
	}
	section :global(.wahl:nth-of-type(5)) {
		--n: 4;
	}
	section + section :global(.wahl) {
		animation-delay: calc(0.32s + var(--n, 0) * 40ms);
	}
	@keyframes wahl-auf {
		from {
			opacity: 0;
			translate: 0 6px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karte,
		header img,
		section :global(.wahl) {
			animation: none;
		}
	}
	/* Dunkel (Runde 7.12.): weiße Initiale auf tiefer Farbe (siehe MarkenKreis). */
	:global(:root[data-modus='dunkel']) .kreis {
		--akzent: var(--akzent-tief);
		--erfolg: #2e6b32;
		--farbe-ocker-dunkel: #6e5226;
	}
</style>
