<script lang="ts">
	import { resolve } from '$app/paths';
	import Anschlagbrett from '#lib/components/leitung/Anschlagbrett.svelte';
	import AufEinenBlick from './AufEinenBlick.svelte';
	import Karte from './Karte.svelte';
	import MeineKinder from './MeineKinder.svelte';
	import RaumSpalten from './RaumSpalten.svelte';
	import TerminListe from './TerminListe.svelte';
	import WerkzeugLeiste from './WerkzeugLeiste.svelte';
	import ZuerstErledigen from './ZuerstErledigen.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { kommendeTermine } from '#lib/demo/leitungsraum.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { formatUhrzeit } from '#lib/format.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';
	import { tagPlus } from '#lib/leitung.ts';

	/*
	 * Leitungsraum „Wochen-Cockpit“ (H9): die nächsten sieben Tage als Spalten,
	 * am Handy als Tagesliste, in der leere Tage nur eine schmale Zeile sind.
	 */
	let {
		heute,
		aufgaben,
		onoeffnen
	}: {
		heute: string;
		aufgaben: EinzelAufgabe[];
		onoeffnen: (t: KalenderTermin) => void;
	} = $props();

	const JE_TAG = 2;
	const alle = $derived(kommendeTermine(heute));
	const kurz = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const lang = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long' });
	const tage = $derived(
		Array.from({ length: 7 }, (_, i) => {
			const tag = tagPlus(heute, i);
			const d = new Date(`${tag}T12:00`);
			return {
				tag,
				kurz: kurz.format(d).replace('.', ''),
				lang: lang.format(d),
				termine: alle.filter((t) => t.start.startsWith(tag))
			};
		})
	);
	const danach = $derived(
		alle.filter((t) => t.start.slice(0, 10) >= tagPlus(heute, 7)).slice(0, 2)
	);
</script>

<div class="cockpit">
	<Karte titel="Deine Woche" weg={{ text: 'Ganzer Kalender', pfad: '/kalender' }}>
		<ol>
			{#each tage as t (t.tag)}
				<li class={{ heute: t.tag === heute, leer: t.termine.length === 0 }}>
					<span class="tag"
						><span class="unsichtbar">{t.lang}{t.tag === heute ? ', heute' : ''}</span><span
							aria-hidden="true"><strong>{Number(t.tag.slice(8))}</strong> {t.kurz}</span
						></span
					>
					<span class="inhalt">
						{#each t.termine.slice(0, JE_TAG) as termin (termin.id)}
							<button
								type="button"
								aria-haspopup="dialog"
								style:--ton={gruppenFarbe(termin.gruppe)}
								onclick={() => onoeffnen(termin)}
								><span>{formatUhrzeit(termin.start)}</span><strong>{termin.titel}</strong></button
							>
						{:else}<span class="frei">frei</span>{/each}
						{#if t.termine.length > JE_TAG}
							<a href={resolve('/kalender')}>+ {t.termine.length - JE_TAG} weitere</a>
						{/if}
					</span>
				</li>
			{/each}
		</ol>
	</Karte>
	<RaumSpalten>
		{#snippet links()}
			<ZuerstErledigen {aufgaben} />
			<AufEinenBlick {heute} />
			<MeineKinder {heute} />
		{/snippet}
		{#snippet rechts()}
			{#if danach.length > 0}
				<Karte titel="Danach"><TerminListe termine={danach} {heute} {onoeffnen} /></Karte>
			{/if}
			<WerkzeugLeiste />
			<Anschlagbrett {heute} />
		{/snippet}
	</RaumSpalten>
</div>

<style>
	.cockpit {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-5);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 6px;
	}
	li {
		display: flex;
		gap: var(--abstand-3);
		padding: var(--abstand-2);
		border-radius: 14px;
		background: var(--hintergrund);
	}
	li.heute {
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	li.leer {
		align-items: center;
		padding-block: 2px;
	}
	.tag {
		flex: none;
		width: 54px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.tag strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 22px;
		color: var(--text);
	}
	.inhalt {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.frei {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	button {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 44px;
		padding: 6px 10px;
		border: 0;
		border-left: 4px solid var(--ton);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text-leise);
		font: inherit;
		font-size: var(--text-etikett);
		text-align: left;
		cursor: pointer;
	}
	button:hover {
		background: var(--akzent-hell);
	}
	button strong {
		font-size: var(--text-mittel);
		line-height: 1.25;
		color: var(--text);
		overflow-wrap: anywhere;
		hyphens: auto;
	}
	.inhalt a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--akzent);
	}
	@container (min-width: 820px) {
		ol {
			grid-template-columns: repeat(7, minmax(0, 1fr));
		}
		li,
		li.leer {
			flex-direction: column;
			align-items: stretch;
			gap: var(--abstand-2);
			min-height: 150px;
			box-sizing: border-box;
			padding: var(--abstand-2);
		}
		.tag {
			width: auto;
		}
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
