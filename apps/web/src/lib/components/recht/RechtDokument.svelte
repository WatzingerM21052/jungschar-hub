<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT, RECHT_STAND, rechtOffen, type RechtSeite } from '#lib/recht.ts';
	import RechtInhalt from './RechtInhalt.svelte';
	import RechtOffen from './RechtOffen.svelte';
	import RechtOffenZahl from './RechtOffenZahl.svelte';

	/*
	 * Rechtsseiten „Dokument“ (Design-Runde 13.12., Standard): ruhig und
	 * sachlich wie die Rechtstexte großer Anbieter. Am PC läuft links das
	 * Inhaltsverzeichnis mit und markiert den Abschnitt, den man gerade liest.
	 * Am Handy steht statt der Liste eine schmale Klappwahl „Inhalt“, die
	 * beim Scrollen oben bleibt. Kopf mit Stand und „Drucken“; gedruckt wird
	 * nur der Text.
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);
	const offen = $derived(rechtOffen(seite));
	const offenIn = (id: string) => offen.filter((o) => o.abschnitt.id === id).length;

	let aktiv = $state('');
	let text = $state<HTMLElement>();
	let klapp = $state<HTMLDetailsElement>();
	const aktivTitel = $derived(e.abschnitte.find((a) => a.id === aktiv)?.titel ?? 'Übersicht');

	// Lesestelle: der oberste Abschnitt im oberen Drittel des Fensters.
	$effect(() => {
		void seite;
		if (!text || typeof IntersectionObserver === 'undefined') return;
		// Nur intern zum Mitzählen, nicht reaktiv.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const sichtbar = new Set<string>();
		const ids = e.abschnitte.map((a) => a.id);
		const beobachter = new IntersectionObserver(
			(eintraege) => {
				for (const x of eintraege) {
					if (x.isIntersecting) sichtbar.add(x.target.id);
					else sichtbar.delete(x.target.id);
				}
				const erster = ids.find((id) => sichtbar.has(id));
				if (erster) aktiv = erster;
			},
			{ rootMargin: '-90px 0px -60% 0px' }
		);
		for (const s of text.querySelectorAll('section[id]')) beobachter.observe(s);
		return () => beobachter.disconnect();
	});

	function gewaehlt() {
		if (klapp) klapp.open = false;
	}
</script>

<div class="dokument">
	<nav class="inhalt" aria-label="Inhalt">
		<p class="inhalt-titel">Inhalt</p>
		<ol>
			{#each e.abschnitte as a, i (a.id)}
				<li>
					<a href="#{a.id}" aria-current={aktiv === a.id ? 'location' : undefined}
						><span class="nr">{i + 1}</span><span class="was">{a.titel}</span
						>{#if offenIn(a.id)}<span class="offen" aria-label="{offenIn(a.id)} offen"
								>{offenIn(a.id)}</span
							>{/if}</a
					>
				</li>
			{/each}
		</ol>
	</nav>

	<details class="klapp" bind:this={klapp}>
		<summary>
			<Icon name="clipboard-list" groesse={18} />
			<span class="klapp-text"><span>Inhalt</span><strong>{aktivTitel}</strong></span>
			<span class="pfeil" aria-hidden="true"><Icon name="chevron-down" groesse={18} /></span>
		</summary>
		<ol>
			{#each e.abschnitte as a, i (a.id)}
				<li>
					<a
						href="#{a.id}"
						onclick={gewaehlt}
						aria-current={aktiv === a.id ? 'location' : undefined}
						><span class="nr">{i + 1}</span><span class="was">{a.titel}</span></a
					>
				</li>
			{/each}
		</ol>
	</details>

	<article class="text" bind:this={text} aria-label="{e.titel}, Text">
		<p class="druck-titel">Jungschar-Hub · {e.titel}</p>
		<div class="kopf">
			<span class="stand"><Icon name="calendar" groesse={16} />Stand: {RECHT_STAND}</span>
			<button type="button" class="drucken" onclick={() => window.print()}
				><Icon name="printer" groesse={16} />Drucken</button
			>
		</div>

		<RechtOffen {seite} />

		{#each e.abschnitte as a, i (a.id)}
			<section id={a.id} aria-labelledby="{a.id}-titel">
				<h2 id="{a.id}-titel">
					<span class="nr" aria-hidden="true">{i + 1}.</span><span
						>{a.titel}<RechtOffenZahl {seite} id={a.id} /></span
					>
				</h2>
				<RechtInhalt abschnitt={a} />
			</section>
		{/each}
	</article>
</div>

<style>
	.dokument {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.dokument {
			grid-template-columns: 15.5rem minmax(0, 1fr);
			gap: var(--abstand-5);
		}
	}

	/* Inhaltsverzeichnis am PC: läuft mit, markiert die Lesestelle. */
	.inhalt {
		display: none;
	}
	@media (min-width: 960px) {
		.inhalt {
			display: block;
			position: sticky;
			top: calc(var(--kopf-hoehe) + var(--abstand-4));
			max-height: calc(100dvh - var(--kopf-hoehe) - 2 * var(--abstand-4));
			overflow-y: auto;
			padding: 14px 8px 12px 0;
			border-radius: var(--radius-gross);
			background: color-mix(in srgb, var(--papier) 92%, transparent);
			box-shadow: 0 0 0 1px var(--farbe-linie);
		}
	}
	.inhalt-titel {
		margin: 0 0 8px 14px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.inhalt a,
	.klapp ol a {
		border-radius: 0 6px 6px 0;
		display: grid;
		grid-template-columns: 1.6rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 6px;
		padding: 7px 10px 7px 12px;
		border-left: 2px solid var(--farbe-linie);
		color: var(--text-leise);
		text-decoration: none;
		font-size: var(--text-mittel);
		line-height: 1.35;
	}
	.inhalt a:hover,
	.klapp ol a:hover {
		color: var(--text);
		background: color-mix(in srgb, var(--ton) 6%, transparent);
	}
	.inhalt a[aria-current],
	.klapp ol a[aria-current] {
		border-left: 3px solid var(--ton);
		padding-left: 11px;
		color: var(--text);
		font-weight: 700;
		background: color-mix(in srgb, var(--ton) 8%, transparent);
	}
	.inhalt a:focus-visible,
	.klapp a:focus-visible,
	.klapp summary:focus-visible,
	.drucken:focus-visible {
		outline: 3px solid var(--ton);
		outline-offset: 2px;
	}
	.nr {
		font-variant-numeric: tabular-nums;
		color: color-mix(in srgb, var(--ton) 82%, var(--text));
	}
	.offen {
		min-width: 1.3rem;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, #c98a12 20%, transparent);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-align: center;
	}

	/* Klappwahl am Handy: bleibt unter der Kopfleiste stehen. */
	.klapp {
		position: sticky;
		top: calc(var(--kopf-hoehe) + 8px);
		z-index: 3;
		border-radius: var(--radius-mittel);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 8px 18px -12px rgb(0 0 0 / 0.4);
	}
	@media (min-width: 960px) {
		.klapp {
			display: none;
		}
	}
	.klapp summary {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		padding: 6px 12px;
		color: var(--ton);
		cursor: pointer;
		list-style: none;
		border-radius: var(--radius-mittel);
	}
	.klapp summary::-webkit-details-marker {
		display: none;
	}
	.klapp-text {
		display: grid;
		min-width: 0;
		color: var(--text);
	}
	.klapp-text span {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.klapp-text strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 15px;
	}
	.pfeil {
		color: var(--text-leise);
	}
	.pfeil :global(svg) {
		transition: rotate 0.15s;
	}
	.klapp[open] .pfeil :global(svg) {
		rotate: 180deg;
	}
	.klapp ol {
		max-height: 60dvh;
		overflow-y: auto;
		padding: 4px 8px 10px;
		border-top: 1px solid var(--farbe-linie);
	}
	.klapp ol a {
		grid-template-columns: 1.6rem minmax(0, 1fr);
		min-height: 44px;
		align-items: center;
	}

	/* Der Text: ein ruhiges Blatt, gut lesbare Zeilenlänge. */
	.text {
		min-width: 0;
		max-width: 50rem;
		padding: var(--abstand-5) clamp(var(--abstand-4), 4vw, 44px) var(--abstand-6, 40px);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		border-top: 4px solid var(--ton);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 14px 30px -24px rgb(0 0 0 / 0.4);
		line-height: 1.65;
	}
	.druck-titel {
		display: none;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-4);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.drucken {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.drucken:hover {
		border-color: var(--ton);
		color: var(--ton);
	}
	section {
		margin-top: var(--abstand-5);
		padding-top: var(--abstand-5);
		border-top: 1px solid var(--farbe-linie);
		scroll-margin-top: calc(var(--kopf-hoehe) + 72px);
	}
	h2 {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		align-items: baseline;
		margin: 0 0 var(--abstand-3);
		font-size: 1.2rem;
		line-height: 1.3;
	}
	h2 .nr {
		font-weight: 700;
	}
	section > :global(:not(h2)) {
		margin-left: 2rem;
	}
	@media (max-width: 639px) {
		.text {
			padding: var(--abstand-4) var(--abstand-3) var(--abstand-5);
		}
		h2 {
			grid-template-columns: 1.6rem minmax(0, 1fr);
			font-size: 1.1rem;
		}
		section > :global(:not(h2)) {
			margin-left: 0;
		}
	}

	@media print {
		@page {
			size: A4 portrait;
			margin: 18mm 16mm;
		}
		/* Nur der Text: alles andere (Navigation, Kopf, Inhalt, Knöpfe) aus. */
		:global(body:has(.dokument) *:not(:has(article.text)):not(article.text):not(article.text *)) {
			display: none !important;
		}
		:global(body:has(.dokument) *:has(article.text)) {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			max-width: none !important;
			background: none !important;
			box-shadow: none !important;
		}
		.text {
			max-width: none;
			padding: 0;
			border: 0;
			box-shadow: none;
			background: none;
			color: #000;
		}
		.druck-titel {
			display: block;
			margin: 0 0 4mm;
			font-size: 18pt;
			font-weight: 700;
		}
		.drucken {
			display: none;
		}
		section {
			break-inside: avoid-page;
		}
	}
</style>
