<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminDetail from '#lib/components/kalender/TerminDetail.svelte';
	import InfosSchicken from '#lib/components/leitung/InfosSchicken.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import RaumKlassisch from '#lib/components/leitung/raum/RaumKlassisch.svelte';
	import RaumStunde from '#lib/components/leitung/raum/RaumStunde.svelte';
	import RaumTafel from '#lib/components/leitung/raum/RaumTafel.svelte';
	import RaumUebersicht from '#lib/components/leitung/raum/RaumUebersicht.svelte';
	import RaumWoche from '#lib/components/leitung/raum/RaumWoche.svelte';
	import WerkzeugSuche from '#lib/components/leitung/raum/WerkzeugSuche.svelte';
	import Materialkiste from '#lib/components/material/Materialkiste.svelte';
	import ErsteSchritte from '#lib/components/jahreskreis/ErsteSchritte.svelte';
	import UebergabeHinweis from '#lib/components/verwaltung/UebergabeHinweis.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { uhrTageszeit } from '#lib/darstellung/uhr.svelte.ts';
	import { leitungsEinzelAufgaben } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { gruss, zaehler } from '#lib/demo/leitungsraum.svelte.ts';
	import { werkzeuge } from '#lib/demo/werkzeuge.svelte.ts';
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
	const dialogOeffnen = (d: 'info' | 'kiste') => {
		if (d === 'info') infoOffen = true;
		else kisteOffen = true;
	};
	onMount(() => {
		if (page.url.searchParams.has('info') && !glRechtFehlt('planen')) infoOffen = true;
		if (page.url.searchParams.has('kiste') && kistenGruppe()) kisteOffen = true;
	});

	const ansicht = $derived(design('leitungsraum'));
	const aufgaben = $derived(ansicht === 'klassisch' ? [] : leitungsEinzelAufgaben(heute));
	const dringend = $derived(aufgaben.filter((a) => a.dringend).length);
	const zeit = $derived(aufgaben.length - dringend);
	const vorname = $derived(ich().name.split(' ')[0]);
	const wege = $derived(new Set(werkzeuge().map((w) => w.id)));

	const gruppenListe = $derived(sichtbareGruppen());
	const gruppe = $derived(gruppenListe[0]);
	// Verantwortliche und Admin (Paket 5a): Datenschutz-Erklärung im ⓘ.
	const verwaltung = $derived(istVerwaltung(ich()));
	// Paket 7: Admins sehen den laufenden Antrag auf Admin-Übergabe oben.
	const uebergabeLaufend = $derived(laufendeUebergabeFuerAdmin());
</script>

<svelte:head><title>Leitung · Jungschar-Hub</title></svelte:head>

<!-- Design-Runde B2 (L-09): der Datenschutz-Kasten steht im ⓘ, passend zur Rolle. -->
{#snippet info()}
	<Erklaerung begriff={verwaltung ? 'leitungDatenschutzVerwaltung' : 'leitungDatenschutz'} />
{/snippet}

{#if ansicht === 'klassisch'}
	<SeitenKopf
		titel="Leitungsraum"
		untertitel={gruppenListe.length === 1
			? `Gruppe ${gruppe.name} · ${alterText(gruppe)}`
			: gruppenListe.length === 0
				? 'Noch keine Gruppe'
				: `${gruppenListe.length} Gruppen`}
		{info}
	/>
{:else}
	<div class="kopf">
		<SeitenKopf titel="Leitungsraum" {info}>
			{#snippet unter()}
				{gruss(uhrTageszeit())}, {vorname}.
				{#if aufgaben.length === 0}
					Alles ist erledigt.
				{:else if dringend > 0}
					<strong
						>{dringend === 1
							? '1 Sache ist dringend'
							: `${zaehler(dringend)} Sachen sind dringend`}</strong
					>{#if zeit > 0}, {zeit === 1 ? '1 hat' : `${zaehler(zeit)} haben`} Zeit{/if}.
				{:else}
					{zeit === 1 ? 'Eine Sache hat' : `${zaehler(zeit)} Sachen haben`} noch Zeit.
				{/if}
			{/snippet}
			{#snippet aktionen()}
				<div class="suche"><WerkzeugSuche ondialog={dialogOeffnen} /></div>
				{#if wege.has('info')}
					<div class="breit">
						<Knopf aria-haspopup="dialog" onclick={() => (infoOffen = true)}
							>Info an die Gruppe</Knopf
						>
					</div>
				{/if}
				{#if wege.has('termin-neu')}
					<a class="neu breit" href={resolve('/kalender?neu' as '/')}
						><Icon name="plus" groesse={18} /> Neuer Termin</a
					>
				{/if}
			{/snippet}
		</SeitenKopf>
	</div>
{/if}

<div class="erste"><ErsteSchritte leitung /></div>

{#if uebergabeLaufend}
	{#key uebergabeLaufend.id}
		<UebergabeHinweis antrag={uebergabeLaufend} stichtag={heute} />
	{/key}
{/if}

{#if ansicht === 'klassisch'}
	<RaumKlassisch
		{heute}
		onoeffnen={terminOeffnen}
		oninfo={() => (infoOffen = true)}
		onkiste={() => (kisteOffen = true)}
	/>
{:else if ansicht === 'stunde'}
	<RaumStunde {heute} {aufgaben} onoeffnen={terminOeffnen} oninfo={() => (infoOffen = true)} />
{:else if ansicht === 'tafel'}
	<RaumTafel {heute} {aufgaben} onoeffnen={terminOeffnen} />
{:else if ansicht === 'woche'}
	<RaumWoche {heute} {aufgaben} onoeffnen={terminOeffnen} />
{:else}
	<RaumUebersicht {heute} {aufgaben} onoeffnen={terminOeffnen} />
{/if}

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

<style>
	.erste:not(:empty) {
		max-width: 640px;
		margin-bottom: var(--abstand-4);
	}
	/* Suche und Knöpfe neben dem Titel; am Handy nur die Suche in voller Breite. */
	.kopf {
		container-type: inline-size;
	}
	.kopf :global(.aktionen) {
		flex: 1 1 260px;
		align-items: center;
		justify-content: flex-end;
	}
	.suche {
		flex: 1 1 240px;
		max-width: 420px;
	}
	.breit {
		display: none;
	}
	.neu {
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
		text-decoration: none;
	}
	.neu:hover {
		background: var(--akzent-dunkel);
	}
	@container (min-width: 760px) {
		.breit {
			display: inline-flex;
		}
	}
	@container (max-width: 759px) {
		.kopf :global(.aktionen) {
			flex-basis: 100%;
		}
		.suche {
			max-width: none;
		}
	}
</style>
