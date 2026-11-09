<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Fusszeile from '#lib/components/Fusszeile.svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { konten, type Ansicht } from '#lib/demo/konten.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Login-Seite der Testversion (Paket 1b, seit B2 unter /einloggen). Im
	 * Echtbetrieb loggt man sich mit E-Mail und Passwort oder Passkey ein
	 * (Entscheidung 0004); hier wählt man, als wer man die App ausprobiert.
	 */
	const familien: Ansicht[] = ['eltern', 'jugend', 'mitglied'];
	const leitung: Ansicht[] = [
		'leitung',
		'leitungWichtel',
		'verantwortlich',
		'verantwortlich2',
		'admin'
	];

	function los(ansicht: Ansicht) {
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
	<main class="seite" id="inhalt">
		<div class="karte">
			<header>
				<img src={zeichen} alt="" width="56" height="56" />
				<h1>{wortschatz.einloggen.name}</h1>
				<p>
					Testversion mit erfundenen Daten. Wähle, als wer du die App ausprobieren willst. Im
					Echtbetrieb loggst du dich mit E-Mail und Passwort oder deinem Passkey <Erklaerung
						begriff="passkey"
					/> ein.
				</p>
			</header>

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

			<a class="hilfe" href={resolve('/hilfe')}>{wortschatz.hilfe.name}, ohne Einloggen</a>
		</div>
	</main>
	<!-- Derselbe Footer wie im Rahmen (Rework P4), hier auf dunklem Grund. -->
	<Fusszeile dunkel />
</div>

<style>
	.rahmen {
		min-height: 100vh;
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		background: var(--navigation);
	}
	.rahmen > :global(.fusszeile) {
		width: 100%;
		margin-left: auto;
		margin-right: auto;
		padding: 0 var(--abstand-4) var(--abstand-3);
	}
	.seite {
		flex: 1 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--abstand-4);
		background: var(--navigation);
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
		font-size: 28px;
	}
	header p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
		line-height: 1.5;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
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
</style>
