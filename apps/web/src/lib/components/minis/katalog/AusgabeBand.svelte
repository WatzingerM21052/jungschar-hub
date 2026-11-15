<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { zeitName } from '#lib/minis/kirchenjahr.ts';
	import { farbStil } from './farben.ts';
	import { ausgabeZeitraum, type RegalEintrag } from './text.ts';

	/*
	 * Kompakt-Darstellung einer Ausgabe (Rework P9c, Spez. §5): ein Farbband
	 * mit Titel und Zeitraum. Die gewählte Ausgabe ist aufgeklappt und zeigt
	 * ihre Wochen einzeilig (`children`).
	 */
	let {
		eintrag,
		offen,
		onwaehlen,
		inhaltId,
		menue,
		children
	}: {
		eintrag: RegalEintrag;
		offen: boolean;
		onwaehlen: (id: string) => void;
		inhaltId: string;
		/** Bekommt den Eintrag, z. B. für „⋯“ (nur Leitung). */
		menue?: Snippet<[RegalEintrag]>;
		children?: Snippet;
	} = $props();

	// Farbe ist nie die einzige Information: Die leitende Zeit steht als Text
	// daneben. Als Ausdruck, weil Svelte Rand-Leerraum in Elementen kürzt.
	const TRENNER = ' · ';
</script>

<li class="band-eintrag" class:offen>
	<div class="band" class:entwurf={eintrag.entwurf} style={farbStil(eintrag.zeit)}>
		<button
			type="button"
			class="kopf"
			aria-expanded={offen}
			aria-controls={inhaltId}
			onclick={() => onwaehlen(eintrag.id)}
		>
			<span class="zeichen" aria-hidden="true"
				><Icon name={offen ? 'chevron-down' : 'chevron-right'} groesse={18} /></span
			>
			<span class="text">
				<span class="titel"
					>{eintrag.titel}{#if eintrag.entwurf}<span class="marke"> · Entwurf</span>{/if}</span
				>
				<span class="wann"
					>{ausgabeZeitraum(eintrag.beginn, eintrag.ende, eintrag.wochen.length)}{TRENNER}<span
						class="zeit-name">{zeitName[eintrag.zeit]}</span
					></span
				>
			</span>
		</button>
		{#if offen && menue}<div class="menue">{@render menue(eintrag)}</div>{/if}
	</div>
	{#if offen}
		<div id={inhaltId} class="inhalt">
			{#if eintrag.gruss}<p class="gruss">{eintrag.gruss}</p>{/if}
			{@render children?.()}
		</div>
	{/if}
</li>

<style>
	.band-eintrag {
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		border: 1px solid var(--farbe-linie);
	}
	.band {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		background: linear-gradient(90deg, var(--l-flaeche), var(--l-verlauf));
		color: var(--l-text);
		border-bottom: 2px solid var(--l-rand);
		border-radius: calc(var(--radius-mittel) - 1px) calc(var(--radius-mittel) - 1px) 0 0;
	}
	.band-eintrag:not(.offen) .band {
		border-radius: calc(var(--radius-mittel) - 1px);
	}
	.band.entwurf {
		background:
			repeating-linear-gradient(
				-45deg,
				transparent 0 10px,
				color-mix(in srgb, var(--l-text) 14%, transparent) 10px 14px
			),
			linear-gradient(90deg, var(--l-flaeche), var(--l-verlauf));
	}
	.kopf {
		flex: 1;
		min-width: 0;
		min-height: 52px;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.zeichen {
		display: inline-flex;
		flex: none;
	}
	.text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--abstand-3);
		min-width: 0;
	}
	.titel {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.offen .titel {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.wann {
		font-size: var(--text-klein);
		font-weight: 600;
	}
	.menue {
		flex: none;
		margin-right: var(--abstand-1);
		background: var(--flaeche);
		border-radius: var(--radius-pille);
		color: var(--text);
	}
	.gruss {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		font-style: italic;
		border-bottom: 1px solid var(--farbe-linie);
		overflow-wrap: anywhere;
	}
	.inhalt :global(ol) {
		margin: 0;
	}
</style>
