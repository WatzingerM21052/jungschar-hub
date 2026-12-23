<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Knopf from './Knopf.svelte';

	/*
	 * Gesperrter Knopf (Roter-Faden-Audit 13.12.): Gesperrtes ist nie still
	 * unklickbar. Der Knopf trägt ein Schloss und einen gestrichelten Rand, bleibt aber antippbar und
	 * erklärt sich mit einem kurzen Satz, der nach oben schwebt und verblasst
	 * (Muster aus dem Abenteuer-Pass, User 12.12.). Für Screenreader steht der
	 * Grund zugleich in einer Statuszeile, der Knopf meldet `aria-disabled`.
	 */
	let {
		grund = 'Kommt mit dem Echtbetrieb',
		variante = 'neben',
		children
	}: {
		grund?: string;
		variante?: 'haupt' | 'neben' | 'leise' | 'gefahr';
		children: Snippet;
	} = $props();

	let n = $state(0);
	let sichtbar = $state(false);
	let uhr: ReturnType<typeof setTimeout> | undefined;
	function erklaeren() {
		n += 1;
		sichtbar = true;
		clearTimeout(uhr);
		uhr = setTimeout(() => (sichtbar = false), 1900);
	}
	$effect(() => () => clearTimeout(uhr));
</script>

<span class="gesperrt">
	<Knopf {variante} aria-disabled="true" onclick={erklaeren}
		><Icon name="lock" groesse={16} />{@render children()}</Knopf
	>
	<span class="unsichtbar" role="status">{sichtbar ? grund : ''}</span>
	{#key n}
		{#if sichtbar}<span class="schwebe" aria-hidden="true">{grund}</span>{/if}
	{/key}
</span>

<style>
	.gesperrt {
		position: relative;
		display: inline-flex;
	}
	/* Gesperrt, nicht kaputt (H-BER-04): Schloss und gestrichelter Rand, Schrift bleibt lesbar. */
	.gesperrt > :global(.knopf) {
		border: 1.5px dashed color-mix(in srgb, var(--text-leise) 55%, transparent);
		background: transparent;
		color: var(--text-leise);
		cursor: not-allowed;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Kurzer Hinweis schwebt vom Knopf nach oben und verblasst. */
	.schwebe {
		position: absolute;
		z-index: 5;
		left: 50%;
		top: 0;
		translate: -50% -100%;
		padding: 5px 12px;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-klein);
		font-weight: 700;
		white-space: nowrap;
		pointer-events: none;
		box-shadow: 0 6px 14px -6px rgb(0 0 0 / 0.4);
		animation: schweben 1.8s ease-out forwards;
	}
	@keyframes schweben {
		0% {
			opacity: 0;
			margin-top: 0;
		}
		12% {
			opacity: 1;
			margin-top: -8px;
		}
		60% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			margin-top: -34px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.schwebe {
			animation-name: verblassen;
		}
		@keyframes verblassen {
			0%,
			60% {
				opacity: 1;
				margin-top: -8px;
			}
			100% {
				opacity: 0;
				margin-top: -8px;
			}
		}
	}
</style>
