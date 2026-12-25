<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import { navRolle } from '#lib/demo/bereich.svelte.ts';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import {
		eintragAktiv,
		hauptNavigation,
		navPfad,
		ohneBasis,
		type NavEintrag
	} from '#lib/navigation.ts';

	// P9f2b K5: Das Dankesblatt markiert bei der Leitung den Minis-Dienstplan.
	const pfadOhneBasis = $derived(
		navPfad(ohneBasis(page.url.pathname, resolve('/')), darfPlanFuehren())
	);
	// Nach Hauptrolle und Konto (GL zugleich Elternteil), immer genau vier Punkte (Rework P2).
	let { punkte }: { punkte?: NavEintrag[] } = $props();
	const eintraege = $derived(punkte ?? hauptNavigation(navRolle()));
</script>

<nav class="untere-navigation" data-untere-leiste aria-label="Hauptnavigation">
	{#each eintraege as eintrag (eintrag.id)}
		{@const aktiv = eintragAktiv(eintrag, pfadOhneBasis)}
		<a href={resolve(eintrag.pfad as '/')} class:aktiv aria-current={aktiv ? 'page' : undefined}>
			<Icon name={eintrag.icon} groesse={20} />
			<span>{eintrag.label}</span>
		</a>
	{/each}
</nav>

<style>
	.untere-navigation {
		/* Bündig am unteren Rand (Spez. §1.1). */
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		justify-content: space-between;
		gap: 2px;
		background: var(--leiste);
		border-top: 1px solid var(--leiste-rand);
		padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px));
		z-index: 10;
	}
	a {
		flex: 1 1 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 48px;
		border-radius: var(--radius-knopf);
		color: var(--leiste-text);
		text-decoration: none;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	/* Aktiv: gelb wie im Entwurf (navigation.html), ohne Fläche. */
	a {
		position: relative;
	}
	a.aktiv {
		color: var(--leiste-marke);
	}
	/* Nicht nur über die Farbe: ein Strich zeigt den aktiven Punkt (WCAG 1.4.1). */
	a.aktiv::before {
		content: '';
		position: absolute;
		top: 0;
		left: 28%;
		right: 28%;
		height: 3px;
		border-radius: 0 0 3px 3px;
		background: var(--leiste-marke);
	}
</style>
