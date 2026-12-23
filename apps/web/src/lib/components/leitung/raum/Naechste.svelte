<script lang="ts">
	import Karte from './Karte.svelte';
	import TerminListe from './TerminListe.svelte';
	import { kommendeTermine, zaehler } from '#lib/demo/leitungsraum.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagPlus } from '#lib/leitung.ts';

	/*
	 * „Als Nächstes“: auf breiten Karten ein Streifen mit den nächsten sieben
	 * Tagen. Ein Tag mit Terminen lässt sich antippen, dann zeigt die Liste
	 * diesen Tag; sonst die nächsten Termine.
	 */
	let {
		heute,
		titel = 'Als Nächstes',
		anzahl = 3,
		streifen = true,
		ohne,
		onoeffnen
	}: {
		heute: string;
		titel?: string;
		anzahl?: number;
		streifen?: boolean;
		/** Termin, der schon groß gezeigt wird. */
		ohne?: string;
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();

	const alle = $derived(kommendeTermine(heute).filter((t) => t.id !== ohne));
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const lang = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
	const tage = $derived(
		Array.from({ length: 7 }, (_, i) => {
			const tag = tagPlus(heute, i);
			const d = new Date(`${tag}T12:00`);
			return {
				tag,
				kurz: wochentag.format(d).replace('.', ''),
				lang: lang.format(d),
				zahl: alle.filter((t) => t.start.startsWith(tag)).length
			};
		})
	);
	let gewaehlt = $state<string | null>(null);
	const amTag = $derived(gewaehlt ? alle.filter((t) => t.start.startsWith(gewaehlt!)) : []);
	const gezeigt = $derived((amTag.length > 0 ? amTag : alle).slice(0, anzahl));
	const mehr = $derived(amTag.length - gezeigt.length);
</script>

<Karte {titel} weg={{ text: 'Zum Kalender', pfad: '/kalender' }}>
	{#if streifen}
		<div class="streifen" role="group" aria-label="Die nächsten 7 Tage">
			{#each tage as t (t.tag)}
				<button
					type="button"
					class={['streifen-tag', { heute: t.tag === heute, voll: t.zahl > 0 }]}
					disabled={t.zahl === 0}
					aria-pressed={gewaehlt === t.tag}
					aria-label="{t.lang}: {t.zahl === 0
						? 'kein Termin'
						: mehrzahl(t.zahl, 'Termin', 'Termine')}"
					onclick={() => (gewaehlt = gewaehlt === t.tag ? null : t.tag)}
				>
					<span>{t.kurz}</span><strong>{Number(t.tag.slice(8))}</strong><i></i>
				</button>
			{/each}
		</div>
	{/if}
	{#if gezeigt.length === 0}
		<p class="nichts">Gerade ist nichts geplant.</p>
	{:else}
		<TerminListe termine={gezeigt} {heute} {onoeffnen} />
		{#if mehr > 0}<p class="nichts">Und {zaehler(mehr)} weitere, alle im Kalender.</p>{/if}
	{/if}
</Karte>

<style>
	.streifen {
		display: none;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 6px;
		margin-bottom: var(--abstand-2);
	}
	@container (min-width: 520px) {
		.streifen {
			display: grid;
		}
	}
	.streifen button {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-height: 58px;
		padding: 7px 0 6px;
		border: 0;
		border-radius: 14px;
		background: var(--hintergrund);
		color: var(--text);
		font: inherit;
		font-size: var(--text-etikett);
	}
	.streifen strong {
		font-size: 16px;
		line-height: 1.25;
	}
	.streifen i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
	}
	.streifen .voll {
		background: var(--akzent-hell);
		cursor: pointer;
	}
	.streifen .voll i {
		background: var(--akzent);
	}
	.streifen .voll:hover,
	.streifen [aria-pressed='true'] {
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	.streifen .heute {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.streifen .heute.voll i {
		background: currentColor;
	}
	.streifen .heute[aria-pressed='true'] {
		box-shadow:
			inset 0 0 0 2px var(--akzent),
			inset 0 0 0 4px var(--akzent-text);
	}
	.nichts {
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
</style>
