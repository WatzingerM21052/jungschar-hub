<script lang="ts">
	import InfoArchiv from '#lib/components/archiv/InfoArchiv.svelte';
	import { infoImArchiv } from '#lib/demo/archiv.svelte.ts';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { familie } from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { demo, infoGelesen, infoIstGelesen } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Alle Infos der Leitung an die Gruppen der eigenen Kinder (Spez. §3.5).
	 * Eine Info gilt als gelesen, sobald sie geöffnet wird. Ein Link mit
	 * „#<id>“ (aus „Bitte erledigen“) öffnet sie direkt.
	 */
	const gruppen = $derived(familie.kinder.flatMap((k) => k.gruppen));
	const infos = $derived(
		demo.rolle === 'eltern'
			? demo.infos
					// Archiv (28.11.): Ältere Infos stehen unten im Archiv.
					.filter((i) => gruppen.includes(i.gruppe) && !infoImArchiv(i.zeit))
					.sort((a, b) => b.zeit.localeCompare(a.zeit))
			: []
	);
	const zeit = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});

	let offen = $state<string | null>(null);
	$effect(() => {
		const id = decodeURIComponent(location.hash.slice(1));
		if (id && infos.some((i) => i.id === id)) {
			offen = id;
			infoGelesen(id);
			document.getElementById(id)?.scrollIntoView({ block: 'start' });
		}
	});

	function umschalten(id: string, auf: boolean) {
		if (auf) infoGelesen(id);
	}
</script>

<svelte:head><title>Infos · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Infos"
	untertitel="Nachrichten der Leitung an die Gruppen eurer Kinder."
	schmal
/>

{#if infos.length === 0}
	<Leer
		bild="lichtung"
		titel="Keine Infos"
		text="Sobald die Leitung etwas schickt, steht es hier."
	/>
{:else}
	<ul class="infos">
		{#each infos as info (info.id)}
			<li>
				<details
					id={info.id}
					open={offen === info.id}
					ontoggle={(e) => umschalten(info.id, (e.currentTarget as HTMLDetailsElement).open)}
				>
					<summary>
						<span class="meta">
							{gruppenMarke(info.gruppe)} · {zeit.format(new Date(info.zeit))} · von {info.von}
							{#if !infoIstGelesen(info.id)}<span class="neu">Neu</span>{/if}
						</span>
						<span class="betreff">{info.betreff}</span>
					</summary>
					<p>{info.text}</p>
				</details>
			</li>
		{/each}
	</ul>
{/if}

{#if demo.rolle === 'eltern'}<InfoArchiv />{/if}

<style>
	.infos {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
	}
	details {
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		scroll-margin-top: 80px;
	}
	summary {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-height: 64px;
		padding: var(--abstand-3) var(--abstand-4);
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.meta {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.neu {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--farbe-tinte);
	}
	.betreff {
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	p {
		margin: 0;
		padding: 0 var(--abstand-4) var(--abstand-4);
		line-height: 1.55;
	}
</style>
