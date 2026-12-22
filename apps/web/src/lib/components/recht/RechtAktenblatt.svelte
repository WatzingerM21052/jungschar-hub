<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT, RECHT_SEITEN, RECHT_STAND, rechtOffen, type RechtSeite } from '#lib/recht.ts';
	import RechtInhalt from './RechtInhalt.svelte';
	import RechtOffenZahl from './RechtOffenZahl.svelte';
	import RechtOffen from './RechtOffen.svelte';

	/*
	 * Rechtsseiten „Aktenblatt“ (Design-Runde 13.12., Standard): ein Blatt aus
	 * der Pfarrkanzlei. Briefkopf mit Zeichen der Seite, Büroklammer in ihrer
	 * Farbe, Vermerk „Mustertext“, solange der Text nicht geprüft ist. Der
	 * farbige Rand links zeigt, welche der drei Seiten das ist. Am PC läuft
	 * links das Inhaltsverzeichnis mit (ab drei Abschnitten).
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);
	const teil = $derived(RECHT_SEITEN.indexOf(seite) + 1);
	const mitInhalt = $derived(e.abschnitte.length > 2);
	const offen = $derived(rechtOffen(seite));
	const offenIn = (id: string) => offen.filter((o) => o.abschnitt.id === id).length;
</script>

<div class="akte" class:mit-inhalt={mitInhalt}>
	{#if mitInhalt}
		<nav class="inhalt" aria-label="Inhalt">
			<p class="inhalt-titel">Inhalt</p>
			<ol>
				{#each e.abschnitte as a, i (a.id)}
					<li>
						<a href="#{a.id}"
							><span class="nr">{i + 1}</span><span class="was">{a.titel}</span
							>{#if offenIn(a.id)}<span class="offen" title="offene Stellen">{offenIn(a.id)}</span
								>{/if}</a
						>
					</li>
				{/each}
			</ol>
		</nav>
	{/if}

	<article class="blatt" aria-label="{e.titel}, Text">
		<svg class="klammer" viewBox="0 0 24 64" aria-hidden="true">
			<path
				d="M8 58V12a5 5 0 0 1 10 0v40a8 8 0 0 1-16 0V16"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				stroke-linecap="round"
			/>
		</svg>
		<header class="briefkopf">
			<span class="siegel" aria-hidden="true"><Icon name={e.icon} groesse={24} /></span>
			<span class="absender">
				<span class="hub">Jungschar-Hub · Rechtliches</span>
				<span class="teil">Teil {teil} von 3 · {e.titel}</span>
			</span>
			<span class="stempel">Mustertext</span>
		</header>

		<RechtOffen {seite} />

		{#each e.abschnitte as a, i (a.id)}
			<section class="abschnitt" id={a.id} aria-labelledby="{a.id}-titel">
				<span class="nr" aria-hidden="true">{i + 1}</span>
				<div class="inhalt-abschnitt">
					<h2 id="{a.id}-titel">{a.titel}<RechtOffenZahl {seite} id={a.id} /></h2>
					<RechtInhalt abschnitt={a} />
				</div>
			</section>
		{/each}

		<footer class="stand">
			<span>Stand: {RECHT_STAND}</span>
			<span>Teil {teil} von 3</span>
		</footer>
	</article>
</div>

<style>
	.akte {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.akte.mit-inhalt {
			grid-template-columns: 230px minmax(0, 1fr);
		}
	}
	/* Inhaltsverzeichnis: eine Karteikarte, die am PC mitläuft (am Handy weg, der Text kommt zuerst). */
	@media (max-width: 959px) {
		.inhalt {
			display: none;
		}
	}
	.inhalt {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-3);
		box-shadow: 0 1px 0 var(--farbe-linie);
	}
	@media (min-width: 960px) {
		.inhalt {
			position: sticky;
			top: calc(var(--kopf-hoehe) + var(--abstand-3));
		}
	}
	.inhalt-titel {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 2px;
	}
	.inhalt a {
		display: grid;
		grid-template-columns: 24px minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 6px;
		padding: 6px 8px;
		border-radius: 6px;
		color: var(--text);
		font-size: var(--text-klein);
		text-decoration: none;
	}
	.inhalt a:hover {
		background: color-mix(in srgb, var(--ton) 12%, transparent);
	}
	.inhalt a:focus-visible {
		outline: 2px solid var(--ton);
	}
	.inhalt .nr {
		font-family: var(--schrift-anzeige);
		color: var(--ton);
		font-variant-numeric: tabular-nums;
	}
	.offen {
		min-width: 18px;
		padding: 0 5px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, #c98a12 22%, transparent);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-align: center;
	}

	/* Das Blatt: Papier mit feiner Faser, darunter zwei weitere Blätter. */
	.blatt {
		position: relative;
		min-width: 0;
		max-width: 76ch;
		display: grid;
		gap: var(--abstand-4);
		padding: 30px 34px 22px 42px;
		border-radius: 2px 4px 4px 2px;
		background:
			linear-gradient(90deg, var(--ton) 0 6px, transparent 6px),
			repeating-linear-gradient(0deg, rgb(120 100 60 / 0.025) 0 1px, transparent 1px 3px),
			var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.08),
			4px 5px 0 -1px var(--papier),
			4px 5px 0 0 var(--farbe-linie),
			8px 10px 0 -1px var(--papier),
			8px 10px 0 0 var(--farbe-linie),
			0 18px 30px -18px rgb(0 0 0 / 0.35);
	}
	.klammer {
		position: absolute;
		top: -16px;
		right: 46px;
		width: 18px;
		height: 50px;
		color: color-mix(in srgb, var(--ton) 70%, #9aa3a6);
		filter: drop-shadow(1px 2px 1px rgb(0 0 0 / 0.25));
	}
	.briefkopf {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		padding-bottom: var(--abstand-3);
		border-bottom: 1px solid color-mix(in srgb, var(--ton) 35%, var(--farbe-linie));
	}
	.siegel {
		position: relative;
		width: 52px;
		height: 52px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 2px solid var(--ton);
		color: var(--ton);
	}
	.siegel::after {
		content: '';
		position: absolute;
		inset: 4px;
		border-radius: 50%;
		border: 1px dashed color-mix(in srgb, var(--ton) 70%, transparent);
	}
	.absender {
		display: grid;
		line-height: 1.3;
		min-width: 0;
	}
	.hub {
		font-size: var(--text-etikett);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.teil {
		font-family: var(--schrift-anzeige);
		font-size: 1.35rem;
		color: var(--ton);
	}
	/* Vermerk oben rechts, ruhig wie ein Aktenvermerk. */
	.stempel {
		padding: 3px 10px;
		border: 1.5px solid color-mix(in srgb, #c98a12 70%, transparent);
		border-radius: 4px;
		color: #8a5d06;
		font-weight: 700;
		font-size: var(--text-etikett);
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}
	:global(:root[data-modus='dunkel']) .stempel {
		color: #e5b85a;
	}
	.abschnitt {
		display: grid;
		grid-template-columns: 34px minmax(0, 1fr);
		gap: var(--abstand-2);
		scroll-margin-top: calc(var(--kopf-hoehe) + var(--abstand-4));
	}
	.abschnitt > .nr {
		font-family: var(--schrift-anzeige);
		font-size: 1.35rem;
		line-height: 1.25;
		color: var(--ton);
	}
	.inhalt-abschnitt {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 1.15rem;
		line-height: 1.3;
	}
	.stand {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px 18px;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
		font-size: var(--text-etikett);
		letter-spacing: 0.04em;
		color: var(--text-leise);
	}
	@media (max-width: 559px) {
		.blatt {
			padding: 26px 18px 18px 24px;
			box-shadow:
				0 1px 1px rgb(0 0 0 / 0.08),
				3px 4px 0 -1px var(--papier),
				3px 4px 0 0 var(--farbe-linie),
				0 14px 24px -16px rgb(0 0 0 / 0.35);
		}
		.briefkopf {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.stempel {
			grid-column: 1 / -1;
			justify-self: end;
			margin-top: -6px;
		}
		.siegel {
			width: 44px;
			height: 44px;
		}
		.abschnitt {
			grid-template-columns: 26px minmax(0, 1fr);
		}
	}
</style>
