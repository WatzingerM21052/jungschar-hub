<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import InfosSchicken from '#lib/components/leitung/InfosSchicken.svelte';
	import RaumKlassisch from '#lib/components/leitung/raum/RaumKlassisch.svelte';
	import Materialkiste from '#lib/components/material/Materialkiste.svelte';
	import UebergabeHinweis from '#lib/components/verwaltung/UebergabeHinweis.svelte';
	import { ich, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import { kistenGruppe } from '#lib/demo/materialkiste.svelte.ts';
	import { laufendeUebergabeFuerAdmin } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { alterText } from '#lib/verwaltung/modell.ts';
	import { istVerwaltung } from '#lib/verwaltung/rechte.ts';

	/*
	 * Leitungsraum (H9, 23.12.): Die Seite trägt Kopf, Übergabe-Hinweis und
	 * Dialoge, den Inhalt zeigt die gewählte Ansicht (Design-Werkstatt).
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	// User 30.11.: „Info an die Gruppe“ als Dialog; /leitung?info öffnet ihn direkt.
	let infoOffen = $state(false);
	let kisteOffen = $state(false);
	// Termine öffnen wie im Kalender die Detailansicht.
	let detail = $state<KalenderTermin | null>(null);
	let detailOffen = $state(false);
	let gemerktAusDemo = $state(false);
	const detailAktuell = $derived(
		detail
			? (demo.termine.find((t) => t.id === detail!.id) ??
					// Gelöscht: Dialog schließen; Feiertage/Aktionen stehen nicht in demo.termine.
					(gemerktAusDemo ? null : detail))
			: null
	);
	function terminOeffnen(t: KalenderTermin) {
		detail = t;
		gemerktAusDemo = demo.termine.some((x) => x.id === t.id);
		detailOffen = true;
	}
	onMount(() => {
		if (page.url.searchParams.has('info') && !glRechtFehlt('planen')) infoOffen = true;
		if (page.url.searchParams.has('kiste') && kistenGruppe()) kisteOffen = true;
	});

	const gruppenListe = $derived(sichtbareGruppen());
	const gruppe = $derived(gruppenListe[0]);
	// Verantwortliche und Admin (Paket 5a): Datenschutz-Erklärung im ⓘ.
	const verwaltung = $derived(istVerwaltung(ich()));
	// Paket 7: Admins sehen den laufenden Antrag auf Admin-Übergabe oben.
	const uebergabeLaufend = $derived(laufendeUebergabeFuerAdmin());
</script>

<svelte:head><title>Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Leitungsraum"
	untertitel={gruppenListe.length === 1
		? `Gruppe ${gruppe.name} · ${alterText(gruppe)}`
		: gruppenListe.length === 0
			? 'Noch keine Gruppe'
			: `${gruppenListe.length} Gruppen`}
>
	<!-- Design-Runde B2 (L-09): der Datenschutz-Kasten steht im ⓘ, passend zur Rolle. -->
	{#snippet info()}
		<Erklaerung begriff={verwaltung ? 'leitungDatenschutzVerwaltung' : 'leitungDatenschutz'} />
	{/snippet}
</SeitenKopf>

{#if uebergabeLaufend}
	{#key uebergabeLaufend.id}
		<UebergabeHinweis antrag={uebergabeLaufend} stichtag={heute} />
	{/key}
{/if}

<RaumKlassisch
	{heute}
	onoeffnen={terminOeffnen}
	oninfo={() => (infoOffen = true)}
	onkiste={() => (kisteOffen = true)}
/>

<Materialkiste bind:offen={kisteOffen} />

{#if detailAktuell}
	{#key detailAktuell.id}
		<TerminDetail bind:offen={detailOffen} termin={detailAktuell} {heute} />
	{/key}
{/if}
{#if infoOffen}
	<Bestaetigung
		bind:offen={infoOffen}
		groesse="gross"
		icon="megaphone"
		titel="Info an die Gruppe"
		erklaerung="Geht immer an alle Eltern der Gruppe, nie an einzelne Kinder. Alle Leiter*innen der Gruppe sehen jede Info."
		abbrechen={false}
		bestaetigenText="Fertig"
		onbestaetigen={() => {}}
	>
		<InfosSchicken imDialog />
	</Bestaetigung>
{/if}
