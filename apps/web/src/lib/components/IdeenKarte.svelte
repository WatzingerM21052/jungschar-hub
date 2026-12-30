<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import IdeenBild from '#lib/components/IdeenBild.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Karte einer Gruppenstunde oder Spielgeschichte, in der Sammlung und in der
	 * Vorschau des Formulars. Die ganze Karte öffnet die Detailseite.
	 */
	let {
		idee,
		art,
		href,
		icon,
		band,
		eckdaten,
		menue
	}: {
		idee: ComponentProps<typeof IdeenBild>['idee'];
		art: 'gruppenstunde' | 'spielgeschichte';
		href: string;
		icon: IconName;
		band: string;
		eckdaten: { icon: IconName; text: string }[];
		/** ⋯ der Leitung. */
		menue?: Snippet;
	} = $props();
</script>

<li class="karte" data-art={idee.art}>
	{#if kartenbilder()}<IdeenBild {idee} />{/if}
	<span class="band" aria-hidden="true"><Icon name={icon} groesse={18} />{band}</span>
	<div class="kopf">
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- kommt fertig aufgelöst -->
		<h2><a {href}>{idee.titel}</a></h2>
		<MerkKnopf id={idee.id} titel={idee.titel} {art} />
		{@render menue?.()}
	</div>
	<p class="kurz">{idee.kurz}</p>
	<ul class="eckdaten" aria-label="Eckdaten">
		{#each eckdaten as e (e.icon)}<li><Icon name={e.icon} groesse={16} />{e.text}</li>{/each}
	</ul>
</li>

<style>
	.karte {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-4) var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	/* Kein overflow: hidden (User 13.12.): sonst schneidet die Karte das ⋯-Menü ab.
	   Die offene Karte liegt über den Nachbarn, damit das Menü darüber aufklappt. */
	.karte:focus-within {
		z-index: 2;
	}
	.karte[data-art='basteln'] {
		--ton: var(--zweit-text);
		--ton-flaeche: var(--zweit-flaeche);
	}
	.karte[data-art='spielestunde'],
	.karte[data-art='posten'] {
		--ton: var(--erfolg);
		--ton-flaeche: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
	}
	.karte:hover,
	.karte:focus-within {
		border-color: var(--ton);
	}
	.band {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0 calc(-1 * var(--abstand-4));
		padding: var(--abstand-2) var(--abstand-4);
		border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
		background: var(--ton-flaeche);
		/* Kontrast-Scan 14.12.: reiner Ton war hell bei Bento/Klar zu schwach (4,2:1). */
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	/* Block C: Titel nimmt den Platz, Lesezeichen und ⋯ rücken zusammen nach rechts. */
	.kopf h2 {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	/* Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). */
	h2 a {
		color: var(--text);
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	/* Nur direkt im Kopf: Der Bearbeiten-Dialog hängt am Menü und hat eigene Knöpfe. */
	.kopf > :global(button) {
		position: relative;
		z-index: 1;
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.eckdaten {
		list-style: none;
		margin: auto 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		font-size: var(--text-klein);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.eckdaten :global(svg) {
		color: var(--ton);
	}
</style>
