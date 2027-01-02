<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import {
		ersteSchritteOffen,
		ersteSchritteZu,
		schrittFertig,
		schrittMerken
	} from '#lib/jahreskreis.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/*
	 * „Erste Schritte“ (0053) für neue Konten: ein paar Wege, jederzeit überspringbar.
	 * Kein Dialog, damit nichts den Weg verstellt. Nicht in der Testversion.
	 */
	let { leitung = false }: { leitung?: boolean } = $props();
	type Schritt = {
		id: string;
		text: string;
		icon: IconName;
		pfad:
			| '/konto'
			| '/konto/kinder'
			| '/kalender'
			| '/einstellungen'
			| '/anleitung'
			| '/leitung/gruppe';
	};
	const schritte = $derived<Schritt[]>([
		leitung
			? { id: 'gruppe', text: 'Deine Gruppe ansehen', icon: 'users', pfad: '/leitung/gruppe' }
			: {
					id: 'karte',
					text: 'Notfallkarte ausfüllen',
					icon: 'heart',
					pfad: '/konto/kinder'
				},
		...(kontoStand.wert?.mail
			? [{ id: 'mail', text: 'E-Mail bestätigen', icon: 'mail' as const, pfad: '/konto' as const }]
			: []),
		{ id: 'app', text: 'App aufs Handy holen', icon: 'download', pfad: '/einstellungen' },
		{ id: 'anleitung', text: 'Kurz zeigen lassen, was wo ist', icon: 'info', pfad: '/anleitung' }
	]);
	const fertig = $derived(schritte.filter((s) => schrittFertig(s.id)).length);
</script>

{#if geraet.echt && ersteSchritteOffen()}
	<section class="schritte theme-karte" aria-labelledby="schritte-titel">
		<header>
			<h2 id="schritte-titel">{fertig === schritte.length ? 'Geschafft!' : 'Erste Schritte'}</h2>
			<button type="button" onclick={ersteSchritteZu}
				>{fertig === schritte.length ? 'Ausblenden' : 'Überspringen'}</button
			>
		</header>
		<ol>
			{#each schritte as s (s.id)}
				<li>
					<a href={resolve(s.pfad)} onclick={() => schrittMerken(s.id)}>
						<span class="symbol" class:fertig={schrittFertig(s.id)}
							><Icon name={schrittFertig(s.id) ? 'check' : s.icon} groesse={18} /></span
						>
						<span class="text">{s.text}</span>
						<Icon name="chevron-right" groesse={18} />
					</a>
				</li>
			{/each}
		</ol>
	</section>
{/if}

<style>
	.schritte {
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	button {
		min-height: 44px;
		padding: 0 var(--abstand-2);
		border: 0;
		background: none;
		color: var(--text-leise);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		color: var(--text);
		text-decoration: none;
	}
	a:hover .text {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	.symbol {
		display: grid;
		flex: none;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.symbol.fertig {
		background: var(--akzent);
		color: var(--flaeche);
	}
	:is(a, button):focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
		border-radius: 6px;
	}
</style>
