<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import Angemeldet from './Angemeldet.svelte';
	import Icon from './Icon.svelte';
	import RollenSchalter from './RollenSchalter.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		eintragAktiv,
		fussNavigation,
		istAktiv,
		kategorieAktiv,
		ohneBasis,
		kontoIcon,
		pcKategorien,
		uebersichtPfade,
		type NavEintrag,
		type PcKategorie
	} from '#lib/navigation.ts';
	import {
		kategorieBetreten,
		kategorieOffen,
		kategorieUmschalten,
		leiste,
		modusSetzen
	} from '#lib/shell/leiste.svelte.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	/*
	 * PC-Seitenleiste (Rework P3, Spez. §3.2): offen (272 px) mit einklappbaren
	 * Kategorien oder kompakt (72 px) als Icon-Leiste. Im Modus „aus“ rendert
	 * AppRahmen sie gar nicht.
	 */
	const pfadOhneBasis = $derived(ohneBasis(page.url.pathname, resolve('/')));
	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (#79): So bleibt die
	// Navigation beim Wechsel zwischen Leitungsraum und „Meine Kinder“ stabil.
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const bloecke = $derived(
		pcKategorien(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []
		)
	);
	const kompakt = $derived(leiste.modus === 'kompakt');
	const startPfad = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start);

	/*
	 * Betritt man eine Kategorie, öffnet sie sich (Brief §5.2). Der Effekt hängt
	 * nur vom Pfad ab: Läse er `leiste.zu` mit, klappte jedes Zuklappen sofort
	 * wieder auf, und der Pfeil wäre ohne Wirkung.
	 */
	$effect(() => {
		const pfad = pfadOhneBasis;
		untrack(() => {
			for (const b of bloecke)
				if (b.art === 'kategorie' && kategorieAktiv(b, pfad)) kategorieBetreten(b.id);
		});
	});

	/** Kopfzeile: aktuell nur auf der Übersicht selbst, bei nur einem Punkt auf dessen Seiten. */
	const kopfAktuell = (k: PcKategorie) =>
		k.pfad === uebersichtPfade[k.id]
			? istAktiv(k.pfad, pfadOhneBasis, true)
			: k.eintraege.some((e) => eintragAktiv(e, pfadOhneBasis));
	const mehrere = (k: PcKategorie) => k.eintraege.length > 1;

	let modusKnopf = $state<HTMLButtonElement>();

	/**
	 * Konto-Icon der Icon-Leiste: zurück in den offenen Modus, Fokus auf den
	 * Modusknopf (Spez. §6). Das gilt bewusst als eigene Wahl (wie der Knopf »):
	 * Wer das Konto öffnet, will die Namen sehen, und die Leiste soll danach
	 * nicht beim nächsten Laden wieder zur Icon-Leiste werden (Review M4).
	 */
	async function kontoZeigen() {
		modusSetzen('offen');
		await tick();
		modusKnopf?.focus();
	}
</script>

{#snippet link(e: NavEintrag)}
	{@const aktiv = eintragAktiv(e, pfadOhneBasis)}
	<a
		href={resolve(e.pfad as '/')}
		class:aktiv
		class:hilfe={e.id === 'hilfe'}
		aria-current={aktiv ? 'page' : undefined}
		aria-label={kompakt ? e.label : undefined}
		title={kompakt ? e.label : undefined}
	>
		<Icon name={e.icon} groesse={20} />{#if !kompakt}{e.label}{/if}
	</a>
{/snippet}

<nav id="hauptnavigation" class="seitenleiste" class:kompakt aria-label="Hauptnavigation">
	<a
		class="marke"
		href={resolve(startPfad)}
		aria-label={kompakt ? 'Jungschar-Hub, Startseite' : undefined}
		title={kompakt ? 'Jungschar-Hub' : undefined}
	>
		<span class="logo"><img src={zeichen} alt="" width="34" height="35" /></span>
		{#if !kompakt}
			<span class="marke-text">
				<span class="name">Jungschar-Hub</span>
				<span class="ort">Hofkirchen a. d. Trattnach</span>
				<span class="wappen" aria-hidden="true"><i></i><i></i><i></i></span>
			</span>
		{/if}
	</a>

	{#if !kompakt}
		<div class="konto"><Angemeldet /><TestdatenHinweis dunkel /></div>
	{/if}

	{#each bloecke as b (b.art === 'punkt' ? b.eintrag.id : b.id)}
		{#if b.art === 'punkt'}
			{@render link(b.eintrag)}
		{:else if kompakt}
			<!-- Icon-Leiste: keine Kopfzeilen, nur eine Trennlinie vor jeder Kategorie. -->
			<hr />
			{#each b.eintraege as e (e.id)}
				{@render link(e)}
			{/each}
		{:else}
			{@const offen = !mehrere(b) || kategorieOffen(b.id)}
			{@const aktuell = kopfAktuell(b)}
			<div class="kategorie-kopf">
				<a
					href={resolve(b.pfad as '/')}
					class="kopf"
					class:aktiv={aktuell}
					class:innen={!aktuell && kategorieAktiv(b, pfadOhneBasis)}
					aria-current={aktuell ? 'page' : undefined}
				>
					<Icon name={b.icon} groesse={20} />{b.titel}
				</a>
				<!-- Bei nur einem Punkt führt der Name direkt hin, ein Pfeil hätte nichts zu klappen. -->
				{#if mehrere(b)}
					<button
						type="button"
						class="pfeil"
						aria-expanded={offen}
						aria-controls="kat-{b.id}"
						aria-label="{b.titel} {offen ? 'zuklappen' : 'aufklappen'}"
						onclick={() => kategorieUmschalten(b.id)}
					>
						<Icon name={offen ? 'chevron-down' : 'chevron-right'} groesse={18} />
					</button>
				{/if}
			</div>
			{#if mehrere(b)}
				<div id="kat-{b.id}" class="eintraege" hidden={!offen}>
					{#if offen}
						{#each b.eintraege as e (e.id)}
							{@render link(e)}
						{/each}
					{/if}
				</div>
			{/if}
		{/if}
	{/each}

	<div class="fuss">
		{#if kompakt}
			<hr />
			{#each fussNavigation as e (e.id)}
				{@render link(e)}
			{/each}
			<!-- Kontowechsel und Ausloggen stehen nur im offenen Modus (bis P4). -->
			<button
				type="button"
				aria-label="Konto und Kontowechsel"
				title="Konto und Kontowechsel"
				onclick={kontoZeigen}
			>
				<Icon name={kontoIcon} groesse={20} />
			</button>
		{:else}
			<div class="rolle"><RollenSchalter dunkel /></div>
			{#each fussNavigation as e (e.id)}
				{@render link(e)}
			{/each}
		{/if}
		<!-- Immer dasselbe Element, damit der Fokus beim Umschalten bleibt. -->
		<button
			bind:this={modusKnopf}
			type="button"
			class="modus"
			aria-label={kompakt ? 'Leiste mit Namen zeigen' : 'Als Icon-Leiste zeigen'}
			title={kompakt ? 'Leiste mit Namen zeigen' : undefined}
			onclick={() => modusSetzen(kompakt ? 'offen' : 'kompakt')}
		>
			<Icon name={kompakt ? 'chevrons-right' : 'chevrons-left'} groesse={20} />
			{#if !kompakt}<span aria-hidden="true">Icon-Leiste</span>{/if}
		</button>
	</div>
</nav>

<style>
	.seitenleiste {
		display: flex;
		flex-direction: column;
		gap: 2px;
		/* Bündig links über die volle Höhe (Spez. §1.1). */
		background: var(--navigation);
		color: var(--navigation-text);
		padding: var(--abstand-5) var(--abstand-3) var(--abstand-4);
		/* Nie höher als das Fenster: sonst wären Hilfe und Einstellungen unten nicht erreichbar. */
		height: 100vh;
		height: 100dvh;
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
		position: sticky;
		top: 0;
	}
	/*
	 * Ist die Leiste höher als das Fenster, scrollt sie in sich. Ohne
	 * `flex-shrink: 0` würde die Flexbox stattdessen die Kinder stauchen: Die
	 * Marke (`min-height: 0`) schrumpfte, und ihr zentriertes Logo ragte über
	 * den oberen Rand hinaus (Sichtfund Fix-Runde 2).
	 */
	.seitenleiste > :global(*) {
		flex-shrink: 0;
	}
	/* Icon-Leiste (72 px): alles zentriert, Klickziele 44 × 44 px. */
	.seitenleiste.kompakt {
		align-items: center;
		padding: var(--abstand-4) var(--abstand-2);
	}
	.konto {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0 var(--abstand-1) var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: rgba(255, 255, 255, 0.08);
	}
	.marke {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: 0 var(--abstand-2) var(--abstand-4);
		min-height: 0;
		border-radius: 0;
	}
	.marke:hover {
		background: none;
	}
	.kompakt .marke {
		width: auto;
		height: auto;
		padding: 0 0 var(--abstand-3);
	}
	.logo {
		width: 48px;
		height: 48px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.kompakt .logo {
		width: 44px;
		height: 44px;
	}
	.marke-text {
		display: flex;
		flex-direction: column;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-size: 22px; /* Marke, Ausnahme B1 §3 */
		line-height: 1.1;
		color: var(--akzent-text);
	}
	.ort {
		font-size: 12px;
		font-weight: 400;
	}
	.wappen {
		display: flex;
		width: 48px;
		height: 4px;
		margin-top: var(--abstand-2);
	}
	.wappen i {
		flex: 1;
	}
	.wappen i:nth-child(1) {
		background: var(--farbe-wappen-rot);
	}
	.wappen i:nth-child(2) {
		background: #ffffff;
	}
	.wappen i:nth-child(3) {
		background: var(--farbe-wappen-gruen);
	}
	a,
	button {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 0;
		border-radius: var(--radius-knopf);
		background: none;
		color: var(--navigation-text);
		font: inherit;
		font-weight: 500;
		text-decoration: none;
		cursor: pointer;
	}
	a:hover,
	button:hover {
		background: rgba(255, 255, 255, 0.08);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: -2px;
	}
	a.aktiv {
		background: var(--akzent-hell);
		color: var(--navigation);
		font-weight: 700;
	}
	a.hilfe {
		color: var(--farbe-gelb);
		font-weight: 700;
	}
	a.hilfe.aktiv {
		color: var(--navigation);
	}
	.kompakt a:not(.marke),
	.kompakt button {
		width: 44px;
		height: 44px;
		padding: 0;
		justify-content: center;
		flex-shrink: 0;
	}
	/* Kategorie-Kopfzeile: Name als Link zur Übersicht, daneben der Pfeil. */
	.kategorie-kopf {
		display: flex;
		align-items: center;
		gap: 2px;
		margin-top: var(--abstand-2);
	}
	.kopf {
		flex: 1;
		min-width: 0;
		font-weight: 700;
	}
	/* Man ist in der Kategorie, aber nicht auf ihrer Übersicht: nur leise markiert. */
	.kopf.innen {
		color: var(--akzent-text);
	}
	.pfeil {
		width: 44px;
		height: 44px;
		padding: 0;
		justify-content: center;
		flex-shrink: 0;
		color: var(--navigation-leise);
	}
	.eintraege {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-left: var(--abstand-4);
	}
	.eintraege[hidden] {
		display: none;
	}
	hr {
		width: 100%;
		margin: var(--abstand-2) 0;
		border: 0;
		border-top: 1px solid rgba(255, 255, 255, 0.15);
	}
	.rolle {
		padding: 0 var(--abstand-1) var(--abstand-3);
	}
	.fuss {
		margin-top: auto;
		padding-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.kompakt .fuss {
		align-items: center;
		width: 100%;
	}
	.modus {
		margin-top: var(--abstand-2);
		color: var(--navigation-leise);
		font-size: var(--text-klein);
	}
</style>
