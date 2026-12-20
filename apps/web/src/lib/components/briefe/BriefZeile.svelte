<!--
	Ein Elternbrief in der Liste (Block F1): Bild der Vorlage, Betreff,
	Empfänger und Stand. Verschickte zeigen, wie viele Familien gelesen haben
	(Ring plus Zahl, nie nur Farbe). Die ganze Zeile ist der Link; das ⋯ ist
	ein eigener Knopf daneben.
-->
<script lang="ts">
	import { asset } from '$app/paths';
	import GruppenPunkt from '../GruppenPunkt.svelte';
	import Icon from '../Icon.svelte';
	import MehrMenue from '../MehrMenue.svelte';
	import type { IconName } from '../../icons';
	import type { Elternbrief } from '../../elternbriefe/modell';
	import { VORLAGEN } from '../../elternbriefe/modell';

	let {
		brief,
		titel,
		empfaenger,
		gruppen,
		stand,
		zeile,
		lesestand,
		href,
		onoeffnen,
		aktionen = []
	}: {
		brief: Elternbrief;
		/** Betreff mit gefüllten Platzhaltern. */
		titel: string;
		/** „an die Füchse“ */
		empfaenger: string;
		/** Gruppen-IDs für die Farbpunkte. */
		gruppen: string[];
		stand: 'entwurf' | 'verschickt' | 'zurueckgezogen';
		/** „von Katrin · 17. Dez.“ */
		zeile: string;
		lesestand?: { gelesen: number; gesamt: number };
		href?: string;
		onoeffnen?: () => void;
		aktionen?: { text: string; aktion: () => void; gefahr?: boolean; icon?: IconName }[];
	} = $props();

	const STAND: Record<typeof stand, { text: string; icon: IconName }> = {
		entwurf: { text: 'Entwurf', icon: 'pen-line' },
		verschickt: { text: 'Verschickt', icon: 'send' },
		zurueckgezogen: { text: 'Zurückgezogen', icon: 'history' }
	};
	const anteil = $derived(lesestand && lesestand.gesamt ? lesestand.gelesen / lesestand.gesamt : 0);
	// Ring: Umfang 2·π·15 ≈ 94,2
	const UMFANG = 94.25;
</script>

{#snippet innen()}
	<span class="bild"
		><img src={asset(`bilder/briefe/${brief.vorlage}.svg`)} alt="" width="320" height="200" /></span
	>
	<span class="text">
		<span class="titel">{titel}</span>
		<span class="meta">
			<span class="stand stand-{stand}"
				><Icon name={STAND[stand].icon} groesse={13} /> {STAND[stand].text}</span
			>
			<span class="an">
				<span class="punkte" aria-hidden="true">
					{#each gruppen.slice(0, 4) as g (g)}<GruppenPunkt gruppe={g} groesse={7} />{/each}
				</span>
				{empfaenger}
			</span>
		</span>
		<span class="zeile">{VORLAGEN[brief.vorlage].name} · {zeile}</span>
	</span>
	{#if lesestand}
		<span
			class="lesestand"
			title="{lesestand.gelesen} von {lesestand.gesamt} Familien haben gelesen"
		>
			<svg viewBox="0 0 36 36" width="38" height="38" aria-hidden="true">
				<circle class="ring-grund" cx="18" cy="18" r="15" />
				<circle
					class="ring"
					class:voll={lesestand.gesamt > 0 && lesestand.gelesen >= lesestand.gesamt}
					cx="18"
					cy="18"
					r="15"
					stroke-dasharray="{(anteil * UMFANG).toFixed(2)} {UMFANG}"
				/>
			</svg>
			<span class="zahl">{`${lesestand.gelesen} von ${lesestand.gesamt} gelesen`}</span>
		</span>
	{/if}
{/snippet}

<article class={['brief', `ist-${stand}`]}>
	{#if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
		<a class="link" {href}>{@render innen()}</a>
	{:else}
		<button type="button" class="link" onclick={onoeffnen}>{@render innen()}</button>
	{/if}
	{#if aktionen.length}
		<span class="mehr"><MehrMenue bezeichnung={titel} eintraege={aktionen} /></span>
	{/if}
</article>

<style>
	.brief {
		position: relative;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.brief:hover {
		border-color: color-mix(in srgb, var(--akzent) 40%, var(--farbe-linie));
		box-shadow: var(--schatten-schwebend, 0 4px 14px rgb(0 0 0 / 0.08));
	}
	.link {
		display: grid;
		grid-template-columns: 112px 1fr auto;
		align-items: center;
		gap: 14px;
		width: 100%;
		margin: 0;
		padding: 10px 52px 10px 10px;
		border: 0;
		border-radius: inherit;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
	}
	.link:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.bild {
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		border-radius: calc(var(--radius-mittel) - 4px);
		background: var(--flaeche-zart);
	}
	.bild img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.ist-zurueckgezogen .bild img {
		filter: grayscale(0.7);
		opacity: 0.75;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.titel {
		font-weight: 700;
		font-size: 1.02rem;
		line-height: 1.3;
		color: var(--text-stark, var(--text));
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		font-size: 0.85rem;
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 8px 1px 6px;
		border-radius: var(--radius-pille);
		font-size: 0.78rem;
		font-weight: 700;
	}
	.stand-entwurf {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.stand-verschickt {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.stand-zurueckgezogen {
		background: var(--flaeche-zart);
		color: var(--text-leise);
	}
	.an {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--text-leise);
	}
	.punkte {
		display: inline-flex;
		gap: 2px;
	}
	.zeile {
		font-size: 0.8rem;
		color: var(--text-leise);
	}
	.lesestand {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.85rem;
		white-space: nowrap;
	}
	.ring-grund {
		fill: none;
		stroke: var(--farbe-linie);
		stroke-width: 4;
	}
	.ring {
		fill: none;
		stroke: var(--akzent);
		stroke-width: 4;
		stroke-linecap: round;
		transform: rotate(-90deg);
		transform-origin: 18px 18px;
	}
	.ring.voll {
		stroke: var(--erfolg);
	}
	.zahl {
		color: var(--text-leise);
	}
	.mehr {
		position: absolute;
		top: 50%;
		right: 8px;
		transform: translateY(-50%);
	}

	@media (max-width: 560px) {
		.link {
			grid-template-columns: 84px 1fr;
			gap: 10px;
			padding-right: 44px;
		}
		.lesestand {
			grid-column: 2;
		}
		.lesestand svg {
			width: 26px;
			height: 26px;
		}
		.mehr {
			top: 8px;
			transform: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.brief {
			transition: none;
		}
	}
</style>
