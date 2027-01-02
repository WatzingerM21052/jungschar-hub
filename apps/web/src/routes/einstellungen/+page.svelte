<script lang="ts" module>
	export const BEREICHE = ['aussehen', 'listen', 'benachrichtigungen', 'geraet'] as const;
	export type Bereich = (typeof BEREICHE)[number];
</script>

<script lang="ts">
	import { tick, untrack } from 'svelte';
	import AppUndGeraet from '#lib/components/einstellungen/AppUndGeraet.svelte';
	import Aussehen from '#lib/components/einstellungen/Aussehen.svelte';
	import Benachrichtigungen from '#lib/components/einstellungen/Benachrichtigungen.svelte';
	import HandyNachrichten from '#lib/components/einstellungen/HandyNachrichten.svelte';
	import ListenUndSeiten from '#lib/components/einstellungen/ListenUndSeiten.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ProfilSeitenWege from '#lib/components/ProfilSeitenWege.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { designAngepasst, designSeitenFuerMich } from '#lib/darstellung/designs.svelte.ts';
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';
	import { MODUS_NAME, modus } from '#lib/darstellung/modus.svelte.ts';
	import { SCHRIFT_NAME, schriftgroesse } from '#lib/darstellung/schriftgroesse.svelte.ts';
	import { theme, themeEintrag } from '#lib/darstellung/themes.svelte.ts';
	import { benachrichtigung } from '#lib/demo/benachrichtigung.svelte.ts';
	import { designSicht } from '#lib/demo/bereich.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { handy } from '#lib/pwa/handyNachrichten.svelte.ts';
	import { meineInstallLage } from '#lib/pwa/zustand.svelte.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Einstellungen (neu geordnet, User 24.12.): vier Bereiche. Am PC steht die
	 * Liste links und der Inhalt rechts; am Handy zeigt die Liste gleich, was
	 * eingestellt ist, ein Tipp öffnet den Bereich. Der Bereich steht als
	 * „#aussehen“ in der Adresse, so geht „Zurück“ und man kann ihn verlinken.
	 */
	/* Im echten Konto gibt es hier die Nachrichten aufs Handy, sobald der Server sie schicken kann (0055). */
	const nachrichten = $derived(!geraet.echt || handy.moeglich);
	const ausAdresse = (): Bereich | null => {
		const h = typeof location === 'undefined' ? '' : location.hash.slice(1);
		return BEREICHE.find((b) => b === h && (b !== 'benachrichtigungen' || nachrichten)) ?? null;
	};
	let gewaehlt = $state(ausAdresse());
	const bereich = $derived(gewaehlt ?? 'aussehen');
	$effect(() => {
		if (geraet.echt && handy.moeglich) void untrack(folgen);
	});
	let titel = $state<HTMLHeadingElement>();

	async function folgen() {
		const vorher = gewaehlt;
		gewaehlt = ausAdresse();
		await tick();
		if (gewaehlt && gewaehlt !== vorher) titel?.focus({ preventScroll: true });
	}

	const angepasst = $derived(
		designSeitenFuerMich(designSicht()).filter((s) => designAngepasst(s)).length
	);
	const e = $derived(benachrichtigung());
	const alle = $derived<{ id: Bereich; titel: string; icon: IconName; stand: string }[]>([
		{
			id: 'aussehen',
			titel: 'Aussehen',
			icon: 'palette',
			stand: [
				themeEintrag(theme()).name,
				MODUS_NAME[modus()],
				...(schriftgroesse() === 'normal' ? [] : [`Schrift ${SCHRIFT_NAME[schriftgroesse()]}`])
			].join(', ')
		},
		{
			id: 'listen',
			titel: 'Listen und Seiten',
			icon: 'list-checks',
			stand: `Karten ${kartenbilder() ? 'mit' : 'ohne'} Bild${angepasst ? `, ${angepasst} eigene Designs` : ', Designs im Standard'}`
		},
		{
			id: 'benachrichtigungen',
			titel: 'Benachrichtigungen',
			icon: 'bell',
			stand: geraet.echt
				? `Auf diesem Gerät ${handy.an ? 'an' : 'aus'}`
				: `${e.termine.an || e.aktionen.an ? 'Erinnerungen an' : 'Keine Erinnerungen'}${e.ruhe.an ? `, Ruhe ${e.ruhe.von} bis ${e.ruhe.bis}` : ''}`
		},
		{
			id: 'geraet',
			titel: 'App und Gerät',
			icon: 'smartphone',
			stand: meineInstallLage() === 'installiert' ? 'Installiert' : 'Auf dem Startbildschirm'
		}
	]);
	const liste = $derived(alle.filter((b) => nachrichten || b.id !== 'benachrichtigungen'));
	const aktuell = $derived(liste.find((b) => b.id === bereich)!);
</script>

<svelte:head><title>Einstellungen · Jungschar-Hub</title></svelte:head>
<svelte:window onhashchange={folgen} />

<SeitenKopf titel="Einstellungen" />
<div class={['wege', { drin: gewaehlt }]}><ProfilSeitenWege aktuell="einstellungen" /></div>

<div class={['einstellungen', { drin: gewaehlt }]}>
	<nav aria-label="Bereiche der Einstellungen">
		{#each liste as b (b.id)}
			<a href="#{b.id}" aria-current={b.id === bereich ? 'true' : undefined}>
				<span class="medaillon" aria-hidden="true"><Icon name={b.icon} groesse={22} /></span>
				<span class="was"><strong>{b.titel}</strong><small>{b.stand}</small></span>
				<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
			</a>
		{/each}
	</nav>

	<section aria-labelledby="bereich-titel">
		<a class="zurueck" href="#uebersicht"
			><Icon name="chevron-left" groesse={18} />Alle Einstellungen</a
		>
		<h2 id="bereich-titel" tabindex="-1" bind:this={titel}>{aktuell.titel}</h2>
		{#if bereich === 'aussehen'}
			<Aussehen />
		{:else if bereich === 'listen'}
			<ListenUndSeiten />
		{:else if bereich === 'benachrichtigungen'}
			{#if geraet.echt}<HandyNachrichten />{:else}<Benachrichtigungen />{/if}
		{:else}
			<AppUndGeraet />
		{/if}
		{#if bereich === 'aussehen' || bereich === 'listen'}
			<p class="geraet">Gilt nur auf diesem Gerät.</p>
		{/if}
	</section>
</div>

<style>
	.einstellungen {
		display: grid;
		gap: var(--abstand-5);
		max-width: 1120px;
		margin-top: var(--abstand-4);
	}
	nav {
		display: grid;
		align-content: start;
		overflow: hidden;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	nav a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 68px;
		padding: var(--abstand-2) var(--abstand-3);
		color: var(--text);
		text-decoration: none;
	}
	nav a + a {
		border-top: 1px solid var(--farbe-linie);
	}
	nav a:hover {
		background: var(--flaeche-zart);
	}
	nav a:focus-visible {
		outline-offset: -3px;
	}
	.medaillon {
		flex: none;
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
	}
	.was {
		flex: 1;
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.was small {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.pfeil {
		color: var(--text-leise);
	}
	section {
		display: grid;
		align-content: start;
		gap: var(--abstand-4);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: calc(var(--text-h2) * 1.15);
	}
	h2:focus {
		outline: none;
	}
	.zurueck {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		gap: 4px;
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
	}
	.geraet {
		margin: 0;
		justify-self: start;
		padding: 4px 12px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	/* `:where`: Karten dürfen ihre Anordnung selbst bestimmen. */
	:where(section) :global(:where(.karte)) {
		display: flex;
		flex-direction: column;
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
	}
	section :global(.gestalten) {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 20px;
		border: none;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	section :global(.gestalten:hover) {
		background: var(--akzent-dunkel);
	}
	/* Handy: entweder die Liste oder der gewählte Bereich. */
	@media (max-width: 899px) {
		.einstellungen:not(.drin) section,
		.drin nav,
		.wege.drin {
			display: none;
		}
	}
	/* PC: Liste links bleibt stehen, rechts der Inhalt. */
	@media (min-width: 900px) {
		.einstellungen {
			grid-template-columns: 300px minmax(0, 1fr);
			gap: var(--abstand-6);
			align-items: start;
		}
		nav {
			position: sticky;
			top: calc(var(--abstand-6) * 2.5);
		}
		nav a[aria-current] {
			background: var(--akzent-hell);
			box-shadow: inset 4px 0 0 var(--akzent);
		}
		.pfeil,
		.zurueck {
			display: none;
		}
	}
</style>
