<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	/* Stand als Icon, Farbe und Wort: grün = passt, gelb = zu tun, grau = noch nichts. */
	let { art, text }: { art: 'gut' | 'offen' | 'leer'; text: string } = $props();
</script>

<span class={['marke', art]}
	>{#if art !== 'leer'}<Icon
			name={art === 'gut' ? 'check' : 'circle-alert'}
			groesse={16}
		/>{/if}{text}</span
>

<style>
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 12px 4px 8px;
		border-radius: var(--radius-pille);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.offen {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.leer {
		padding-left: 12px;
		background: var(--hintergrund);
		color: var(--text-leise);
		font-weight: 500;
	}
</style>
