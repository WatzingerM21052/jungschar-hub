<script lang="ts">
	import { resolve } from '$app/paths';
	import Leer from '#lib/components/Leer.svelte';
	import Kulisse from '#lib/components/leitung/Kulisse.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { aktionen } from '#lib/demo/aktionen.ts';
	import { ich, kinderDerGruppe, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { verwaltungAnfragenAnzahl } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { offeneAnmeldungen, termineDerWoche, wartendeVertretungen } from '#lib/leitung.ts';
	import { pcKategorien } from '#lib/navigation.ts';
	import { alleGottesdienste, jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	/*
	 * Kategorieübersicht „Organisation“ (Rework P3, Spez. §5): je Leitungswerkzeug
	 * eine Karte. Die Seite prüft die Rechte selbst (über `navRolle()`,
	 * `kontoSicht()` und `leitungsWerkzeuge`), nicht nur die Navigation: Ohne
	 * Werkzeug gibt es keine Karten. Die Vorschauen nutzen dieselben Zähler wie
	 * die Bereichskarten im Leitungsraum, ohne neue Fachlogik.
	 */
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const kategorie = $derived(
		pcKategorien(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []
		).find((b) => b.art === 'kategorie' && b.id === 'organisation')
	);
	const start = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start);

	const heute = demoStichtag(tagSchluessel(new Date()));
	const vorschau = $derived.by((): Record<string, string> => {
		if (kategorie?.art !== 'kategorie') return {};
		const kinder = sichtbareGruppen().reduce((s, g) => s + kinderDerGruppe(g.id).length, 0);
		// Dieselbe Zahl wie die Verwaltungskarte im Leitungsraum (Fix-Runde 1, I1).
		const anfragen = verwaltungAnfragenAnzahl(heute);
		return {
			gruppe: mehrzahl(kinder, 'Kind', 'Kinder'),
			planen: `${mehrzahl(termineDerWoche(demo.termine, heute).length, 'Termin', 'Termine')} in den nächsten 7 Tagen`,
			minisplan: `${mehrzahl(wartendeVertretungen(demo.vertretungen, alleGottesdienste(), jetztLokal()).length, 'Vertretung', 'Vertretungen')} zu bestätigen`,
			'leitung-aktionen': `${mehrzahl(offeneAnmeldungen(aktionen, heute), 'Anmeldung', 'Anmeldungen')} zu offenen Aktionen`,
			verwaltung:
				anfragen > 0
					? mehrzahl(anfragen, 'offene Anfrage', 'offene Anfragen')
					: 'Keine offenen Anfragen'
		};
	});
</script>

<svelte:head><title>Organisation · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Organisation" />

{#if kategorie?.art === 'kategorie'}
	<UebersichtKarten eintraege={kategorie.eintraege} {vorschau} />
{:else}
	<Leer
		titel="Diese Übersicht ist für die Leitung."
		text="Hier stehen die Werkzeuge der Gruppenleitung."
	/>
	<a class="zurueck" href={resolve(start)}>Zur Startseite</a>
{/if}
<!-- Die Werkzeuge der Leitung stehen vor derselben Kulisse wie die Leitungsseiten. -->
<Kulisse />

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: var(--abstand-4);
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
</style>
