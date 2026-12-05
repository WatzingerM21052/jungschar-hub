<script lang="ts">
	import Landschaft from '#lib/components/Landschaft.svelte';
	import LandschaftSzene from '#lib/components/LandschaftSzene.svelte';
	import LandschaftVeredelt from '#lib/components/LandschaftVeredelt.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';

	/*
	 * Vergleich der Startseiten-Landschaften (User 6.12.: „1 aber dann auch 3
	 * probieren auf einer neuen Testseite als Vergleich“). Nicht verlinkt, nur
	 * im Testbetrieb. Die Fläche ist so hoch wie die Startseite einer Familie,
	 * mit Platzhalter-Karten an den Stellen der echten Inhalte.
	 */
	type Variante = 'eins' | 'drei' | 'szene';
	let variante = $state<Variante>('eins');
	let zeit = $state('vormittag');
	const STUNDE: Record<string, number> = {
		morgen: 7,
		vormittag: 10,
		nachmittag: 15,
		abend: 19,
		nacht: 23
	};
	const jetzt = $derived(new Date(2026, 11, 6, STUNDE[zeit], 0));
</script>

<svelte:head>
	<title>Landschaften im Vergleich · Jungschar-Hub</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="leiste">
	<h1>Landschaften im Vergleich</h1>
	<Umschalter
		bezeichnung="Variante"
		optionen={[
			{ id: 'eins', label: '1 · Gezeichnet + Tageszeit' },
			{ id: 'drei', label: '3 · Neue Szene veredelt' },
			{ id: 'szene', label: 'Stand 5.12.' }
		]}
		bind:wert={variante}
	/>
	<Umschalter
		bezeichnung="Tageszeit"
		optionen={[
			{ id: 'morgen', label: 'Morgen' },
			{ id: 'vormittag', label: 'Vormittag' },
			{ id: 'nachmittag', label: 'Nachmittag' },
			{ id: 'abend', label: 'Abend' },
			{ id: 'nacht', label: 'Nacht' }
		]}
		bind:wert={zeit}
	/>
</div>

<div class="welt" data-tageszeit={zeit}>
	{#key variante + zeit}
		{#if variante === 'eins'}<Landschaft {jetzt} />
		{:else if variante === 'drei'}<LandschaftVeredelt {jetzt} />
		{:else}<LandschaftSzene {jetzt} />{/if}
	{/key}
	<div class="inhalt">
		<p class="gruss">Hallo, Familie Muster</p>
		<div class="raster">
			<div class="platz gross">Als Nächstes</div>
			<div class="platz">Dienstwoche</div>
		</div>
		<div class="platz breit">Neuigkeiten</div>
		<div class="karten">
			<div class="platz">Aktivitäten</div>
			<div class="platz">Galerie</div>
			<div class="platz">Abenteuer-Pass</div>
			<div class="platz">Spielesammlung</div>
		</div>
	</div>
</div>

<style>
	.leiste {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.welt {
		position: relative;
		isolation: isolate;
		min-height: 1500px;
	}
	.inhalt {
		position: relative;
		z-index: 1;
		max-width: 1110px;
		margin: 0 auto;
		padding: var(--abstand-4) var(--abstand-4) 320px;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.gruss {
		margin: 0 0 150px;
		font-family: var(--schrift-anzeige);
		font-size: 2.4rem;
	}
	.welt[data-tageszeit='abend'] .gruss,
	.welt[data-tageszeit='nacht'] .gruss {
		color: #fbf8f1;
	}
	.raster {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	.karten {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: var(--abstand-3);
		margin-top: var(--abstand-5);
	}
	.platz {
		min-height: 90px;
		padding: var(--abstand-3);
		border-radius: var(--radius-gross);
		background: rgb(255 255 255 / 0.92);
		color: var(--text-leise);
		font-weight: 700;
	}
	.gross {
		min-height: 240px;
	}
	.breit {
		min-height: 200px;
	}
</style>
