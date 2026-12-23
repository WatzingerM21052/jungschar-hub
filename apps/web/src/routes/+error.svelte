<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

	/*
	 * Eigene Fehlerseite (User 28.11.: „höchst professionell“). Statt des
	 * nackten „404 Not Found“ steht man an einer Weggabelung (23.12.), und ein
	 * Knopf führt zurück. Unbekannte Adressen landen über
	 * den `fallback: '404.html'` auch auf GitHub Pages hier.
	 */
	const nichtDa = $derived(page.status === 404);
</script>

<svelte:head
	><title>{nichtDa ? 'Seite nicht gefunden' : 'Etwas ist schiefgelaufen'} · Jungschar-Hub</title
	></svelte:head
>

<div class="fehler">
	<SeitenKopf titel={nichtDa ? 'Hier geht’s nicht weiter' : 'Da ist etwas schiefgelaufen'} />
	<img
		class="bild"
		src={asset(dunkel() ? 'bilder/szenen/weggabelung-nacht.svg' : 'bilder/szenen/weggabelung.svg')}
		alt=""
		width="1200"
		height="520"
	/>
	<section class="tafel">
		<h2>
			{nichtDa ? 'Diese Seite gibt es nicht.' : 'Die Seite konnte nicht geladen werden.'}
		</h2>
		<p>
			{nichtDa
				? 'Vielleicht ist der Link veraltet oder hat einen Tippfehler.'
				: 'Bitte versuch es gleich noch einmal.'}
		</p>
		<a class="weg" href={resolve('/')}>Zur Startseite</a>
	</section>
</div>

<style>
	.fehler {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 860px;
	}
	.bild {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--radius-gross);
	}
	.tafel {
		display: grid;
		justify-items: start;
		gap: var(--abstand-2);
		padding: var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.tafel h2,
	.tafel p {
		margin: 0;
	}
	.tafel .weg {
		margin-top: var(--abstand-2);
	}
	.weg {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-5);
		border-radius: var(--radius-pille);
		background: var(--navigation);
		color: var(--auf-navigation);
		font-weight: 700;
		text-decoration: none;
	}
	.weg:hover {
		background: color-mix(in srgb, var(--navigation) 88%, white);
	}
	.weg:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
