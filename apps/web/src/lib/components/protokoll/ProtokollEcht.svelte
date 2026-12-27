<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { gruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { absageText, name } from '#lib/testraum/kinder.ts';
	import { alsEintrag, protokollHolen, type Marke } from '#lib/testraum/protokoll.ts';
	import type { ProtokollEintrag } from '#lib/verwaltung/modell.ts';
	import { protokollBuendeln } from '#lib/verwaltung/protokoll.ts';
	import { filterAusUrl, filterInUrl } from './filterInUrl.svelte.ts';
	import ProtokollFilter from './ProtokollFilter.svelte';
	import ProtokollZeitleiste from './ProtokollZeitleiste.svelte';

	/*
	 * Protokoll für echte Konten (Entscheidung 0027): dieselbe Zeitleiste und
	 * dieselben Filter wie in der Testversion, gefiltert wird am Server. Freigabe
	 * für die Familie, PDF und Archiv-Datei gibt es dort noch nicht.
	 */
	const start = filterAusUrl();
	let kindId = $state(start.kindId);
	let personId = $state(start.personId);
	let gruppeId = $state(start.gruppeId);
	let zeitraum = $state(start.zeitraum);
	let nurHeikle = $state(start.nurHeikle);
	filterInUrl(() => ({ kindId, personId, gruppeId, zeitraum, nurHeikle }));

	const b = gruppenBestand();
	onMount(() => void b.laden());

	let eintraege = $state.raw<ProtokollEintrag[]>();
	let personen = $state.raw<{ id: string; name: string }[]>([]);
	let weiter = $state.raw<Marke | null>(null);
	let absage = $state('');
	let kein = $state(false);
	let holt = $state(false);

	const titel = {
		aktion: (id: string) => demo.aktionen.find((a) => a.id === id)?.titel,
		abzeichen: (id: string) =>
			demo.abzeichenKatalog.find((a) => a.id === id)?.titel.replaceAll('\u00ad', '')
	};
	/** Nur die jüngste Anfrage zählt, sonst stünden nach schnellem Umschalten die falschen Zeilen da. */
	let anfrage = 0;
	async function laden(nach?: Marke) {
		const diese = ++anfrage;
		holt = true;
		// Neuer Filter: Zeilen des alten dürfen nicht unter der neuen Überschrift stehen.
		if (!nach) {
			eintraege = undefined;
			weiter = null;
		}
		const e = await protokollHolen({
			kind: kindId,
			person: personId,
			gruppe: gruppeId,
			zeitraum,
			heikel: nurHeikle,
			nach
		});
		if (diese !== anfrage) return;
		holt = false;
		// Ein Kind, das es nicht gibt (alter Link), wird ignoriert wie in der Testversion.
		if (e.art === 'nicht-gefunden' && kindId) {
			kindId = '';
			return;
		}
		kein = e.art === 'nicht-gefunden';
		absage = kein ? '' : (absageText(e) ?? '');
		if (e.art !== 'ok') return;
		const neu = e.daten.eintraege.map((s) => alsEintrag(s, titel));
		eintraege = nach ? [...(eintraege ?? []), ...neu] : neu;
		({ personen, weiter } = e.daten);
	}
	$effect(() => {
		void [kindId, personId, gruppeId, zeitraum, nurHeikle];
		untrack(() => void laden());
	});

	const zeilen = $derived(protokollBuendeln(eintraege ?? []));
	const kinder = $derived(
		(b.daten?.kinder ?? [])
			.filter((k) => k.leitung)
			.map((k) => ({ id: k.id, name: name(k) }))
			.sort((x, y) => x.name.localeCompare(y.name, 'de'))
	);
	const kindName = $derived(kinder.find((k) => k.id === kindId)?.name ?? '');
</script>

<svelte:head><title>Protokoll · Verwaltung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Protokoll"
	untertitel="Wer hat wann was bei wem gemacht. Inhalte stehen hier nie."
/>

{#if kein}
	<Leer
		bild="wegweiser"
		titel="Kein Zugriff"
		text="Diesen Bereich sehen nur Jungschar-Verantwortliche und Admin."
	/>
{:else}
	<div class="seite">
		<ProtokollFilter
			bind:personId
			bind:kindId
			bind:gruppeId
			bind:zeitraum
			bind:nurHeikle
			{personen}
			{kinder}
			gruppen={b.gruppen}
		/>

		{#if absage && !eintraege}
			<Leer titel="Gerade nicht erreichbar" text={absage}>
				{#snippet aktion()}
					<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
				{/snippet}
			</Leer>
		{:else if !eintraege}
			<Ladegeruest karten={2} />
		{:else}
			<section class="verlauf" aria-label="Verlauf" aria-busy={holt}>
				<h2 class:unsichtbar={!kindId}>
					{kindId ? `Protokoll${kindName ? ` von ${kindName}` : ''}` : 'Einträge'}
				</h2>
				{#if kindId}<p class="alles">
						Alle gespeicherten Einträge, nicht nur aus dem letzten Jahr.
					</p>{/if}
				<!-- Geblättert wird am Server, darum hier alles Geladene auf einmal. -->
				<ProtokollZeitleiste
					{zeilen}
					proSeite={Number.MAX_SAFE_INTEGER}
					stichtag={kindId ? tagSchluessel(new Date()) : undefined}
					leerText={kindId ? 'Keine Einträge zu diesem Kind.' : undefined}
				/>
				{#if absage}<p class="absage" role="alert">{absage}</p>{/if}
				{#if weiter}
					<div class="mehr">
						<Knopf disabled={holt} onclick={() => weiter && void laden(weiter)}
							>Ältere Einträge zeigen</Knopf
						>
					</div>
				{/if}
			</section>
		{/if}
	</div>
{/if}

<style>
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.seite {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		max-width: 860px;
	}
	.verlauf {
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2 {
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-gross);
	}
	.alles {
		margin: 0 0 var(--abstand-3);
		color: var(--text-leise);
	}
	.mehr {
		display: flex;
		justify-content: center;
		padding: var(--abstand-3) 0;
	}
	.absage {
		margin: var(--abstand-3) 0 0;
		color: var(--warnung);
	}
	@media (max-width: 480px) {
		.verlauf {
			padding: var(--abstand-4) var(--abstand-3) var(--abstand-2);
		}
	}
</style>
