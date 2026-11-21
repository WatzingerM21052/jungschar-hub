<script lang="ts" module>
	import type { IconName } from '#lib/icons.ts';
	import type { MiniZahlen } from '#lib/demo/minisAnwesenheit.svelte.ts';

	/** Ein eigenes Kind in „Meine Minis“. */
	export type MeinMini = { id: string; name: string; zahlen?: MiniZahlen; kannNicht: number };
	/** Ein kleiner Knopf unter dem Kind, der einen Dialog öffnet. `label` ist der Name für Screenreader. */
	export type MiniChip = {
		id: string;
		icon: IconName;
		text: string;
		label: string;
		/** Öffnet einen Dialog … */
		onclick?: () => void;
		/** … oder führt als Link auf eine Unterseite (fertig aufgelöst, z. B. Verlauf). */
		href?: string;
	};
	/** Ein Eintrag im ⋯-Menü (wie `MehrMenue`). */
	export type MehrEintrag = { text: string; aktion: () => void; gefahr?: boolean };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import { mehrzahl } from '#lib/format.ts';
	import { monatJahrKurz } from '#lib/minis/leitung.ts';

	/*
	 * „Meine Minis“ auf /minis (Rework P9f2b §0b.3, ersetzt „Mehr“): je Kind
	 * eine Zeile mit Avatar, Name, „Team 1 · seit Sept. 2023 · 24 Dienste“
	 * (fehlende Teile fallen weg) und ⋯-Menü, darunter kleine Knöpfe (Chips),
	 * die Dialoge öffnen. Spätere Blöcke hängen an `chips`, `menue` und
	 * `status` an (Gewand, Abschied, Verlauf).
	 */
	let {
		minis,
		fuerKind,
		chips,
		menue,
		status
	}: {
		minis: readonly MeinMini[];
		/** Eltern bzw. mehrere Minis: Namen nennen (sonst ist es das eigene Konto). */
		fuerKind: boolean;
		chips: (m: MeinMini) => MiniChip[];
		menue: (m: MeinMini) => MehrEintrag[];
		/** Optional ein Status unter dem Kind (z. B. „hört auf“, Block 3), bündig mit den Chips. */
		status?: Snippet<[MeinMini]>;
	} = $props();

	const uid = $props.id();
	// Svelte kürzt Leerraum an Blockrändern: Trenner als Ausdruck.
	const TRENNER = ' · ';
	const zahlenText = (z: MiniZahlen | undefined) =>
		[
			z?.team ? `Team ${z.team}` : '',
			z?.seit ? `seit ${monatJahrKurz(z.seit)}` : '',
			z ? mehrzahl(z.dienste, 'Dienst', 'Dienste') : ''
		]
			.filter(Boolean)
			.join(TRENNER);
</script>

{#if minis.length}
	<section class="teil" aria-labelledby="meine-minis-{uid}">
		<!-- Offene Frage 3 (Review): beim eigenen Konto „Mein Dienst“. -->
		<h2 class="ueberzeile" id="meine-minis-{uid}">{fuerKind ? 'Meine Minis' : 'Mein Dienst'}</h2>
		<ul class="karte" aria-labelledby="meine-minis-{uid}">
			{#each minis as m (m.id)}
				{@const knoepfe = chips(m)}
				{@const text = zahlenText(m.zahlen)}
				<li class="kind">
					<div class="kopf">
						<span class="marke" aria-hidden="true"
							><Namensmarke vorname={m.name} groesse={36} mitName={false} /></span
						>
						<div class="worte">
							<h3 class="name">{m.name}</h3>
							{#if text}<p class="zahlen">{text}</p>{/if}
						</div>
						<MehrMenue bezeichnung={m.name} eintraege={menue(m)} />
					</div>
					{#if status}<div class="status">{@render status(m)}</div>{/if}
					{#if knoepfe.length}
						<ul class="chips" aria-label={fuerKind ? `Zu ${m.name}` : 'Für mich'}>
							{#each knoepfe as c (c.id)}
								<li>
									{#if c.href}
										<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
										<a class="chip" href={c.href} aria-label={c.label}
											><Icon name={c.icon} groesse={16} />{c.text}</a
										>
									{:else}
										<button type="button" class="chip" aria-label={c.label} onclick={c.onclick}
											><Icon name={c.icon} groesse={16} />{c.text}</button
										>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		min-height: 24px;
		display: flex;
		align-items: center;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.karte {
		list-style: none;
		margin: 0;
		padding: 0;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	.kind {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		min-width: 0;
	}
	.kind + .kind {
		border-top: 1px solid var(--farbe-linie);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.marke {
		display: inline-flex;
		flex: none;
	}
	.worte {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.zahlen {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	/* Status und Chips bündig mit dem Namen (Avatar 36 px + Abstand). */
	.status:not(:empty) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		padding-left: calc(36px + var(--abstand-3));
		min-width: 0;
	}
	.status:empty {
		display: none;
	}
	.chips {
		list-style: none;
		margin: 0;
		padding: 0 0 0 calc(36px + var(--abstand-3));
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid transparent;
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.chip:is(:hover, :focus-visible) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.chip :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	@media (max-width: 420px) {
		.status:not(:empty),
		.chips {
			padding-left: 0;
		}
	}
</style>
