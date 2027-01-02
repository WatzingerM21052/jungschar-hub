<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Anleitung (Rework P4, Spez. §5; Design-Runde 13.12.): oben Reiter je
	 * Kontoart, die eigene ist gewählt. Jeder Schritt hat einen kleinen
	 * Lageplan (PC bzw. Handy, je nach Bildschirm), auf dem die Stelle
	 * leuchtet, und für die eigene Kontoart einen Link dorthin. Beschrieben
	 * wird nur, was es gibt.
	 */
	type Art = 'eltern' | 'jugend' | 'mitglied' | 'leitung';

	/** Stelle im Lageplan: Platz in der Seitenleiste (PC) bzw. unteren Leiste (Handy) oder das Profilbild. */
	type Stelle = number | 'profil';
	type Wo = {
		icon: IconName;
		label: string;
		pfad: '/' | '/kalender' | '/aktivitaeten' | '/mehr' | '/profil' | '/leitung' | '/organisation';
		pc: Stelle;
		handy: Stelle;
		/** Am Handy über „Menü“ erreichbar statt direkt in der Leiste. */
		imMenue?: boolean;
	};
	// Plätze wie in der App: PC-Seitenleiste von oben, Handy-Leiste von links (3 = „Menü“).
	const START: Wo = { icon: 'start', label: wortschatz.start.name, pfad: '/', pc: 0, handy: 0 };
	const KALENDER: Wo = { icon: 'kalender', label: 'Kalender', pfad: '/kalender', pc: 1, handy: 1 };
	const AKTIV: Wo = {
		icon: 'aktivitaeten',
		label: 'Aktivitäten',
		pfad: '/aktivitaeten',
		pc: 2,
		handy: 2
	};
	const BEREICH: Wo = {
		icon: 'person',
		label: 'Mein Bereich',
		pfad: '/mehr',
		pc: 3,
		handy: 3,
		imMenue: true
	};
	const PROFIL: Wo = {
		icon: 'circle-user',
		label: 'Profilbild',
		pfad: '/profil',
		pc: 'profil',
		handy: 'profil'
	};
	const L_RAUM: Wo = { icon: 'leitung', label: 'Leitungsraum', pfad: '/leitung', pc: 0, handy: 0 };
	const L_ORGA: Wo = {
		icon: 'organisation',
		label: 'Organisation',
		pfad: '/organisation',
		pc: 1,
		handy: 3,
		imMenue: true
	};
	const L_KALENDER: Wo = { ...KALENDER, pc: 2 };
	const L_BEREICH: Wo = { ...BEREICH, pc: 4 };

	type Schritt = { wo: Wo; titel: string; text: string };
	type Kapitel = { art: Art; reiter: string; titel: string; icon: IconName; schritte: Schritt[] };

	const profilText =
		'Rechts oben öffnet dein Profilbild das Profilmenü mit Profil, Einstellungen, Hilfe & Kinderschutz und Ausloggen. In den Einstellungen kannst du dir unter „Listen und Seiten“ eigene Schnellzugriffe aussuchen, und unter „App und Gerät“ steht, was neu ist.';

	const kapitel: Kapitel[] = [
		{
			art: 'eltern',
			reiter: 'Eltern',
			titel: 'Für Eltern',
			icon: 'users-round',
			schritte: [
				{
					wo: START,
					titel: 'Was als Nächstes ansteht',
					text: `Auf „${wortschatz.start.name}“ siehst du, was als Nächstes ansteht und was du erledigen sollst. Umfragen der Leitung beantwortest du dort mit einem Tipp.`
				},
				{
					wo: KALENDER,
					titel: 'Alle Termine',
					text: 'Der Kalender zeigt die Termine der Gruppen deiner Kinder. Du kannst nach einem Kind filtern und ihn in deinen Handy-Kalender holen.'
				},
				{
					wo: AKTIV,
					titel: 'Ausflüge, Lager und Minis',
					text: 'Unter „Aktivitäten“ findest du Aktionen wie Ausflüge und Lager sowie die Minis.'
				},
				{
					wo: AKTIV,
					titel: 'Rund um eine Aktion',
					text: 'Auf der Seite einer Aktion meldest du dein Kind an, sagst zu, was du mitbringst, und findest Fahrgemeinschaften. „Offline mitnehmen“ zeigt dir alles auch ohne Internet.'
				},
				{
					wo: BEREICH,
					titel: 'Alles zu deinen Kindern',
					text: `Unter „Mein Bereich“ liegen die Stammblätter deiner Kinder, die Infos der Leitung und der ${wortschatz.abenteuerPass.name} mit dem Rückblick auf euer Jahr.`
				},
				{ wo: PROFIL, titel: 'Profil und Einstellungen', text: profilText }
			]
		},
		{
			art: 'jugend',
			reiter: 'Jugendliche',
			titel: 'Für Jugendliche',
			icon: 'smile',
			schritte: [
				{
					wo: START,
					titel: 'Deine nächsten Termine',
					text: `Auf „${wortschatz.start.name}“ siehst du deine nächsten Termine.`
				},
				{
					wo: KALENDER,
					titel: 'Gruppe und Pfarre',
					text: 'Der Kalender zeigt die Termine deiner Gruppe und der Pfarre. Du kannst ihn in deinen Handy-Kalender holen.'
				},
				{
					wo: AKTIV,
					titel: 'Aktionen und Minis',
					text: 'Unter „Aktivitäten“ findest du Aktionen und die Minis.'
				},
				{
					wo: BEREICH,
					titel: 'Deine Daten',
					text: 'Unter „Mein Bereich“ steht „Meine Daten“: dein Stammblatt und was deine Eltern sehen.'
				},
				{ wo: PROFIL, titel: 'Profil und Einstellungen', text: profilText }
			]
		},
		{
			art: 'mitglied',
			reiter: 'Ab 18',
			titel: 'Für Mitglieder ab 18',
			icon: 'user',
			schritte: [
				{
					wo: START,
					titel: 'Deine Termine',
					text: `Auf „${wortschatz.start.name}“ siehst du deine nächsten Termine, im Kalender alle Termine deiner Gruppen.`
				},
				{
					wo: AKTIV,
					titel: 'Aktionen und Minis',
					text: 'Unter „Aktivitäten“ findest du Aktionen und die Minis.'
				},
				{
					wo: BEREICH,
					titel: 'Deine Daten',
					text: 'Unter „Mein Bereich“ steht „Meine Daten“. Ab 18 pflegst du dein Stammblatt selbst.'
				},
				{ wo: PROFIL, titel: 'Profil und Einstellungen', text: profilText }
			]
		},
		{
			art: 'leitung',
			reiter: 'Leitung',
			titel: 'Für die Leitung',
			icon: 'leitung',
			schritte: [
				{
					wo: L_RAUM,
					titel: 'Dein Überblick',
					text: 'Du startest im „Leitungsraum“ mit dem Überblick über deine Gruppen.'
				},
				{
					wo: L_ORGA,
					titel: 'Deine Werkzeuge',
					text: 'Unter „Organisation“ liegen deine Werkzeuge, je nach deinen Aufgaben z. B. Gruppe, Planen und der Minis-Dienstplan.'
				},
				{
					wo: L_ORGA,
					titel: 'Familien fragen',
					text: 'Bei den Neuigkeiten startest du eine Umfrage. Du siehst, wie viele was gewählt haben, aber nie wer.'
				},
				{
					wo: L_KALENDER,
					titel: 'Kalender und Aktivitäten',
					text: 'Kalender und Aktivitäten siehst du wie alle anderen.'
				},
				{
					wo: L_BEREICH,
					titel: 'Wenn du auch Elternteil bist',
					text: 'Bist du auch Elternteil, steht „Mein Bereich“ mit deinen Kindern daneben.'
				},
				{ wo: PROFIL, titel: 'Profil und Einstellungen', text: profilText }
			]
		}
	];

	// Ohne Login (die Seite ist frei, Footer) neutral: „Eltern“ gewählt, keine Links.
	const eigene = $derived.by((): Art | null => {
		if (!sitzung.angemeldet) return null;
		const a = ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId);
		if (a === 'eltern' || a === 'jugend' || a === 'mitglied') return a;
		return konten[a].rolle === 'leitung' ? 'leitung' : 'eltern';
	});
	// svelte-ignore state_referenced_locally
	let gewaehlt = $state<Art>(eigene ?? 'eltern');
	const k = $derived(kapitel.find((x) => x.art === gewaehlt)!);
	const optionen = $derived(
		kapitel.map((x) => ({ id: x.art, label: x.art === eigene ? `${x.reiter} (du)` : x.reiter }))
	);
	const mitLinks = $derived(gewaehlt === eigene);

	/*
	 * Offizielle Angebote (Konzept Kap. 3): Früher stand der Hinweis auf jeder
	 * Seite; User 30.11.: Seiten bleiben übersichtlich, die Hinweise stehen hier.
	 */
	const offiziell = [
		{ was: 'Minis', name: 'Mini-App der KJSÖ', url: 'https://einteilung.minis.at' },
		{
			was: 'Spielesammlung',
			name: 'Spieledatenbank der Jungschar',
			url: 'https://spiele.wien.jungschar.at/'
		},
		// User 14.12.: fertige Ideen hier statt als Kasten auf den Seiten.
		{
			was: 'Gruppenstunden & Spielgeschichten',
			name: 'vollbunt der Jungschar Linz',
			url: 'https://vollbunt.jungschar.at'
		},
		{
			was: 'Nachtaktionen',
			name: 'Mappe der Jungschar Linz (PDF)',
			url: 'https://www.dioezese-linz.at/dl/slpsJKJkkNkOJqx4NJK/13_02_Nachtaktionen.pdf'
		}
	];
</script>

{#snippet lageplanPc(stelle: Stelle)}
	<svg class="plan pc" viewBox="0 0 120 76" aria-hidden="true">
		<rect class="rahmen" x="0.5" y="0.5" width="119" height="75" rx="5" />
		<rect class="flaeche" x="31" y="10" width="88" height="65" />
		<path class="leiste" d="M5.5 .5h109a5 5 0 0 1 5 5V10H.5V5.5a5 5 0 0 1 5-5Z" />
		<path class="leiste" d="M.5 10H31v65.5H5.5a5 5 0 0 1-5-5Z" />
		{#each [0, 1, 2, 3, 4] as i (i)}
			{#if stelle === i}
				<rect class="ziel" x="3" y={14 + i * 10} width="25" height="8" rx="2.5" />
			{:else}
				<rect class="punkt" x="6" y={17 + i * 10} width="17" height="2.4" rx="1.2" />
			{/if}
		{/each}
		<circle class={stelle === 'profil' ? 'ziel' : 'avatar'} cx="112" cy="5.3" r="3.2" />
		{#if stelle === 'profil'}<circle class="ring" cx="112" cy="5.3" r="5.6" />{/if}
		<rect class="block" x="38" y="17" width="44" height="5" rx="2.5" />
		<rect class="block hell" x="38" y="27" width="74" height="18" rx="3" />
		<rect class="block hell" x="38" y="50" width="35" height="18" rx="3" />
		<rect class="block hell" x="77" y="50" width="35" height="18" rx="3" />
	</svg>
{/snippet}

{#snippet lageplanHandy(stelle: Stelle)}
	<svg class="plan handy" viewBox="0 0 46 80" aria-hidden="true">
		<rect class="rahmen" x="0.5" y="0.5" width="45" height="79" rx="7" />
		<rect class="flaeche" x="1" y="10" width="44" height="59" />
		<path class="leiste" d="M7.5 .5h31a7 7 0 0 1 7 7V10H.5V7.5a7 7 0 0 1 7-7Z" />
		<path class="leiste" d="M.5 69h45v3.5a7 7 0 0 1-7 7h-31a7 7 0 0 1-7-7Z" />
		{#each [0, 1, 2, 3] as i (i)}
			{#if stelle === i}
				<rect class="ziel" x={2.5 + i * 10.5} y="70.5" width="9" height="7.5" rx="2.5" />
			{:else}
				<rect class="punkt" x={4.5 + i * 10.5} y="73" width="5" height="2.4" rx="1.2" />
			{/if}
		{/each}
		<circle class={stelle === 'profil' ? 'ziel' : 'avatar'} cx="39" cy="5.3" r="3" />
		{#if stelle === 'profil'}<circle class="ring" cx="39" cy="5.3" r="5.2" />{/if}
		<rect class="block" x="5" y="15" width="24" height="4" rx="2" />
		<rect class="block hell" x="5" y="23" width="36" height="16" rx="3" />
		<rect class="block hell" x="5" y="43" width="36" height="16" rx="3" />
	</svg>
{/snippet}

<svelte:head><title>Anleitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Anleitung" untertitel="Wo du was findest, in wenigen Schritten." schmal />

<!-- Ohne Login gibt es kein Profilbild (freie Seite, Review K8). -->
{#if !geraet.echt}
	<InfoBox titel="Das ist die Testversion"
		>Alle Namen und Termine sind erfunden, nichts wird gespeichert. {#if sitzung.angemeldet}Über
			dein Profilbild und „Ansicht wechseln“ siehst du die App so, wie andere Kontoarten sie sehen.{:else}Nach
			dem Einloggen kannst du ausprobieren, wie andere Kontoarten die App sehen.{/if}</InfoBox
	>
{/if}

<div class="anleitung">
	<div class="wahl">
		<span class="wahl-text">Anleitung für</span>
		<Umschalter {optionen} bind:wert={gewaehlt} bezeichnung="Anleitung für" />
	</div>

	<section class="kapitel" aria-labelledby="kapitel-titel" style:--ton="var(--akzent)">
		<header class="kapitel-kopf">
			<span class="zeichen" aria-hidden="true"><Icon name={k.icon} groesse={24} /></span>
			<div>
				<h2 id="kapitel-titel">{k.titel}</h2>
				<p>{k.schritte.length} Schritte · der Plan zeigt, wo es ist</p>
			</div>
		</header>

		<ol class="schritte">
			{#each k.schritte as s, i (s.titel)}
				<li>
					<span class="nr" aria-hidden="true">{i + 1}</span>
					<div class="text">
						<h3>{s.titel}</h3>
						<p>{s.text}</p>
						<p class="wo">
							<span class="knopf"><Icon name={s.wo.icon} groesse={14} />{s.wo.label}</span>
							{#if s.wo.imMenue}<span class="menue-hinweis">am Handy unter „Menü“</span>{/if}
						</p>
					</div>
					<div class="ort">
						{@render lageplanPc(s.wo.pc)}
						{@render lageplanHandy(s.wo.handy)}
						{#if mitLinks}
							<a class="hin" href={resolve(s.wo.pfad)}
								>Zur Seite<span class="unsichtbar"> „{s.wo.label}“</span><Icon
									name="arrow-right"
									groesse={16}
								/></a
							>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	</section>

	<div class="unten">
		<section class="karte" aria-labelledby="offiziell">
			<h2 id="offiziell"><Icon name="bookmark" groesse={18} />Offizielle Angebote</h2>
			<p>Lieber das offizielle Angebot? Das gibt es zu:</p>
			<ul>
				{#each offiziell as o (o.url)}
					<li>
						{o.was}:
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- externer Link -->
						<a href={o.url} target="_blank" rel="noopener noreferrer"
							>{o.name} <Icon name="external-link" groesse="0.95em" /></a
						>
					</li>
				{/each}
			</ul>
		</section>
		<section class="karte" aria-labelledby="fragen">
			<h2 id="fragen"><Icon name="message-square" groesse={18} />Noch Fragen?</h2>
			<p>Etwas fehlt oder ist unklar? Schreib uns, oder schau bei Sorgen in die Hilfe.</p>
			<p class="links">
				<a href={resolve('/feedback')}>Feedback & Kontakt</a>
				<a href={resolve('/hilfe')}>Hilfe & Kinderschutz</a>
			</p>
		</section>
	</div>
</div>

<style>
	/* Design-Runde 13.12.: Reiter je Kontoart, Schritte mit Lageplan. */
	.anleitung {
		display: grid;
		gap: var(--abstand-4);
		margin-top: var(--abstand-4);
		max-width: 820px;
	}
	.wahl {
		display: grid;
		gap: 6px;
		min-width: 0;
	}
	.wahl-text {
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.wahl :global(.umschalter) {
		max-width: 100%;
	}

	.kapitel {
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 14px 30px -24px rgb(0 0 0 / 0.45);
		overflow: hidden;
	}
	.kapitel-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		background: color-mix(in srgb, var(--ton) 7%, var(--papier));
		border-bottom: 1px solid var(--farbe-linie);
	}
	.zeichen {
		flex: none;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 12px;
		background: var(--ton);
		color: var(--akzent-text);
	}
	.kapitel-kopf h2 {
		margin: 0;
		font-size: 1.25rem;
	}
	.kapitel-kopf p {
		margin: 2px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}

	.schritte {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.schritte > li {
		display: grid;
		grid-template-columns: 36px minmax(0, 1fr) 150px;
		gap: var(--abstand-3) var(--abstand-4);
		align-items: start;
		padding: var(--abstand-4);
	}
	.schritte > li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.nr {
		width: 32px;
		height: 32px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 2px solid var(--ton);
		color: var(--ton);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.text {
		display: grid;
		gap: 4px;
		min-width: 0;
	}
	h3 {
		margin: 4px 0 0;
		font-size: 1.05rem;
	}
	.text p {
		margin: 0;
		line-height: 1.55;
	}
	.wo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 10px;
		margin-top: 6px !important;
	}
	/* So sieht der Knopf in der Navigation aus. */
	.knopf {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 10px 3px 8px;
		border-radius: var(--radius-pille);
		background: #0d4a50;
		color: #f4f1e8;
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.menue-hinweis {
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.ort {
		display: grid;
		justify-items: center;
		gap: 8px;
	}

	/* Lageplan: Umriss der App, die Stelle leuchtet gelb. */
	.plan {
		display: block;
	}
	.plan.pc {
		width: 150px;
	}
	.plan.handy {
		display: none;
		width: 62px;
	}
	.rahmen {
		fill: var(--flaeche);
		stroke: color-mix(in srgb, var(--text) 30%, transparent);
		stroke-width: 1;
	}
	.flaeche {
		fill: color-mix(in srgb, var(--akzent) 6%, var(--papier));
	}
	.leiste {
		fill: #0d4a50;
	}
	.punkt {
		fill: rgb(255 255 255 / 0.4);
	}
	.avatar {
		fill: rgb(255 255 255 / 0.55);
	}
	.ziel {
		fill: #f4c542;
	}
	.ring {
		fill: none;
		stroke: #f4c542;
		stroke-width: 1.2;
	}
	.block {
		fill: color-mix(in srgb, var(--text) 22%, transparent);
	}
	.block.hell {
		fill: color-mix(in srgb, var(--text) 8%, transparent);
	}

	.hin {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 36px;
		padding: 0 12px;
		border-radius: var(--radius-pille);
		color: var(--akzent);
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: none;
		box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--akzent) 40%, transparent);
	}
	.hin:hover {
		background: color-mix(in srgb, var(--akzent) 10%, transparent);
	}
	.hin:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}

	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.unten {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 700px) {
		.unten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.karte {
		display: grid;
		align-content: start;
		gap: 6px;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.karte h2 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-size: 1rem;
		color: var(--akzent);
	}
	.karte p {
		margin: 0;
		line-height: 1.55;
	}
	.karte ul {
		margin: 0;
		padding-left: 18px;
		line-height: 1.8;
	}
	.karte a {
		font-weight: 700;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
	}
	.links a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (max-width: 699px) {
		.schritte > li {
			grid-template-columns: 32px minmax(0, 1fr) 62px;
			gap: var(--abstand-2) var(--abstand-3);
			padding: var(--abstand-3);
		}
		.plan.pc {
			display: none;
		}
		.plan.handy {
			display: block;
		}
		.hin {
			grid-column: 1 / -1;
		}
		.ort {
			display: contents;
		}
		.ort .plan {
			grid-column: 3;
			grid-row: 1;
		}
		.hin {
			grid-column: 2 / -1;
			justify-self: start;
		}
	}
</style>
