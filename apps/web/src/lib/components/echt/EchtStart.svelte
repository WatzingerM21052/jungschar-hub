<script lang="ts">
	import { resolve } from '$app/paths';
	import Adventkalender from '#lib/components/jahreskreis/Adventkalender.svelte';
	import ErsteSchritte from '#lib/components/jahreskreis/ErsteSchritte.svelte';
	import Jahresrueckblick from '#lib/components/jahreskreis/Jahresrueckblick.svelte';
	import Umfragen from '#lib/components/umfragen/Umfragen.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import KontoRollen from '#lib/components/konto/KontoRollen.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Schnellkacheln from '#lib/components/Schnellkacheln.svelte';
	import { schnellAn } from '#lib/darstellung/schnellzugriffe.svelte.ts';
	import { meineSchnellwege } from '#lib/demo/schnellwege.svelte.ts';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import type { MenueEintrag } from '#lib/navigation.ts';
	import { serverUngelesen } from '#lib/echt/post.svelte.ts';
	import { eigeneMinis, fuehrtMinis, minisBekannt, minisTermine } from '#lib/echt/minis.svelte.ts';
	import MinisGeladen from '#lib/components/minis/MinisGeladen.svelte';
	import { naechsteDienstwoche, wochenZeitraum } from '#lib/demo/minis.ts';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import { istAbgesagt, termineJetzt } from '#lib/demo/termineJetzt.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { inElternansicht } from '#lib/echt/elternansicht.ts';
	import { LEITUNG, rolleText } from '#lib/testraum/einladungen.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/* Startseite für echte Konten (Entscheidung 0014): was schon geht, je nach Rolle. */
	const k = $derived(kontoStand.wert);
	const leitet = $derived(!!k?.rollen.some((r) => LEITUNG.includes(r.art)));
	const verwaltet = $derived(
		!!k?.stark && k.rollen.some((r) => LEITUNG.includes(r.art) && r.art !== 'minis')
	);
	const wer = $derived(
		[
			...(k?.rollen.map((r) => rolleText(r.art, r.gruppenname)) ?? []),
			...(k?.kinder.map((x) => (x.art === 'selbst' ? 'Mitglied' : `Elternteil von ${x.vorname}`)) ??
				[])
		].join(' · ')
	);
	const ungelesen = $derived(serverUngelesen().length);
	/** Der nächste Termin, der stattfindet. */
	const termin = $derived(
		termineJetzt()
			.filter((t) => (t.ende ?? t.start) >= jetztLokal() && !t.feiertag && !istAbgesagt(t.id))
			.sort((a, b) => a.start.localeCompare(b.start))[0]
	);
	const dienstwoche = $derived(
		naechsteDienstwoche(demo.dienstwochen, eigeneMinis(), [...minisTermine()], jetztLokal())
	);
	const karten = $derived<MenueEintrag[]>([
		...(k && (k.rollen.length || k.kinder.length)
			? [
					{
						id: 'neuigkeiten',
						label: 'Neuigkeiten',
						pfad: '/neuigkeiten',
						icon: 'mail',
						hinweis: ungelesen ? `${ungelesen} noch nicht gelesen` : 'Infos und Elternbriefe'
					} as const
				]
			: []),
		...(k && (k.rollen.length || k.kinder.length)
			? [
					{
						id: 'kalender',
						label: 'Kalender',
						pfad: '/kalender',
						icon: 'calendar-days',
						hinweis: termin ? `${termin.titel}, ${formatTag(termin.start)}` : 'Alle Termine'
					} as const
				]
			: []),
		...(k?.kinder.length
			? [
					{
						id: 'infos',
						label: 'Daten und Notfallkarte',
						pfad: '/konto/kinder',
						icon: 'heart-pulse',
						hinweis: k.kinder.map((x) => x.vorname).join(', ')
					} as const,
					{
						id: 'pass',
						label: wortschatz.abenteuerPass.name,
						pfad: '/mehr/pass',
						icon: 'abzeichen',
						hinweis: 'Abzeichen für Erlebnisse'
					} as const
				]
			: []),
		...(verwaltet
			? [
					{
						id: 'gruppen',
						label: 'Gruppen und Kinder',
						pfad: '/leitung/gruppe',
						icon: 'gruppen',
						hinweis: 'Kinder, Anwesenheit, Abzeichen'
					} as const,
					{
						id: 'leitung-aktionen',
						label: 'Einladen und Anfragen',
						pfad: '/konto/einladen',
						icon: 'mail',
						hinweis: 'Eltern und Leitung einladen, Anfragen bestätigen'
					} as const
				]
			: []),
		...(eigeneMinis().length
			? [
					{
						id: 'minis',
						label: 'Minis',
						pfad: '/minis',
						icon: 'minis',
						hinweis: dienstwoche
							? `Dienstwoche ${wochenZeitraum(dienstwoche.beginn)}`
							: 'Dienstwochen und wo Minis gebraucht werden'
					} as const
				]
			: []),
		...(fuehrtMinis()
			? [
					{
						id: 'dienstplan',
						label: wortschatz.minisDienstplan.name,
						pfad: '/leitung/minis',
						icon: 'minisplan',
						hinweis: 'Plan führen, Vertretungen bestätigen'
					} as const
				]
			: []),
		...(k && (k.rollen.length || k.kinder.length)
			? [
					{
						id: 'aktionen',
						label: 'Aktionen',
						pfad: '/aktionen',
						icon: 'aktionen',
						hinweis: 'Ausflüge und Lager, an- und abmelden'
					} as const
				]
			: []),
		{
			id: 'ideen',
			label: 'Ideenkiste',
			pfad: '/spiele',
			icon: 'spiele',
			hinweis: 'Spiele, Gruppenstunden, Spielgeschichten, Rituale'
		},
		// Das eigene Konto gehört nicht zur Beispielfamilie.
		...(inElternansicht()
			? []
			: [
					{
						id: 'konto',
						label: 'Konto & Sicherheit',
						pfad: '/konto',
						icon: 'lock',
						hinweis: 'Passwort, Passkeys, deine Geräte'
					} as const
				])
	]);
</script>

<svelte:head><title>Start · Jungschar-Hub</title></svelte:head>

{#if k === undefined}
	<SeitenKopf titel="Hallo!" />
	<div role="status"><Ladegeruest /></div>
{:else if k === null}
	<SeitenKopf titel="Hallo!" />
	<div class="karte"><KontoRollen /></div>
{:else}
	<SeitenKopf titel="Hallo, {k.name.split(' ')[0]}!" untertitel={wer || undefined} />
	<div class="stapel">
		{#each k.anfragen as a (a.id)}
			<InfoBox titel="Deine Anfrage wartet"
				>{a.vorname || rolleText(a.art, '')}, {a.gruppenname}: Die Leitung muss sie noch bestätigen.</InfoBox
			>
		{/each}
		{#if leitet && !k.stark}
			<InfoBox art="fehlt" titel="Ein Schritt fehlt noch">
				{k.faktor.aktiv || k.passkeys
					? 'Deine Leitungsrechte gelten erst, wenn du dich mit Passkey oder Code einloggst.'
					: 'Deine Leitungsrechte gelten erst mit einem Passkey oder zweitem Faktor.'}
				<a href={resolve('/konto')}>Zu Konto & Sicherheit</a>
			</InfoBox>
		{/if}
		{#if !minisBekannt() && (k.kinder.length || k.rollen.some((r) => r.art === 'minis'))}
			<MinisGeladen />
		{/if}
		{#if schnellAn()}
			<nav aria-label="Schnellzugriffe">
				<Schnellkacheln wege={meineSchnellwege('familie')} />
			</nav>
		{/if}
		{#if !inElternansicht() && !(leitet && !k.stark)}
			<ErsteSchritte leitung={leitet && !k.kinder.length} />
		{/if}
		{#if k.kinder.length}
			<Umfragen nurOffene />
			<Adventkalender />
			<Jahresrueckblick ort="start" />
		{/if}
		<div class:paare={karten.length === 4}><UebersichtKarten eintraege={karten} /></div>
	</div>
{/if}

<style>
	.stapel {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	/* Vier Karten: zwei mal zwei statt drei und eine. */
	@media (min-width: 960px) {
		.paare :global(.karten) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.karte {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
</style>
