<script lang="ts">
	import { rechtStuecke } from '#lib/recht.ts';

	/*
	 * Ein Satz aus dem Mustertext. Markierungen `[[fehlt: …]]` und
	 * `[[prüfen: …]]` werden zu gut sichtbaren Marken im Fließtext.
	 */
	let { text }: { text: string } = $props();
</script>

{#each rechtStuecke(text) as s, i (i)}{#if 'art' in s}<mark class={s.art}
			><span class="art">{s.art === 'fehlt' ? 'Fehlt' : 'Prüfen'}</span>{#if s.text}<span
					class="was">{s.text}</span
				>{/if}</mark
		>{:else}{s.text}{/if}{/each}

<style>
	mark {
		display: inline;
		padding: 1px 6px 1px 2px;
		border-radius: 4px;
		background: color-mix(in srgb, #c98a12 14%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, #c98a12 45%, transparent);
		color: inherit;
		font-size: 0.92em;
		box-decoration-break: clone;
		-webkit-box-decoration-break: clone;
	}
	mark.fehlt {
		background: color-mix(in srgb, var(--farbe-wappen-rot) 10%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--farbe-wappen-rot) 45%, transparent);
	}
	.art {
		display: inline-block;
		margin-right: 5px;
		padding: 0 5px;
		border-radius: 3px;
		background: #9a6a0a;
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		vertical-align: 0.1em;
	}
	.fehlt .art {
		background: var(--farbe-wappen-rot);
	}
	/* Im Dunkeln ist das Wappenrot ein helles Lachsrot: dunkle Schrift darauf. */
	:global(:root[data-modus='dunkel']) .fehlt .art {
		color: #2b0d09;
	}
	.was {
		font-style: italic;
	}
</style>
