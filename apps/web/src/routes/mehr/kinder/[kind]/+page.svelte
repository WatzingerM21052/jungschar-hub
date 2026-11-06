<script lang="ts">
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import FamilienStammblatt from '#lib/components/meinkind/FamilienStammblatt.svelte';
	import ProtokollZeitleiste from '#lib/components/protokoll/ProtokollZeitleiste.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import { meineKinder } from '#lib/demo/familie.svelte.ts';
	import { freigegebenesKindProtokoll } from '#lib/demo/protokollAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { protokollBuendeln } from '#lib/verwaltung/protokoll.ts';
	import type { PageProps } from './$types';

	/*
	 * Stammblatt eines eigenen Kindes für die Familie (Paket 4). Kinder, die
	 * nicht zum angemeldeten Konto gehören, zeigen nur einen Hinweis. Hat die
	 * Verwaltung das Kind-Protokoll für dieses Konto freigegeben, steht darunter
	 * der Abschnitt „Protokoll“ (Paket 6), sonst nichts, auch kein Hinweis.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const kind = $derived(meineKinder().find((k) => k.id === data.kindId));
	const istEltern = $derived(demo.rolle === 'eltern');
	// Paket 6: Nur wenn die Verwaltung das Kind-Protokoll für dieses Konto freigegeben hat.
	const protokoll = $derived(kind ? freigegebenesKindProtokoll(kind.id, heute) : null);
</script>

<svelte:head>
	<title>{kind ? kind.vorname : 'Kind'} · Jungschar-Hub</title>
</svelte:head>

{#if kind}
	{#key kind.id}
		<FamilienStammblatt
			{kind}
			stichtag={heute}
			titel={istEltern ? undefined : 'Meine Daten'}
			zurueck={istEltern}
		/>
		{#if protokoll}
			<div class="protokoll">
				<Abschnitt
					id="protokoll"
					icon="clock"
					titel="Protokoll"
					zusammenfassung="{protokoll.length} {protokoll.length === 1 ? 'Eintrag' : 'Einträge'}"
				>
					<p class="erklaerung">
						Die Jungschar hat euch freigegeben, wer wann was zu {kind.vorname} gemacht hat.
					</p>
					<ProtokollZeitleiste
						zeilen={protokollBuendeln(protokoll)}
						leerText="Noch keine Einträge."
					/>
				</Abschnitt>
			</div>
		{/if}
	{/key}
{:else}
	<SeitenKopf ueber={istEltern ? 'Meine Kinder' : undefined} titel="Kind nicht sichtbar" />
	<Leer
		titel="Dieses Kind gehört nicht zu deinem Konto."
		text="Hier stehen nur die eigenen Kinder. Gehört ein Kind zu euch, kann die Gruppenleitung euch einen Einladungs-Link schicken."
	/>
{/if}

<style>
	/* Gleiche Breite wie das Stammblatt darüber, immer zum Aufklappen. */
	.protokoll {
		max-width: 1080px;
		margin-top: var(--abstand-3);
	}
	.erklaerung {
		margin: 0 0 var(--abstand-4);
		color: var(--text-leise);
	}
</style>
