<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { onMount, untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import Kulisse from '#lib/components/leitung/Kulisse.svelte';
	import { bereichBetreten, kontoSicht } from '#lib/demo/bereich.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { uebergabenPruefen } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { listenLaden } from '#lib/echt/listen.svelte.ts';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { nurMinisErlaubt, ohneBasis } from '#lib/navigation.ts';

	let { children }: { children: Snippet } = $props();

	/*
	 * Im Leitungsbereich wirkt die Leitungsrolle (GL zugleich Elternteil), vor
	 * dem ersten Rendern. Testversion: Wer den Leitungsbereich direkt aufruft,
	 * sieht ihn als Leitung (`bereichBetreten` setzt dann die Hauptrolle).
	 * Echte Gruppenleitung ohne Verwaltung bleibt im Familienbereich: Für sie gibt
	 * es hier vorerst nur ihre Gruppen (Entscheidung 0018), für
	 * Minis-Verantwortliche nur den Dienstplan (0020).
	 */
	const ohneRaum = $derived(geraet.echt && !kontoVerwaltet());
	untrack(() => ohneRaum || bereichBetreten('leitung'));
	onMount(() => {
		// Vielleicht hat inzwischen jemand anderes eine Anwesenheit eingetragen.
		if (kontoVerwaltet()) void listenLaden();
	});
	/*
	 * Paket 7: Fristen der Admin-Übergabe prüfen (verfallene Entwürfe,
	 * fällige Vollzüge). Das ist der Ersatz für einen zeitgesteuerten
	 * Systemjob (im Backend #38 ein Cronjob) und darum absichtlich ohne
	 * Rollenprüfung: Wer auch immer den Leitungsraum lädt, löst ihn aus, die
	 * Einträge stehen als „Jungschar-Hub (Frist abgelaufen)“ im Protokoll.
	 * Nur hier aufgerufen, einmal beim Laden und vor dem ersten Rendern, damit
	 * Hinweise gleich stimmen. In `untrack`, nicht in einem `$effect`: Die
	 * Funktion liest und schreibt `demo.uebergaben` und `demo.personen` und
	 * würde einen Effekt sonst immer wieder selbst auslösen.
	 */
	untrack(() => uebergabenPruefen(demoStichtag(tagSchluessel(new Date()))));

	// Wer zu einem anderen Konto wechselt, verlässt den Bereich. Nach der
	// Hauptrolle, nicht der wirkenden: Eine GL mit Eltern-Konto wechselt
	// zwischen Leitungsraum und „Meine Kinder“, ohne umgeleitet zu werden.
	$effect(() => {
		if (!ohneRaum && demo.hauptrolle !== 'leitung') goto(resolve('/'));
	});

	// Keine zweite Navigationsleiste: Der Leitungsraum führt zu den Bereichen,
	// jede Unterseite hat nur einen Weg zurück.
	const imRaum = $derived(
		ohneBasis(page.url.pathname, resolve('/')).replace(/\/$/, '') === '/leitung'
	);
	// Das Protokoll (Paket 6) hängt an der Verwaltung: Dorthin führt sein Weg zurück.
	const imProtokoll = $derived(
		ohneBasis(page.url.pathname, resolve('/')).replace(/\/$/, '') ===
			'/leitung/verwaltung/protokoll'
	);

	// Das Stammblatt zeigt selbst „← Gruppe {Name}“ (B1 §6), nicht den Weg zum Raum.
	// Ebenso der Verlauf eines Minis „← Minis verwalten“ (P9f2b §4.2) und die
	// Unterseiten der Rezepte „← Rezepte“ bzw. „← Sammlungen“ (E2c) und ein
	// einzelner Elternbrief „← Elternbriefe“ (F1) oder Elternabend „← Elternabende“.
	const imStammblatt = $derived(
		page.route.id === '/leitung/gruppe/[kind]' ||
			page.route.id === '/leitung/minis/verlauf/[kind]' ||
			page.route.id === '/leitung/rezepte/[id]' ||
			page.route.id === '/leitung/rezepte/sammlungen/[id]' ||
			page.route.id === '/leitung/elternbriefe/[id]' ||
			page.route.id === '/leitung/elternabend/[id]'
	);

	// Wem die Leitungsrolle genommen wurde (`rolleNehmen`), der steht nicht mehr
	// in `demo.personen`. Kein `$effect`-Umleiten (käme nach dem ersten Rendern
	// zu spät): Die Seiten werden gar nicht erst gezeigt (Gesamt-Review F1).
	const hatLeitungsrolle = $derived(demo.personen.some((p) => p.id === demo.ichId));
	// „Rolle nehmen“ entfernt nur die Leitungsrolle, das Eltern-Konto bleibt.
	const mitElternKonto = $derived(!!kontoSicht().elternKonto);

	// P0b: Reine Minis-Verantwortliche sehen nur den Raum und den Minis-Plan,
	// keine Gruppen, Kinderdaten, Anmeldelisten oder Verwaltung.
	const nurMinis = $derived(demo.personen.find((p) => p.id === demo.ichId)?.stufe === 'minis');
	// Feste Liste der Routen (Review Block 4 W2): Raum, Minis-Plan, Verlauf je Mini.
	const minisErlaubt = $derived(imRaum || nurMinisErlaubt(page.route.id));
</script>

{#if ohneRaum}
	{#if !imStammblatt}<RueckLink href={resolve('/')} text="Startseite" />{/if}
	{@render children()}
	<Kulisse />
{:else if hatLeitungsrolle}
	{#if imProtokoll}
		<RueckLink
			href={resolve('/leitung/verwaltung')}
			text="Verwaltung"
			bezeichnung="Zurück zur Verwaltung"
		/>
	{:else if !imRaum && !imStammblatt}
		<RueckLink
			href={resolve('/leitung')}
			text="Leitungsraum"
			bezeichnung="Zurück zum Leitungsraum"
		/>
	{/if}

	{#if nurMinis && !minisErlaubt}
		<!-- Gesamt-Review B5: Hauptüberschrift und Wegweiser-Bild. -->
		<SeitenKopf titel="Kein Zugriff" />
		<Leer
			bild="wegweiser"
			titel="Hier geht es nicht weiter"
			text="Als Minis-Verantwortliche*r siehst du hier nur den Minis-Plan."
		/>
	{:else}
		{@render children()}
	{/if}
	<Kulisse />
{:else}
	<SeitenKopf titel="Kein Zugriff" />
	<Leer
		bild="wegweiser"
		titel="Hier geht es nicht weiter"
		text="Du hast keine Leitungsrolle mehr."
	/>
	{#if mitElternKonto}
		<p class="weiter">Deine Kinder findest du weiter unter „Meine Kinder“.</p>
		<a class="zurueck" href={resolve('/mehr/kinder')}
			>Zu Meine Kinder <Icon name="chevron-right" groesse="1em" /></a
		>
	{/if}
{/if}

<style>
	.weiter {
		margin: var(--abstand-4) 0 0;
	}
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin-bottom: var(--abstand-1);
		color: var(--akzent);
		font-weight: 700;
		text-decoration: none;
	}
	.zurueck:hover {
		text-decoration: underline;
	}
</style>
