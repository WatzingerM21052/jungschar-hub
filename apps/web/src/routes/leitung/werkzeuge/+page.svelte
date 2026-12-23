<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Symbol from '#lib/components/leitung/raum/Symbol.svelte';
	import WerkzeugSuche from '#lib/components/leitung/raum/WerkzeugSuche.svelte';
	import { leitungsEinzelAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { zaehler } from '#lib/demo/leitungsraum.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { WERKZEUG_GRUPPEN, werkzeuge } from '#lib/demo/werkzeuge.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	/*
	 * Alle Werkzeuge der Leitung (H9), nach Themen geordnet, mit der Zahl
	 * offener Sachen. Oben dieselbe Suche wie im Leitungsraum.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const aufgaben = $derived(leitungsEinzelAufgaben(heute));
	/** Welche Aufgaben an welchem Werkzeug zu erledigen sind. */
	const ZAEHLT: Record<string, (a: { art: string; bereich: string }) => boolean> = {
		anwesenheit: (a) => a.art === 'anwesenheit',
		aufnehmen: (a) => a.art === 'anmeldungen' || a.art === 'wechsel',
		gruppenstunden: (a) => a.art === 'programm',
		dienstplan: (a) => a.bereich === 'minis',
		anfragen: (a) => a.art !== 'protokoll-archiv' && a.bereich === 'verwaltung'
	};
	const gruppen = $derived.by(() => {
		const alle = werkzeuge().filter((w) => !w.nurSuche);
		return WERKZEUG_GRUPPEN.map((g) => ({
			...g,
			werkzeuge: alle
				.filter((w) => w.gruppe === g.id)
				.map((w) => ({ ...w, offen: ZAEHLT[w.id] ? aufgaben.filter(ZAEHLT[w.id]).length : 0 }))
		})).filter((g) => g.werkzeuge.length > 0);
	});
</script>

<svelte:head><title>Alle Werkzeuge · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Alle Werkzeuge"
	untertitel="Such nach dem, was du tun möchtest, oder wähl unten aus."
/>

<div class="suche"><WerkzeugSuche /></div>

<div class="gruppen">
	{#each gruppen as g (g.id)}
		<section aria-labelledby="werkzeuge-{g.id}">
			<div class="kopf">
				<Symbol icon={g.icon} ton={g.ton} />
				<h2 id="werkzeuge-{g.id}">{g.titel}</h2>
			</div>
			<ul>
				{#each g.werkzeuge as w (w.id)}
					<li>
						<a href={resolve(w.pfad as '/')}>
							<Icon name={w.icon} groesse={20} />
							<span class="name">{w.titel}</span>
							{#if w.offen}<span class="offen">{zaehler(w.offen)} offen</span>{/if}
							<Icon name="chevron-right" groesse={16} />
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.suche {
		max-width: 560px;
		margin-bottom: var(--abstand-5);
	}
	.gruppen {
		columns: 320px;
		column-gap: var(--abstand-karten);
	}
	section {
		break-inside: avoid;
		margin-bottom: var(--abstand-5);
		padding: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-klein);
		color: var(--text);
		text-decoration: none;
	}
	a:hover {
		background: var(--akzent-hell);
	}
	a > :global(svg) {
		flex: none;
		color: var(--text-leise);
	}
	.name {
		flex: 1;
		min-width: 0;
		font-weight: 500;
	}
	.offen {
		flex: none;
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
</style>
