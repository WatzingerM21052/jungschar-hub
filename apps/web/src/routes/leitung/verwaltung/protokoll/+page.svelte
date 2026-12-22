<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KindProtokollKopf from '#lib/components/protokoll/KindProtokollKopf.svelte';
	import ProtokollArchiv from '#lib/components/protokoll/ProtokollArchiv.svelte';
	import ProtokollFilter from '#lib/components/protokoll/ProtokollFilter.svelte';
	import ProtokollZeitleiste from '#lib/components/protokoll/ProtokollZeitleiste.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import {
		alleProtokollEintraege,
		kindProtokoll,
		protokollAngesehen,
		protokollAnsicht
	} from '#lib/demo/protokollAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import {
		istHeikel,
		protokollBuendeln,
		type ProtokollFilter as Filter
	} from '#lib/verwaltung/protokoll.ts';
	import { istAdmin, istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Protokoll (Paket 6, Spez. §6): wer hat wann was bei wem gemacht, als
	 * Zeitleiste. Nur für Verantwortliche und Admin. Mit Kind-Filter steht oben
	 * das Kind-Protokoll (alles zum Kind, auch aus dem Archiv, Freigabe, PDF).
	 * Den Archiv-Teil sieht nur der Admin. Die Filter stehen in der URL
	 * (`?kind=…&person=…&gruppe=…&zeitraum=…&heikel=1`), damit der Link aus dem
	 * Stammblatt passt. Gelesen wird die URL nur einmal beim Öffnen. Der Weg
	 * zurück zur Verwaltung steht im Layout des Leitungsraums.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const darf = $derived(demo.rolle === 'leitung' && istVerwaltung(ich()));
	const admin = $derived(istAdmin(ich()));

	const zeitraeume: Filter['zeitraum'][] = ['woche', 'monat', 'jahr'];
	const url = page.url.searchParams;
	const ausUrlZeitraum = url.get('zeitraum') as Filter['zeitraum'];
	// Nur ein Kind, das es in der Auswahl gibt (aktuell oder als Schnappschuss
	// im Protokoll): Eine erfundene ID im Link wird ignoriert und nie protokolliert.
	const ausUrlKind = url.get('kind') ?? '';
	const kindBekannt = (id: string) =>
		demo.kinder.some((k) => k.id === id) || alleProtokollEintraege().some((e) => e.kindId === id);
	let kindId = $state(ausUrlKind && kindBekannt(ausUrlKind) ? ausUrlKind : '');
	let personId = $state(url.get('person') ?? '');
	let gruppeId = $state(url.get('gruppe') ?? '');
	// Standard „1 Jahr“: Mit festen Startdaten wären 7 oder 30 Tage je nach Datum leer.
	let zeitraum = $state<Filter['zeitraum']>(
		zeitraeume.includes(ausUrlZeitraum) ? ausUrlZeitraum : 'jahr'
	);
	let nurHeikle = $state(url.get('heikel') === '1');

	/*
	 * „Einmal pro Besuch“ (Kette 14): Beim Öffnen ein Eintrag (mit Kind, wenn
	 * der Link schon eins mitbringt), danach nur, wenn ein anderes Kind gewählt
	 * wird. Der Effekt hängt nur an `kindId` und `darf`; das Protokollieren
	 * läuft in `untrack`, sonst würde der neue Eintrag ihn selbst wieder
	 * auslösen. Zeitraum, „nur heikle“, Person und Gruppe erzeugen nie einen
	 * Eintrag, ebenso nicht das Zurückstellen auf „Alle Kinder“.
	 */
	let erstesMal = true;
	let zuletztKind = '';
	$effect(() => {
		const id = kindId;
		// Mitgelesen, damit „einmal beim Öffnen“ erst zählt, wenn man sehen darf
		// (z. B. Rolle wechselt während die Seite offen ist). Ein Rollenwechsel
		// bei schon gezähltem Kind erzeugt keinen zweiten Eintrag.
		const sichtbar = darf;
		untrack(() => {
			if (!sichtbar) return;
			if (erstesMal) {
				erstesMal = false;
				zuletztKind = id;
				protokollAngesehen(id || undefined);
			} else if (id && id !== zuletztKind) {
				zuletztKind = id;
				protokollAngesehen(id);
			} else if (!id) {
				zuletztKind = '';
			}
		});
	});

	// Filter in die URL schreiben (ohne Navigation), damit Neuladen und Teilen passen.
	// Verglichen wird mit dem zuletzt selbst geschriebenen Stand, nicht mit
	// `page.url`, das nach einem Shallow-`goto` nicht verlässlich aktuell ist.
	let geschrieben = page.url.search.slice(1);
	$effect(() => {
		const teile = [
			kindId && `kind=${encodeURIComponent(kindId)}`,
			personId && `person=${encodeURIComponent(personId)}`,
			gruppeId && `gruppe=${encodeURIComponent(gruppeId)}`,
			zeitraum !== 'jahr' && `zeitraum=${zeitraum}`,
			nurHeikle && 'heikel=1'
		].filter(Boolean);
		const suche = teile.join('&');
		untrack(() => {
			if (suche === geschrieben) return;
			geschrieben = suche;
			const ziel = `/leitung/verwaltung/protokoll${suche ? `?${suche}` : ''}${page.url.hash}`;
			try {
				goto(resolve(ziel as '/leitung/verwaltung/protokoll'), {
					replace: true,
					shallow: true
				}).catch(() => {});
			} catch {
				// Ohne Router (z. B. im Komponententest) bleibt die URL einfach, wie sie ist.
			}
		});
	});

	/* Auswahl-Listen: alle Personen und Kinder, die im Protokoll vorkommen, und alle Gruppen. */
	type Option = { id: string; name: string };
	const eintraege = $derived(darf ? alleProtokollEintraege() : []);
	/** Erste Nennung gewinnt (aktuelle Namen zuerst, dann Schnappschüsse), nach Name sortiert. */
	function optionen(paare: [string, string][]): Option[] {
		const liste: Option[] = [];
		for (const [id, name] of paare) if (!liste.some((o) => o.id === id)) liste.push({ id, name });
		return liste.sort((a, b) => a.name.localeCompare(b.name, 'de'));
	}
	const personen = $derived(optionen(eintraege.map((e) => [e.wer, e.werName])));
	const kinder = $derived(
		optionen([
			...demo.kinder.map((k): [string, string] => [k.id, `${k.vorname} ${k.nachname}`]),
			...eintraege.flatMap((e): [string, string][] =>
				e.kindId ? [[e.kindId, e.kindName ?? e.kindId]] : []
			)
		])
	);
	const gruppen = $derived(
		optionen([
			...demo.gruppen.map((g): [string, string] => [g.id, g.name]),
			...eintraege.flatMap((e): [string, string][] => [
				...(e.gruppeId ? [[e.gruppeId, e.gruppeName ?? e.gruppeId] as [string, string]] : []),
				...(e.gruppeIds ?? []).map((id, i): [string, string] => [id, e.gruppenNamen?.[i] ?? id])
			])
		])
	);
	const kindName = $derived(kinder.find((k) => k.id === kindId)?.name ?? kindId);

	/*
	 * Ohne Kind: die Live-Zeilen im Zeitraum. Mit Kind: alle Einträge zum Kind
	 * (auch Archiv, ohne Zeitraum), Person, Gruppe und „nur heikle“ gelten weiter.
	 */
	const zeilen = $derived.by(() => {
		if (!darf) return [];
		if (!kindId) {
			return (
				protokollAnsicht(
					{
						zeitraum,
						nurHeikle,
						personId: personId || undefined,
						gruppeId: gruppeId || undefined
					},
					heute
				) ?? []
			);
		}
		const alle = kindProtokoll(kindId) ?? [];
		return protokollBuendeln(
			alle
				.filter((e) => !personId || e.wer === personId)
				.filter((e) => !gruppeId || e.gruppeIds?.includes(gruppeId) || e.gruppeId === gruppeId)
				.filter((e) => !nurHeikle || istHeikel(e.aktion))
		);
	});
	const vorname = $derived(
		demo.kinder.find((k) => k.id === kindId)?.vorname ?? kindName.split(' ')[0]
	);
</script>

<svelte:head><title>Protokoll · Verwaltung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Protokoll"
	untertitel="Wer hat wann was bei wem gemacht. Inhalte stehen hier nie."
/>

{#if !darf}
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
			{gruppen}
		/>

		{#if kindId}
			{#key kindId}
				<KindProtokollKopf {kindId} {kindName} stichtag={heute} />
			{/key}
		{/if}

		<section class="verlauf" aria-label="Verlauf">
			{#if !kindId}<h2 class="unsichtbar">Einträge</h2>{/if}
			<ProtokollZeitleiste
				{zeilen}
				stichtag={kindId ? heute : undefined}
				leerText={kindId ? `Keine Einträge zu ${vorname}.` : undefined}
			/>
		</section>

		{#if admin}
			<ProtokollArchiv stichtag={heute} />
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
	@media (max-width: 480px) {
		.verlauf {
			padding: var(--abstand-4) var(--abstand-3) var(--abstand-2);
		}
	}
</style>
