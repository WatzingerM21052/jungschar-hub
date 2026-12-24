<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import type { MenueEintrag } from '#lib/navigation.ts';

	/*
	 * Karten einer Kategorieübersicht (Rework P3, Spez. §5): je Eintrag ein Link
	 * mit Icon, Name, Hinweis und optionaler Vorschauzeile, Optik wie die Karten
	 * auf `/aktivitaeten`. Die Einträge kommen aus `pcKategorien`, nie von Hand.
	 * `vorschau` nach `eintrag.id`; fehlt ein Wert, bleibt nur der Hinweis.
	 */
	let {
		eintraege,
		vorschau = {},
		bilder = {}
	}: {
		eintraege: MenueEintrag[];
		vorschau?: Record<string, string>;
		/** Bild oben auf der Karte, das Icon sitzt dann als Plakette halb darauf. */
		bilder?: Record<string, Parameters<typeof asset>[0]>;
	} = $props();

	/*
	 * Farbton des Icons je Eintrag (Durchsicht 15.11.): Die Übersichten waren
	 * einfarbig Petrol. Vier ruhige Töne aus den Tokens, fest je Ziel, damit man
	 * einen Bereich an seiner Farbe wiedererkennt. Die Leitungswerkzeuge tragen
	 * dieselben Töne wie ihre Kacheln im Leitungsraum. Ohne Eintrag bleibt Petrol.
	 */
	const toene: Record<string, 'ocker' | 'gruen' | 'gelb'> = {
		infos: 'gelb',
		pass: 'ocker',
		galerie: 'gelb',
		ideen: 'gruen',
		fundbuero: 'ocker',
		planen: 'ocker',
		minisplan: 'gelb',
		'leitung-aktionen': 'gruen'
	};
</script>

<ul
	class="karten"
	class:bildkarten={Object.keys(bilder).length > 0}
	class:drei={eintraege.length === 3}
>
	{#each eintraege as e (e.id)}
		<li>
			<a
				class="karte"
				class:hilfe={e.id === 'hilfe'}
				class:mit-bild={!!bilder[e.id]}
				data-ton={toene[e.id]}
				href={resolve(e.pfad as '/')}
			>
				{#if bilder[e.id]}
					<img class="bild" src={asset(bilder[e.id])} alt="" width="320" height="200" />
				{/if}
				<span class="zeile">
					<span class="icon"><Icon name={e.icon} groesse={24} /></span>
					<span class="text">
						<strong>{e.label}</strong>
						<span>{e.hinweis}</span>
						{#if vorschau[e.id]}<span class="vorschau">{vorschau[e.id]}</span>{/if}
					</span>
					<Icon name="chevron-right" groesse={18} />
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	/* So viele Spalten, wie Platz ist: Auf breiten Fenstern stehen drei Karten nebeneinander. */
	@media (min-width: 640px) {
		.karten {
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			max-width: 1180px;
		}
	}
	/* Mit Bildern zwei große Karten nebeneinander, wie auf `/aktivitaeten`. */
	@media (min-width: 760px) {
		.bildkarten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (min-width: 1100px) {
		.bildkarten.drei {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.karte {
		--ton-flaeche: var(--akzent-hell);
		--ton-text: var(--text-stark);
		display: block;
		overflow: hidden;
		height: 100%;
		box-sizing: border-box;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		color: var(--text);
		text-decoration: none;
	}
	.karte[data-ton='ocker'] {
		--ton-flaeche: var(--zweit-flaeche);
		--ton-text: var(--zweit-text);
	}
	.karte[data-ton='gruen'] {
		--ton-flaeche: var(--erfolg-flaeche);
		--ton-text: var(--erfolg);
	}
	.karte[data-ton='gelb'] {
		--ton-flaeche: var(--hinweis-flaeche);
		--ton-text: var(--hinweis-text);
	}
	.zeile {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
	}
	.bild {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 21 / 8;
		object-fit: cover;
		object-position: center 70%;
		background: var(--ton-flaeche);
	}
	/* Dunkel: taghelle Szenen gedämpft, wie auf `/aktivitaeten`. */
	:global(:root[data-modus='dunkel']) .bild {
		filter: brightness(0.78) saturate(1.12);
	}
	/* Das Symbol sitzt halb auf dem Bild. */
	.mit-bild .icon {
		position: relative;
		margin-top: calc(-1 * var(--abstand-4) - 28px);
		border: 3px solid var(--flaeche);
	}
	.zeile > :global(svg:last-child) {
		margin-left: auto;
		align-self: center;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	/* Nur Farbe, keine Bewegung (Klickziele bleiben ruhig). */
	.karte:hover,
	.karte:focus-visible {
		border-color: var(--ton-text);
		background: color-mix(in srgb, var(--ton-flaeche) 45%, var(--flaeche));
	}
	.icon {
		width: 56px;
		height: 56px;
		flex-shrink: 0;
		border-radius: var(--radius-blatt-a);
		background: var(--ton-flaeche);
		color: var(--ton-text);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
		line-height: 1.2;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .vorschau {
		margin-top: var(--abstand-1);
		color: var(--text);
		font-weight: 700;
	}
</style>
