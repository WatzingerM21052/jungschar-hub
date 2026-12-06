<script lang="ts">
	import { asset } from '$app/paths';
	import type { AssetPath } from '$app/types';
	import type { Snippet } from 'svelte';
	import type { IconName } from '#lib/icons.ts';
	import Icon from './Icon.svelte';

	/*
	 * Bühne (D1, Spez. §2.1): das eine, das auf einer Seite jetzt zählt
	 * (Designbild §2 „Ebenen“, §3). Petrol-helle Fläche, Kopf mit Text links
	 * und Vignette rechts, darunter Zeilen (`children`) und Knöpfe (`aktionen`).
	 *
	 * Der Titel ist eine echte Überschrift (h2 oder h3, nie h1: die Seite hat
	 * ihren SeitenKopf). Keine Live-Region: Die Bühne ist ein benannter
	 * Abschnitt, kein Status. Kein Schatten, kein `transform`.
	 *
	 * D3 (Spez. §3.1): Ton `hervor` für „läuft gerade“ (E-P9e-1): gelbe
	 * Hinweis-Fläche mit 2 px Petrol-Rand. Überzeile und Text sagen dasselbe
	 * wie die Farbe, die Farbe allein trägt nie die Aussage.
	 *
	 * `ueberIcon` (Designbild §9.2): Status trägt immer Farbe + Icon + Wort,
	 * darum kann die Überzeile ein Icon vor dem Text haben (Dekoration, das
	 * Wort trägt die Aussage).
	 */
	let {
		ueber,
		ueberIcon,
		titel,
		text,
		bild,
		bildGroesse = 'normal',
		ueberschrift = 'h2',
		ton = 'standard',
		children,
		aktionen
	}: {
		/** Überzeile, gesperrt in Großbuchstaben. */
		ueber?: string;
		/** Icon vor der Überzeile, nur zusammen mit `ueber`. */
		ueberIcon?: IconName;
		titel: string;
		text?: string;
		/** Vignette über `asset()`, bis D2 die Bilder aus `lib/bilder.ts`. Dekoration. */
		bild?: AssetPath;
		bildGroesse?: 'normal' | 'klein';
		ueberschrift?: 'h2' | 'h3';
		ton?: 'standard' | 'hervor';
		children?: Snippet;
		aktionen?: Snippet;
	} = $props();

	const uid = $props.id();
	const titelId = `buehne-${uid}`;
</script>

<section class={['buehne', 'theme-karte', ton === 'hervor' && 'hervor']} aria-labelledby={titelId}>
	<div class="kopf">
		<div class="worte">
			{#if ueber}<p class="ueber">
					{#if ueberIcon}<span class="ueber-icon" aria-hidden="true"
							><Icon name={ueberIcon} groesse={16} /></span
						>{/if}{ueber}
				</p>{/if}
			<svelte:element this={ueberschrift} id={titelId} class="titel">{titel}</svelte:element>
			{#if text}<p class="text">{text}</p>{/if}
		</div>
		{#if bild}
			<img class={['vignette', bildGroesse]} src={asset(bild)} alt="" />
		{/if}
	</div>
	{#if children}<div class="inhalt">{@render children()}</div>{/if}
	{#if aktionen}<div class="aktionen">{@render aktionen()}</div>{/if}
</section>

<style>
	.buehne {
		background: var(--akzent-hell);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	/* Hervorgehoben (läuft gerade): gelbe Fläche, kräftiger Rand; der Rand frisst nichts vom Innenabstand. */
	.buehne.hervor {
		background: var(--hinweis-flaeche);
		border: 2px solid var(--akzent);
		padding: calc(var(--abstand-4) - 2px);
	}
	.kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	.worte {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.ueber {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent-dunkel);
	}
	.ueber-icon {
		display: inline-flex;
		flex: none;
	}
	.titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 26px;
		line-height: 1.1;
	}
	.text {
		margin: 0;
		font-size: 15px;
		color: var(--akzent-dunkel);
	}
	.vignette {
		flex: 0 0 auto;
		width: 96px;
		height: 96px;
		object-fit: contain;
		display: block;
	}
	.vignette.klein {
		width: 64px;
		height: 64px;
	}
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	@media (min-width: 960px) {
		.buehne {
			padding: 24px;
		}
		.buehne.hervor {
			padding: 22px;
		}
		.titel {
			font-size: 30px;
		}
		.vignette {
			width: 128px;
			height: 128px;
		}
	}
</style>
