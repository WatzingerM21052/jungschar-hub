<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

	/*
	 * Eigene Fehlerseite (User 28.11.: „höchst professionell“). Statt des
	 * nackten „404 Not Found“ steht der Wegweiser da, ein Vogel landet darauf
	 * (LeerSzene), und ein Weg führt zurück. Unbekannte Adressen landen über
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
	<Leer
		bild="wegweiser"
		titel={nichtDa ? 'Diese Seite gibt es nicht.' : 'Die Seite konnte nicht geladen werden.'}
		text={nichtDa
			? 'Vielleicht ist der Link veraltet oder hat einen Tippfehler.'
			: 'Bitte versuch es gleich noch einmal.'}
	>
		{#snippet aktion()}
			<a class="weg" href={resolve('/')}>Zur Startseite</a>
		{/snippet}
	</Leer>
</div>

<style>
	.fehler {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 640px;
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
