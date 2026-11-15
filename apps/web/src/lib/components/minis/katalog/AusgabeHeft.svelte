<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Zeit } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import { motive } from './motive.ts';
	import Signet from './Signet.svelte';
	import { ausgabeZeitraum, ausgabeJahr } from './text.ts';

	/*
	 * Eine Ausgabe als Heft (Rework P9c, Spez. §5): Titelblatt in der Farbe der
	 * leitenden Zeit mit Signet, Titel, Zeitraum, Gruß und Motiv, darunter die
	 * Wochen (`children`). Auch die Vorschau „So sehen es die Familien“ im
	 * Reiter „Neu“ nutzt das Titelblatt (ohne Wochen). Der Entwurf ist
	 * schraffiert und trägt die Marke „Entwurf“.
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
		ebene = 2,
		menue,
		children
	}: {
		titel: string;
		beginn: string;
		ende: string;
		anzahl: number;
		zeit: Zeit;
		gruss?: string;
		entwurf?: boolean;
		titelId?: string;
		/** Überschriftenebene des Titels (Vorschau unter einer h2: 3). */
		ebene?: 2 | 3;
		/** Z. B. „⋯“ mit „Titel und Gruß ändern …“ (nur Leitung). */
		menue?: Snippet;
		children?: Snippet;
	} = $props();

	const Motiv = $derived(motive[zeit]);
</script>

<article class="heft" aria-labelledby={titelId}>
	<header class="titelblatt" class:entwurf style={farbStil(zeit)}>
		<div class="text">
			<div class="ueber">
				<Signet />
				<span>Minis-Plan {ausgabeJahr(beginn, ende)}</span>
				{#if entwurf}<span class="entwurf-marke">Entwurf</span>{/if}
			</div>
			<svelte:element this={`h${ebene}`} class="titel" id={titelId}>{titel}</svelte:element>
			<p class="zeitraum">{ausgabeZeitraum(beginn, ende, anzahl)}</p>
			{#if gruss}<p class="gruss">{gruss}</p>{/if}
		</div>
		<div class="motiv"><Motiv /></div>
		{#if menue}<div class="menue">{@render menue()}</div>{/if}
	</header>
	{@render children?.()}
</article>

<style>
	.heft {
		background: var(--flaeche);
		/* Kein overflow: hidden, sonst schneidet es das Menü „⋯“ ab. */
		border-radius: var(--radius-gross);
		max-width: 960px;
		min-width: 0;
	}
	.titelblatt {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-5);
		background: linear-gradient(135deg, var(--l-flaeche), var(--l-verlauf));
		color: var(--l-text);
		border-bottom: 3px solid var(--l-rand);
		border-radius: var(--radius-gross) var(--radius-gross) 0 0;
	}
	/* Ohne Wochen (Vorschau): ganz gerundet. */
	.titelblatt:last-child {
		border-radius: var(--radius-gross);
	}
	/* Entwurf: schraffiert, damit niemand ihn für veröffentlicht hält. */
	.titelblatt.entwurf {
		background:
			repeating-linear-gradient(
				-45deg,
				transparent 0 10px,
				color-mix(in srgb, var(--l-text) 14%, transparent) 10px 14px
			),
			linear-gradient(135deg, var(--l-flaeche), var(--l-verlauf));
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.ueber {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		/* Platz für „⋯“ oben rechts. */
		padding-right: 44px;
	}
	.entwurf-marke {
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		border: 1.5px dashed currentColor;
		letter-spacing: 0.04em;
	}
	.titel {
		margin: var(--abstand-1) 0 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 6vw, 34px);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.zeitraum {
		margin: 0;
		font-weight: 600;
	}
	.gruss {
		margin: var(--abstand-2) 0 0;
		padding-left: var(--abstand-3);
		border-left: 3px solid currentColor;
		font-style: italic;
		overflow-wrap: anywhere;
	}
	.motiv {
		width: 88px;
		height: 88px;
	}
	.motiv :global(svg) {
		width: 100%;
		height: 100%;
		display: block;
	}
	@media (min-width: 760px) {
		.titelblatt {
			padding: var(--abstand-5) var(--abstand-6) var(--abstand-6);
		}
		.motiv {
			width: 132px;
			height: 132px;
		}
	}
	.menue {
		position: absolute;
		top: var(--abstand-2);
		right: var(--abstand-2);
		/* Heller Grund, damit „⋯“ auf jeder Farbe lesbar bleibt. */
		background: var(--flaeche);
		border-radius: var(--radius-pille);
		color: var(--text);
	}
</style>
