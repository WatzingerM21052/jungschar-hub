<script lang="ts">
	import { kinderAnzahl } from '#lib/demo/leitungsraum.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { meineKategorie } from '#lib/demo/menue.svelte.ts';
	import { resolve } from '$app/paths';
	import Leer from '#lib/components/Leer.svelte';
	import Kulisse from '#lib/components/leitung/Kulisse.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { kinderDerGruppe, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { verwaltungAnfragenAnzahl } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { meinKonto } from '#lib/demo/meinKonto.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { offeneAnmeldungen } from '#lib/leitung.ts';
	import { minisErledigen } from '#lib/demo/minisErledigen.svelte.ts';
	import { minisStand } from '#lib/minis/leitung.ts';

	/*
	 * Kategorieübersicht „Organisation“ (Rework P3, Spez. §5): je Leitungswerkzeug
	 * eine Karte. Die Seite prüft die Rechte selbst (über `navRolle()`,
	 * `kontoSicht()` und `leitungsWerkzeuge`), nicht nur die Navigation: Ohne
	 * Werkzeug gibt es keine Karten. Die Vorschauen nutzen dieselben Zähler wie
	 * die Bereichskarten im Leitungsraum, ohne neue Fachlogik.
	 */
	const kategorie = $derived(meineKategorie('organisation'));
	const start = $derived(meinKonto().start);

	const heute = demoStichtag(tagSchluessel(new Date()));
	const vorschau = $derived.by((): Record<string, string> => {
		if (!kategorie) return {};
		// Offene Anfragen kennt bei echten Konten nur die Seite „Einladen“, also hier keine Zahl.
		if (geraet.echt) return { gruppe: mehrzahl(kinderAnzahl(), 'Kind', 'Kinder') };
		const kinder = sichtbareGruppen().reduce((s, g) => s + kinderDerGruppe(g.id).length, 0);
		// Dieselbe Zahl wie die Verwaltungskarte im Leitungsraum (Fix-Runde 1, I1).
		const anfragen = verwaltungAnfragenAnzahl(heute);
		return {
			gruppe: mehrzahl(kinder, 'Kind', 'Kinder'),
			minisplan: minisStand(minisErledigen()),
			'leitung-aktionen': `${mehrzahl(offeneAnmeldungen(alleAktionen(), heute), 'Anmeldung', 'Anmeldungen')} zu offenen Aktionen`,
			verwaltung:
				anfragen > 0
					? mehrzahl(anfragen, 'offene Anfrage', 'offene Anfragen')
					: 'Keine offenen Anfragen'
		};
	});
</script>

<svelte:head><title>Organisation · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Organisation" untertitel="Werkzeuge für die Leitung." />

{#if kategorie}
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
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
</style>
