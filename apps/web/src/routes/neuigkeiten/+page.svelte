<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { navRolle } from '#lib/demo/bereich.svelte.ts';
	import { meineNeuigkeiten } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { relativeZeit } from '#lib/meldungen.ts';
	import { NEUIGKEIT_TAGE, neuigkeitArtText, neuigkeitIcon } from '#lib/neuigkeiten.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Alle Neuigkeiten (Rework P6, Spez. §3): dieselbe Liste wie auf der
	 * Startseite, vollständig und chronologisch. Erreichbar über „Alle
	 * Neuigkeiten“, kein eigener Navigationspunkt.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const jetzt = demoJetzt();
	const neuigkeiten = $derived(meineNeuigkeiten(heute));
	const leitung = $derived(navRolle() === 'leitung');
</script>

<svelte:head><title>Neuigkeiten · Jungschar-Hub</title></svelte:head>

{#if leitung}
	<RueckLink href={resolve('/leitung')} text="Leitungsraum" bezeichnung="Zurück zum Leitungsraum" />
{:else}
	<RueckLink href={resolve('/')} text={wortschatz.start.name} bezeichnung="Zurück zur Startseite" />
{/if}
<SeitenKopf
	schmal
	titel="Neuigkeiten"
	untertitel="Was in den letzten {NEUIGKEIT_TAGE} Tagen dazugekommen ist."
/>

{#if neuigkeiten.length === 0}
	<Leer
		titel="Gerade gibt es nichts Neues."
		text="Neue Infos, Aktionen und Alben stehen dann hier."
	/>
{:else}
	<ul class="liste">
		{#each neuigkeiten as n (n.id)}
			<li>
				<a class="eintrag" href={resolve(n.pfad as '/')}>
					<span class="art {n.art}" aria-hidden="true"
						><Icon name={neuigkeitIcon[n.art]} groesse={22} /></span
					>
					<span class="text">
						<strong>{n.titel}</strong>
						<span>{n.unter}</span>
						<span class="meta">{neuigkeitArtText[n.art]} · {relativeZeit(n.zeit, jetzt)}</span>
					</span>
					<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
				</a>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		max-width: 760px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		overflow: hidden;
	}
	.liste li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-3) var(--abstand-4);
		color: var(--text);
		text-decoration: none;
	}
	.eintrag:hover,
	.eintrag:focus-visible {
		background: var(--farbe-petrol-50);
	}
	.eintrag:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.art {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.art.aktion {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.art.album {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-wrap: anywhere;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--akzent);
	}
</style>
