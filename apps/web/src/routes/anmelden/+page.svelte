<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { konten, type Ansicht } from '#lib/demo/konten.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';

	/*
	 * Anmeldeseite der Testversion (Paket 1b). Im Echtbetrieb meldet man sich
	 * mit Passkey an; hier wählt man, als wer man die App ausprobiert.
	 */
	const familien: Ansicht[] = ['eltern', 'jugend'];
	const leitung: Ansicht[] = ['leitung', 'leitungWichtel', 'verantwortlich', 'admin'];

	function los(ansicht: Ansicht) {
		anmelden(ansicht);
		goto(resolve(konten[ansicht].start));
	}
</script>

<svelte:head><title>Anmelden · Jungschar-Hub</title></svelte:head>

<main class="seite" id="inhalt">
	<div class="karte">
		<header>
			<img src={zeichen} alt="" width="56" height="56" />
			<h1>Anmelden</h1>
			<p>
				Testversion mit erfundenen Daten. Wähle, als wer du die App ausprobieren willst. Im
				Echtbetrieb meldest du dich mit deinem Passkey an.
			</p>
		</header>

		<section aria-labelledby="familien-titel">
			<h2 id="familien-titel">Familien</h2>
			{#each familien as ansicht (ansicht)}
				{@const konto = konten[ansicht]}
				<button type="button" class="wahl" onclick={() => los(ansicht)}>
					<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true">
						{konto.initialen}
					</span>
					<span class="text">
						<strong>Als {konto.titel} anmelden</strong>
						<span>{konto.name}{konto.zusatz ? ` · ${konto.zusatz}` : ''}</span>
					</span>
				</button>
			{/each}

			<button type="button" class="wahl" disabled>
				<span class="kreis leer" aria-hidden="true">18</span>
				<span class="text">
					<strong>Als Mitglied ab 18 anmelden</strong>
					<span>kommt mit Paket 4</span>
				</span>
			</button>
		</section>

		<section aria-labelledby="leitung-titel">
			<h2 id="leitung-titel">Leitung</h2>
			{#each leitung as ansicht (ansicht)}
				{@const konto = konten[ansicht]}
				<button type="button" class="wahl" onclick={() => los(ansicht)}>
					<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true">
						{konto.initialen}
					</span>
					<span class="text">
						<strong>Als {konto.titel} anmelden</strong>
						<span>{konto.name}{konto.zusatz ? ` · ${konto.zusatz}` : ''}</span>
					</span>
				</button>
			{/each}
		</section>

		<a class="hilfe" href={resolve('/hilfe')}>Hilfe & Kinderschutz, ohne Anmeldung</a>
	</div>
</main>

<style>
	.seite {
		min-height: 100vh;
		min-height: 100dvh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
		background: var(--navigation);
	}
	.karte {
		width: 100%;
		max-width: 440px;
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: 28px 22px;
		border-radius: var(--radius-karte);
		background: var(--flaeche);
		color: var(--text);
	}
	header {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		text-align: center;
	}
	header img {
		border-radius: 16px;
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
		gap: 8px;
	}
	h2 {
		margin: 0 0 2px;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		width: 100%;
		padding: 8px 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 16px;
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
	.wahl:disabled {
		cursor: not-allowed;
		opacity: 0.55;
	}
	.wahl:disabled:hover {
		background: var(--flaeche);
		border-color: var(--farbe-linie);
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
		font-size: 13px;
		font-weight: 700;
	}
	.kreis.leer {
		background: var(--farbe-linie);
		color: var(--text-leise);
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
		font-size: 13px;
		color: var(--text-leise);
	}
	.hilfe {
		align-self: center;
		margin-top: 4px;
		min-height: 44px;
		display: flex;
		align-items: center;
		font-size: 13px;
		color: var(--akzent);
		text-align: center;
	}
</style>
