<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';

	/* Eine dringende Aufgabe als gelbe Zeile; führt direkt dorthin, wo man sie erledigt. */
	let { aufgabe }: { aufgabe: EinzelAufgabe } = $props();
</script>

<a class="zeile" href={resolve(aufgabe.pfad as '/')}>
	<Icon name="circle-alert" groesse={24} />
	<span class="text">
		<strong>{aufgabe.titel}</strong><span class="unsichtbar">, dringend</span>
		<span>{aufgabe.unter}</span>
	</span>
	<Icon name="chevron-right" groesse={18} />
</a>

<style>
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		box-sizing: border-box;
		height: 100%;
		min-height: 60px;
		padding: 10px 14px;
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		text-decoration: none;
	}
	.zeile:hover {
		background: color-mix(in srgb, var(--hinweis) 35%, var(--flaeche));
	}
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
	strong,
	.text > span:last-child {
		display: block;
	}
	strong {
		font-size: var(--text-lesen);
		line-height: 1.3;
		color: var(--text);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
