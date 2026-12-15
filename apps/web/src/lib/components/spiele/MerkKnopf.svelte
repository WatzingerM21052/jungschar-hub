<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import {
		ideeGemerkt,
		ideeMerkenUmschalten,
		istGemerkt,
		merkenUmschalten,
		type IdeenArt
	} from '#lib/spiele/merkliste.svelte.ts';

	/*
	 * Lesezeichen für ein Spiel (Entwurfsrunde 30.11.), seit Block C auch für
	 * Gruppenstunden und Spielgeschichten (`art`): 44 px Klickfläche,
	 * sichtbar ein runder Knopf. Gemerkt = gelb gefüllt. Liegt über der
	 * Karten-Klickfläche, darum eigene Ebene.
	 */
	let { id, titel, art }: { id: string; titel: string; art?: IdeenArt } = $props();
	const an = $derived(art ? ideeGemerkt(art, id) : istGemerkt(id));
	const umschalten = () => (art ? ideeMerkenUmschalten(art, id) : merkenUmschalten(id));
</script>

<button
	type="button"
	class={['merken', { an }]}
	aria-pressed={an}
	aria-label="{titel} merken"
	title={an ? 'Gemerkt' : 'Merken'}
	onclick={umschalten}
>
	<span class="rund"><Icon name="bookmark" groesse={17} /></span>
</button>

<style>
	.merken {
		position: relative;
		z-index: 2;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: none;
		color: var(--text);
		cursor: pointer;
	}
	.rund {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: rgb(255 255 255 / 0.94);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
		transition: background-color 0.15s;
	}
	.merken:hover .rund {
		background: var(--flaeche-zart);
	}
	.an .rund,
	.an:hover .rund {
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	.an .rund :global(svg) {
		fill: currentColor;
	}
	.merken:focus-visible {
		outline: none;
	}
	.merken:focus-visible .rund {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	/* Dunkel (Runde 7.12.): dunkler runder Knopf auf dem Bild, Herz bleibt sichtbar. */
	:global(:root[data-modus='dunkel']) .merken:not(.an) .rund {
		background: color-mix(in srgb, var(--flaeche) 94%, transparent);
	}
</style>
