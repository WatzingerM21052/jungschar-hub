<script lang="ts">
	import { resolve } from '$app/paths';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { festeZeit, festeZeitSetzen } from '#lib/darstellung/uhr.svelte.ts';
	import {
		MODI,
		MODUS_NAME,
		modus,
		modusSetzen,
		type Modus
	} from '#lib/darstellung/modus.svelte.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { TAGESZEITEN, type Tageszeit } from '#lib/tageszeit.ts';

	/*
	 * Tageszeit überall (12.12.): Himmel, Kulissen und Darstellung zu jeder
	 * Tageszeit auf den echten Seiten prüfen. Die Wahl gilt für die ganze App
	 * nur in diesem Tab, bis er geschlossen oder hier zurückgestellt wird. Nur im Testbetrieb.
	 */
	const ZEIT_NAME: Record<Tageszeit, string> = {
		morgen: 'Morgen (5–9 Uhr)',
		vormittag: 'Vormittag (9–12 Uhr)',
		nachmittag: 'Nachmittag (12–17 Uhr)',
		abend: 'Abend (17–21 Uhr)',
		nacht: 'Nacht (21–5 Uhr)'
	};
	// Feste Zeit und Modus wirken schon vor dem ersten Bild (theme-start.js): neu laden.
	const neuLaden = () => location.reload();

	const SEITEN = [
		{ pfad: '/', text: 'Startseite' },
		{ pfad: '/leitung', text: 'Leitungsraum' },
		{ pfad: '/kalender', text: 'Kalender' },
		{ pfad: '/spiele', text: 'Spielesammlung' },
		{ pfad: '/galerie', text: 'Galerie' },
		{ pfad: '/aktionen', text: 'Aktionen' },
		{ pfad: '/einstellungen', text: 'Einstellungen' }
	] as const;
</script>

<SeitenKopf
	titel="Tageszeit durchschauen"
	ueber="Vergleich"
	untertitel="Tageszeit und Darstellung festhalten, dann durch die Seiten klicken. Gilt nur in diesem Tab, bis er geschlossen wird oder hier wieder „Echte Uhr“ steht."
/>

<section class="karte">
	<div class="zeile">
		<span aria-hidden="true">Tageszeit</span>
		<Klappwahl
			art="feld"
			aria-label="Tageszeit"
			wert={festeZeit() ?? ''}
			optionen={[
				{ wert: '', text: 'Echte Uhr' },
				...TAGESZEITEN.map((z) => ({ wert: z, text: ZEIT_NAME[z] }))
			]}
			onwahl={(w) => {
				festeZeitSetzen((w || null) as Tageszeit | null);
				neuLaden();
			}}
		/>
	</div>
	<div class="zeile">
		<span aria-hidden="true">Darstellung</span>
		<Klappwahl
			art="feld"
			aria-label="Darstellung"
			wert={modus()}
			optionen={MODI.map((m) => ({ wert: m, text: MODUS_NAME[m] }))}
			onwahl={(w) => {
				modusSetzen(w as Modus);
				neuLaden();
			}}
		/>
	</div>
	<div class="zeile">
		<span>Ansehen als</span>
		<div class="knoepfe">
			<button type="button" class:an={demo.rolle !== 'leitung'} onclick={() => anmelden('eltern')}
				>Familie</button
			>
			<button type="button" class:an={demo.rolle === 'leitung'} onclick={() => anmelden('leitung')}
				>Leitung</button
			>
		</div>
	</div>
</section>

<nav class="karte" aria-label="Seiten zum Durchschauen">
	<ul>
		{#each SEITEN as s (s.pfad)}
			<li><a href={resolve(s.pfad)}>{s.text}</a></li>
		{/each}
	</ul>
</nav>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 640px;
		margin-bottom: var(--abstand-5);
		padding: var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: var(--karte-schatten);
	}
	.zeile {
		display: grid;
		grid-template-columns: 9rem 1fr;
		align-items: center;
		gap: var(--abstand-3);
		font-weight: 700;
	}
	.knoepfe {
		display: flex;
		gap: var(--abstand-2);
	}
	.knoepfe button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 0;
		border-radius: var(--radius-pille);
		box-shadow: inset 0 0 0 1.5px var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.knoepfe button.an {
		background: var(--akzent);
		box-shadow: none;
		color: var(--akzent-text);
	}
	ul {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
	@media (max-width: 560px) {
		.zeile {
			grid-template-columns: 1fr;
		}
	}
</style>
