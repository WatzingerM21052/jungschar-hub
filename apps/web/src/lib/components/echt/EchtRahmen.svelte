<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Fusszeile from '#lib/components/Fusszeile.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Meldungen from '#lib/components/Meldungen.svelte';
	import OfflineMarke from '#lib/components/OfflineMarke.svelte';
	import Seitenhimmel from '#lib/components/Seitenhimmel.svelte';
	import UntereNavigation from '#lib/components/UntereNavigation.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { eintragAktiv, ohneBasis, type NavEintrag } from '#lib/navigation.ts';
	import { kontoAusloggen } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoLaden, kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/*
	 * Rahmen für echte Konten (Entscheidung 0014): nur, was der Server schon
	 * kann, und Inhalte ohne Personen. Bewusst getrennt vom Rahmen der
	 * Testversion, der überall Testpersonen kennt.
	 */
	let { wiese = false, children }: { wiese?: boolean; children: Snippet } = $props();

	const PUNKTE: NavEintrag[] = [
		{ id: 'start', label: 'Start', pfad: '/', icon: 'start' },
		{
			id: 'ideen',
			label: 'Ideenkiste',
			pfad: '/spiele',
			icon: 'spiele',
			auch: ['/gruppenstunden', '/spielgeschichten', '/rituale']
		},
		{ id: 'konto', label: 'Konto', pfad: '/konto', icon: 'user' },
		{ id: 'einstellungen', label: 'Einstellungen', pfad: '/einstellungen', icon: 'einstellungen' }
	];
	const pfad = $derived(ohneBasis(page.url.pathname, resolve('/')));
	onMount(kontoLaden);

	let beschaeftigt = $state(false);
	async function ausloggen() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		if (await kontoAusloggen()) return location.assign(resolve('/einloggen'));
		beschaeftigt = false;
		melden('Ausloggen geht gerade nicht. Prüfe deine Verbindung.');
	}
</script>

<a class="zum-inhalt" href="#inhalt">Zum Inhalt springen</a>
<header class="kopf" data-kopfleiste>
	<a class="wortmarke" href={resolve('/')}>Jungschar-Hub</a>
	{#if kontoStand.wert?.testbereich}<span class="marke">Testbereich</span>{/if}
	<OfflineMarke />
	<nav aria-label="Navigation">
		{#each PUNKTE as p (p.id)}
			<a href={resolve(p.pfad as '/')} aria-current={eintragAktiv(p, pfad) ? 'page' : undefined}
				><Icon name={p.icon} groesse={20} />{p.label}</a
			>
		{/each}
	</nav>
	<button
		type="button"
		class="raus"
		aria-label="Ausloggen"
		title="Ausloggen"
		disabled={beschaeftigt}
		onclick={() => void ausloggen()}><Icon name="log-out" groesse={20} /></button
	>
</header>
<div class="rahmen">
	<Seitenhimmel />
	<main class="inhalt" id="inhalt" tabindex="-1">{@render children()}</main>
	<Fusszeile szene={wiese} />
	<div class="nur-handy"><UntereNavigation punkte={PUNKTE} /></div>
</div>
<Meldungen />

<style>
	.kopf {
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		box-sizing: border-box;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--leiste);
		border-bottom: 1px solid var(--leiste-rand);
	}
	.wortmarke,
	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		border-radius: var(--radius-knopf);
		color: var(--leiste-text);
		text-decoration: none;
		white-space: nowrap;
	}
	.wortmarke {
		--schrift: 1;
		font-family: var(--schrift-anzeige);
		font-size: 20px;
	}
	.marke {
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	nav {
		display: none;
		gap: var(--abstand-1);
		margin-left: var(--abstand-4);
	}
	nav a {
		position: relative;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-3);
		font-weight: 500;
	}
	nav a[aria-current='page'] {
		color: var(--leiste-marke);
		font-weight: 700;
	}
	/* Nicht nur über die Farbe (WCAG 1.4.1). */
	nav a[aria-current='page']::after {
		content: '';
		position: absolute;
		left: var(--abstand-3);
		right: var(--abstand-3);
		bottom: 2px;
		height: 3px;
		border-radius: 3px;
		background: var(--leiste-marke);
	}
	.raus {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin-left: auto;
		padding: 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--leiste-text);
		cursor: pointer;
	}
	.raus:hover,
	nav a:hover {
		background: color-mix(in srgb, var(--leiste-text) 15%, transparent);
	}
	.kopf :is(a, button):focus-visible {
		outline: 2px solid var(--leiste-stark);
		outline-offset: 2px;
	}
	.rahmen {
		--inhalt-breite: 1180px;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - 56px - env(safe-area-inset-top, 0px));
	}
	.inhalt {
		--inhalt-rand: 16px;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--inhalt-breite);
		margin: 0 auto;
		padding: 16px var(--inhalt-rand) var(--abstand-5);
		outline: none;
	}
	/* Wie in `AppRahmen`: Bild oben und Landschaft reichen bis an die Ränder. */
	.inhalt:has(:global(.randlos-oben)) {
		padding-top: 0;
		max-width: none;
	}
	.inhalt:has(:global(.welt)) {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 0;
		max-width: none;
	}
	.inhalt:has(:global(.welt)) > :global(.welt) {
		flex: 1;
	}
	.inhalt:has(:global(.seitenkopf[data-breite='schmal'])) {
		max-width: 840px;
	}
	.rahmen > :global(.fusszeile) {
		--fuss-rand: 16px;
		--fuss-unten: calc(64px + env(safe-area-inset-bottom, 0px));
	}
	.zum-inhalt {
		position: absolute;
		left: 12px;
		top: -60px;
		z-index: 20;
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--navigation);
		color: var(--auf-navigation);
		font-weight: 700;
	}
	.zum-inhalt:focus {
		top: 12px;
	}
	@media (min-width: 960px) {
		.kopf {
			/* Bündig mit dem Inhalt darunter. */
			padding-inline: max(40px, calc((100% - 1180px) / 2 + 40px));
		}
		nav {
			display: flex;
		}
		.nur-handy {
			display: none;
		}
		.inhalt {
			--inhalt-rand: 40px;
			padding: var(--abstand-5) var(--inhalt-rand) var(--abstand-6);
		}
		.rahmen > :global(.fusszeile) {
			--fuss-rand: 40px;
			--fuss-unten: 0px;
		}
	}
	@media print {
		.kopf,
		.zum-inhalt,
		.nur-handy {
			display: none !important;
		}
		.rahmen {
			display: block;
			min-height: 0;
		}
	}
</style>
