<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Zeit } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import { motive } from './motive.ts';
	import Signet from './Signet.svelte';
	import { ausgabeJahr, ausgabeZeitraum } from './text.ts';

	/*
	 * Kopf A „Kopfband“ (User 5.12., Entwurf NGg1SZgUUqWHuLPANVHuPg): schmales
	 * Band in der Farbe der leitenden Zeit mit Motiv, Titel und einer Zeile
	 * Zeitraum + Gruß; rechts die Planwahl als Pillen (`planwahl`). Ersetzt für
	 * die Leitung Regal + Titelblatt; B/C kommen später in „Designs selbst
	 * gestalten“.
	 */
	let {
		titel,
		beginn,
		ende,
		anzahl,
		zeit,
		gruss,
		entwurf = false,
		titelId,
		planwahl
	}: {
		titel: string;
		beginn: string;
		ende: string;
		anzahl: number;
		zeit: Zeit;
		gruss?: string;
		entwurf?: boolean;
		titelId: string;
		planwahl?: Snippet;
	} = $props();

	const Motiv = $derived(motive[zeit]);
</script>

<header class="kopfband" class:entwurf style={farbStil(zeit)}>
	<div class="motiv" aria-hidden="true"><Motiv /></div>
	<div class="text">
		<div class="ueber">
			<Signet />
			<span>Minis-Plan {ausgabeJahr(beginn, ende)}</span>
			{#if entwurf}<span class="entwurf-marke">Entwurf</span>{/if}
		</div>
		<h2 class="titel" id={titelId}>{titel}</h2>
		<p class="zeile">
			<span>{ausgabeZeitraum(beginn, ende, anzahl)}</span>
			{#if gruss}<span class="gruss">{gruss}</span>{/if}
		</p>
	</div>
	{#if planwahl}<div class="planwahl">{@render planwahl()}</div>{/if}
</header>

<style>
	.kopfband {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3) var(--abstand-5);
		padding: var(--abstand-4) var(--abstand-5);
		background: linear-gradient(120deg, var(--l-flaeche), var(--l-verlauf));
		color: var(--l-text);
		border-bottom: 3px solid var(--l-rand);
	}
	.kopfband.entwurf {
		background:
			repeating-linear-gradient(
				-45deg,
				transparent 0 10px,
				color-mix(in srgb, var(--l-text) 14%, transparent) 10px 14px
			),
			linear-gradient(120deg, var(--l-flaeche), var(--l-verlauf));
	}
	.motiv {
		width: 96px;
		display: flex;
	}
	.motiv :global(svg) {
		width: 100%;
		height: auto;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.ueber {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.entwurf-marke {
		padding: 1px var(--abstand-2);
		border: 1.5px dashed currentColor;
		border-radius: var(--radius-pille);
		letter-spacing: 0;
		text-transform: none;
	}
	.titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem);
		line-height: 1.05;
		overflow-wrap: anywhere;
	}
	.zeile {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 2px var(--abstand-2);
		font-weight: 600;
		opacity: 0.95;
	}
	/* Gruß in eigener Zeile, ruhig abgesetzt wie bisher auf dem Titelblatt. */
	.gruss {
		flex-basis: 100%;
		font-style: italic;
		font-weight: 500;
	}
	.planwahl {
		min-width: 0;
		max-width: 100%;
	}
	@media (max-width: 759px) {
		.kopfband {
			grid-template-columns: minmax(0, 1fr) auto;
			padding: var(--abstand-4);
		}
		.motiv {
			grid-column: 2;
			grid-row: 1;
			width: 64px;
		}
		.text {
			grid-column: 1;
			grid-row: 1;
		}
		.planwahl {
			grid-column: 1 / -1;
		}
	}
</style>
