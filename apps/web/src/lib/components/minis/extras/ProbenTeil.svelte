<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { PROBE_WORT } from '#lib/minis/extras.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';

	/*
	 * „Proben & Mini-Stunden“ in „Meine Wochen“ (Rework P9f2a, Spez. §2.2):
	 * Etikett wie „Danach“, eine Karte mit Zeilen. Je Termin Datumsmarke,
	 * Titel, Uhrzeit · Ort und die Art als leise Marke; darunter je eigenem
	 * Kind ein Paar Umschalt-Knöpfe „Kommt“ (Haken, grün) / „Kommt nicht“
	 * (Kreuz, rot) mit `aria-pressed`, angelehnt an die Kacheln in „Wer war
	 * da?“. Ohne Antwort steht „Bitte antworten“. Kein Bild: Kein Motiv zeigt
	 * diese Lage (Designbild §9.2). Ohne Termine wird nichts gezeigt.
	 */
	let {
		proben,
		minis,
		name,
		antwort,
		fuerKind = false,
		onantwort
	}: {
		proben: readonly ProbeSicht[];
		/** Die eigenen Minis des Kontos. */
		minis: readonly string[];
		name: (id: string) => string;
		antwort: (terminId: string, miniId: string) => boolean | undefined;
		/** Eltern sprechen über ihr Kind (P9a-Fix W2): dann steht der Name dabei. */
		fuerKind?: boolean;
		onantwort: (terminId: string, miniId: string, kommt: boolean) => void;
	} = $props();

	const uid = $props.id();
	const mitName = $derived(fuerKind || minis.length > 1);

	function waehlen(terminId: string, miniId: string, kommt: boolean) {
		// Die gewählte Antwort noch einmal tippen ändert nichts.
		if (antwort(terminId, miniId) !== kommt) onantwort(terminId, miniId, kommt);
	}
</script>

{#if proben.length && minis.length}
	<section class="teil" aria-labelledby="{uid}-titel">
		<h2 class="ueberzeile" id="{uid}-titel">Proben &amp; Mini-Stunden</h2>
		<ul class="karte zeilen">
			{#each proben as p (p.termin.id)}
				{@const tag = p.termin.start.slice(0, 10)}
				<li class="probe">
					<Zeile titel={p.termin.titel} text="{uhrzeit(p.termin.start)} · {p.termin.ort}">
						{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
						{#snippet hinten()}{#if !p.termin.titel.includes(PROBE_WORT[p.art])}<span class="art"
									>{PROBE_WORT[p.art]}</span
								>{/if}{/snippet}
					</Zeile>
					<div class="antworten">
						{#if p.abgesagt}
							<MinisStatus ton="abgesagt" text="abgesagt" />
						{:else}
							{#each minis as mini (mini)}
								{@const a = antwort(p.termin.id, mini)}
								<div
									class="antwort"
									role="group"
									aria-label="{name(mini)}: kommt zur {PROBE_WORT[p.art]}?"
								>
									{#if mitName}<Namensmarke vorname={name(mini)} groesse={24} />{/if}
									<span class="paar">
										<button
											type="button"
											class="wahl kommt"
											aria-pressed={a === true}
											onclick={() => waehlen(p.termin.id, mini, true)}
											><Icon name="check" groesse={16} />Kommt</button
										>
										<button
											type="button"
											class="wahl nicht"
											aria-pressed={a === false}
											onclick={() => waehlen(p.termin.id, mini, false)}
											><Icon name="x" groesse={16} />Kommt nicht</button
										>
									</span>
									{#if a === undefined}<MinisStatus ton="wartet" text="Bitte antworten" />{/if}
								</div>
							{/each}
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	/* Wie „Danach“ auf /minis: Etikett, darunter eine Karte mit Zeilen. */
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.karte.zeilen {
		list-style: none;
		margin: 0;
		padding: var(--abstand-2);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	.probe {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding-bottom: var(--abstand-2);
		min-width: 0;
	}
	.probe + .probe {
		border-top: 1px solid var(--farbe-linie);
		padding-top: var(--abstand-1);
	}
	/* Die Art als leise Zusatzmarke (keine Statusaussage). */
	.art {
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	/* Bündig mit dem Text der Zeile (Datumsmarke 48 px + Abstände), wie die Knöpfe in der Woche. */
	.antworten {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-2) 0 calc(48px + var(--abstand-3) + var(--abstand-2));
		min-width: 0;
	}
	@media (max-width: 420px) {
		.antworten {
			padding-left: var(--abstand-2);
		}
	}
	.antwort {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		min-width: 0;
	}
	.paar {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/* Angelehnt an die Kacheln in „Wer war da?“: Rahmen, gewählt mit Farbfläche, kein `transform`. */
	.wahl {
		min-height: 44px;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.wahl:hover {
		border-color: var(--akzent);
	}
	.wahl.kommt[aria-pressed='true'] {
		background: var(--erfolg-flaeche);
		border-color: var(--erfolg);
		color: var(--erfolg);
	}
	.wahl.nicht[aria-pressed='true'] {
		background: var(--warnung-flaeche);
		border-color: var(--warnung);
		color: var(--warnung);
	}
</style>
