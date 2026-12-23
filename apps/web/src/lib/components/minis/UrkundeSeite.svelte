<script lang="ts">
	import { resolve } from '$app/paths';
	import Feld from '#lib/components/Feld.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Tageshimmel from '#lib/components/Tageshimmel.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Urkunde from '#lib/components/minis/Urkunde.svelte';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import { miniJahre, urkundeDaten, urkundenAnlaesse } from '#lib/demo/minisUrkunde.svelte.ts';
	import {
		JUBILAEUM_MAX,
		URKUNDE_ANLAESSE,
		URKUNDE_STILE,
		urkundeText,
		type UrkundeAnlass,
		type UrkundeStil
	} from '#lib/minis/urkunde.ts';

	/*
	 * Seite einer Urkunde (Entscheidung 28.11., Issue #146): oben Anlass,
	 * Stil (und beim Jubiläum die Jahre) wählen, darunter das Blatt; gedruckt
	 * wird nur das Blatt. `/minis/danke/[kind]` zeigt dieselbe Seite fest mit
	 * „Abschied“ (früher Dankesblatt, P9f2b §3.4).
	 */
	let {
		kindId,
		anlass: start,
		stil: startStil = 'froehlich',
		nurAbschied = false
	}: {
		kindId: string;
		anlass?: UrkundeAnlass;
		stil?: UrkundeStil;
		/** Dankesblatt-Adresse: nur der Abschied, ohne Wahl des Anlasses. */
		nurAbschied?: boolean;
	} = $props();

	const anlaesse = $derived(
		nurAbschied
			? urkundenAnlaesse(kindId).filter((a) => a === 'abschied')
			: urkundenAnlaesse(kindId)
	);
	// svelte-ignore state_referenced_locally
	let gewaehlt = $state<UrkundeAnlass | undefined>(start);
	// svelte-ignore state_referenced_locally
	let stil = $state<UrkundeStil>(startStil);
	let jahre = $state<number | null>(null);
	const anlass = $derived(gewaehlt && anlaesse.includes(gewaehlt) ? gewaehlt : anlaesse.at(-1));
	const jahreOk = $derived(
		jahre !== null && Number.isInteger(jahre) && jahre >= 1 && jahre <= JUBILAEUM_MAX
	);
	const daten = $derived(
		anlass ? urkundeDaten(kindId, anlass, jahreOk ? (jahre ?? undefined) : undefined) : null
	);
	const zurueck = $derived(darfPlanFuehren() ? '/leitung/minis?bereich=minis' : '/minis');
	const titel = $derived(daten ? urkundeText(daten, stil).titel : 'Urkunde');
	const anlassOptionen = $derived(
		URKUNDE_ANLAESSE.filter((a) => anlaesse.includes(a.wert)).map((a) => ({
			id: a.wert,
			label: a.text
		}))
	);
	const stilOptionen = URKUNDE_STILE.map((s) => ({ id: s.wert, label: s.text }));
</script>

<svelte:head>
	<title>{titel} · Jungschar-Hub</title>
</svelte:head>

<Tageshimmel />

<div class="leiste" class:ohne-blatt={!daten}>
	<RueckLink href={resolve(zurueck as '/')} text="Minis" bezeichnung="Zurück zu den Minis" />
	{#if daten}
		<Knopf variante="haupt" onclick={() => window.print()}
			><Icon name="printer" groesse={18} /> Drucken / als PDF speichern</Knopf
		>
	{/if}
</div>

{#if daten && anlass}
	<div class="wahl glas-karte">
		{#if anlassOptionen.length > 1}
			<div class="gruppe">
				<span class="wahl-titel" aria-hidden="true">Anlass</span>
				<Umschalter
					optionen={anlassOptionen}
					bind:wert={() => anlass, (w) => (gewaehlt = w)}
					bezeichnung="Anlass"
				/>
			</div>
		{/if}
		<div class="gruppe">
			<span class="wahl-titel" aria-hidden="true">Stil</span>
			<Umschalter optionen={stilOptionen} bind:wert={stil} bezeichnung="Stil" />
		</div>
		{#if anlass === 'jubilaeum'}
			<div class="gruppe jahre">
				<Feld
					id="urkunde-jahre"
					label="Jahre als Mini"
					pflicht
					hilfe="Automatisch seit der Aufnahme gezählt, änderbar."
					fehler={jahre !== null && !jahreOk ? `Bitte 1 bis ${JUBILAEUM_MAX}.` : undefined}
				>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							inputmode="numeric"
							min="1"
							max={JUBILAEUM_MAX}
							value={jahre ?? miniJahre(kindId)}
							oninput={(e) => {
								const v = e.currentTarget.valueAsNumber;
								jahre = Number.isNaN(v) ? 0 : v;
							}}
						/>
					{/snippet}
				</Feld>
			</div>
		{/if}
	</div>
	<Urkunde {daten} {stil} />
{:else}
	<SeitenKopf titel="Urkunde" />
	<Leer
		bild="wegweiser"
		titel={nurAbschied ? 'Noch keine Urkunde zum Abschied' : 'Hier gibt es keine Urkunde'}
		text={nurAbschied
			? 'Die Urkunde gibt es erst nach einem bestätigten Abschied.'
			: 'Eine Urkunde gibt es für aktive Minis und nach einem bestätigten Abschied.'}
	/>
{/if}

<style>
	/* Ohne Blatt steht der Rückweg bündig über dem Seitentitel. */
	.leiste.ohne-blatt {
		max-width: none;
	}
	.leiste,
	.wahl {
		max-width: 297mm;
		margin: 0 auto var(--abstand-4);
	}
	.leiste {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	.wahl {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-4) var(--abstand-6);
		padding: var(--abstand-4);
	}
	.gruppe {
		display: grid;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.wahl-titel {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.jahre {
		width: 11em;
	}
</style>
