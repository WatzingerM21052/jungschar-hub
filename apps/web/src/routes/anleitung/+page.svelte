<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Anleitung (Rework P4, Spez. §5): je Kontoart ein aufklappbarer Abschnitt
	 * mit wenigen kurzen Schritten. Beschrieben wird nur, was es gibt. Der
	 * Abschnitt der eigenen Kontoart steht oben und ist offen.
	 */
	type Art = 'eltern' | 'jugend' | 'mitglied' | 'leitung';

	const profil =
		'Rechts oben öffnet dein Profilbild das Profilmenü mit Profil, Einstellungen, Hilfe & Kinderschutz und Ausloggen.';
	const leisten =
		'Am PC stehen die Bereiche in der Seitenleiste links, am Handy in der Leiste unten und im „Menü“.';

	const ZEICHEN = {
		eltern: 'users-round',
		jugend: 'smile',
		mitglied: 'user',
		leitung: 'leitung'
	} as const;
	// Farbe je Kapitel, damit die vier Teile des Handbuchs auseinanderzuhalten sind.
	const TON: Record<Art, string> = {
		eltern: 'var(--akzent)',
		jugend: 'var(--farbe-kind-1)',
		mitglied: 'var(--farbe-ocker-dunkel)',
		leitung: 'var(--akzent-tief)'
	};
	// „Wo?“ je Schritt: so sieht der Knopf in der App aus (Icon und Name aus der Navigation).
	type Wo = { icon: IconName; label: string };
	const START: Wo = { icon: 'start', label: wortschatz.start.name };
	const KALENDER: Wo = { icon: 'kalender', label: 'Kalender' };
	const AKTIV: Wo = { icon: 'aktivitaeten', label: 'Aktivitäten' };
	const BEREICH: Wo = { icon: 'person', label: 'Mein Bereich' };
	const PROFIL: Wo = { icon: 'circle-user', label: 'Profilbild' };
	const WO: Record<Art, Wo[]> = {
		eltern: [START, KALENDER, AKTIV, BEREICH, PROFIL],
		jugend: [START, KALENDER, AKTIV, BEREICH, PROFIL],
		mitglied: [START, AKTIV, BEREICH, PROFIL],
		leitung: [
			{ icon: 'leitung', label: 'Leitungsraum' },
			{ icon: 'organisation', label: 'Organisation' },
			KALENDER,
			BEREICH,
			PROFIL
		]
	};

	const abschnitte: { art: Art; titel: string; schritte: string[] }[] = [
		{
			art: 'eltern',
			titel: 'Für Eltern',
			schritte: [
				`Auf „${wortschatz.start.name}“ siehst du, was als Nächstes ansteht und was du erledigen sollst.`,
				'Der Kalender zeigt die Termine der Gruppen deiner Kinder. Du kannst nach einem Kind filtern.',
				'Unter „Aktivitäten“ findest du Aktionen wie Ausflüge und Lager sowie die Minis.',
				`Unter „Mein Bereich“ liegen die Stammblätter deiner Kinder, die Infos der Leitung und der ${wortschatz.abenteuerPass.name}. ${leisten}`,
				profil
			]
		},
		{
			art: 'jugend',
			titel: 'Für Jugendliche',
			schritte: [
				`Auf „${wortschatz.start.name}“ siehst du deine nächsten Termine.`,
				'Der Kalender zeigt die Termine deiner Gruppe und der Pfarre.',
				'Unter „Aktivitäten“ findest du Aktionen und die Minis.',
				`Unter „Mein Bereich“ steht „Meine Daten“: dein Stammblatt und was deine Eltern sehen. ${leisten}`,
				profil
			]
		},
		{
			art: 'mitglied',
			titel: 'Für Mitglieder ab 18',
			schritte: [
				`Auf „${wortschatz.start.name}“ siehst du deine nächsten Termine, im Kalender alle Termine deiner Gruppen.`,
				'Unter „Aktivitäten“ findest du Aktionen und die Minis.',
				`Unter „Mein Bereich“ steht „Meine Daten“. Ab 18 pflegst du dein Stammblatt selbst. ${leisten}`,
				profil
			]
		},
		{
			art: 'leitung',
			titel: 'Für die Leitung',
			schritte: [
				'Du startest im „Leitungsraum“ mit dem Überblick über deine Gruppen.',
				'Unter „Organisation“ liegen deine Werkzeuge, je nach deinen Aufgaben z. B. Gruppe, Planen und der Minis-Dienstplan.',
				'Kalender und Aktivitäten siehst du wie alle anderen.',
				`Bist du auch Elternteil, steht „Mein Bereich“ mit deinen Kindern daneben. ${leisten}`,
				profil
			]
		}
	];

	// Ohne Login (die Seite ist frei, Footer) neutral: feste Reihenfolge, alles zu.
	// Sonst stünde hier die Kontoart des zuletzt Angemeldeten.
	const eigene = $derived.by((): Art | null => {
		if (!sitzung.angemeldet) return null;
		const a = ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId);
		if (a === 'eltern' || a === 'jugend' || a === 'mitglied') return a;
		return konten[a].rolle === 'leitung' ? 'leitung' : 'eltern';
	});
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
		}
	];
	const sortiert = $derived([
		...abschnitte.filter((x) => x.art === eigene),
		...abschnitte.filter((x) => x.art !== eigene)
	]);
</script>

<svelte:head><title>Anleitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Anleitung" untertitel="Wo du was findest, in wenigen Schritten." schmal />

<!-- Ohne Login gibt es kein Profilbild (freie Seite, Review K8). -->
<InfoBox titel="Das ist die Testversion"
	>Alle Namen und Termine sind erfunden, nichts wird gespeichert. {#if sitzung.angemeldet}Über dein
		Profilbild und „Ansicht wechseln“ siehst du die App so, wie andere Kontoarten sie sehen.{:else}Nach
		dem Einloggen kannst du ausprobieren, wie andere Kontoarten die App sehen.{/if}</InfoBox
>

<div class="abschnitte">
	{#each sortiert as a (a.art)}
		<details open={a.art === eigene} class:eigene={a.art === eigene} style:--ton={TON[a.art]}>
			<summary data-anzahl="{a.schritte.length} Schritte"
				><span class="zeichen" aria-hidden="true"><Icon name={ZEICHEN[a.art]} groesse={20} /></span
				>{a.titel}<span class="pfeil" aria-hidden="true"
					><Icon name="chevron-down" groesse={18} /></span
				></summary
			>
			<ol>
				{#each a.schritte as schritt, i (schritt)}
					{@const wo = WO[a.art][i]}
					<li>
						<span class="schritt">{schritt}</span>
						{#if wo}<span class="wo" aria-hidden="true"
								><Icon name={wo.icon} groesse={15} /><span>{wo.label}</span></span
							>{/if}
					</li>
				{/each}
			</ol>
		</details>
	{/each}
	<details class="offiziell">
		<summary
			><span class="zeichen" aria-hidden="true"><Icon name="bookmark" groesse={20} /></span
			>Offizielle Angebote<span class="pfeil" aria-hidden="true"
				><Icon name="chevron-down" groesse={18} /></span
			></summary
		>
		<p class="offiziell-text">Lieber das offizielle Angebot? Das gibt es zu:</p>
		<ul>
			{#each offiziell as o (o.url)}
				<li>
					{o.was}:
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- externer Link -->
					<a href={o.url} target="_blank" rel="noopener noreferrer">{o.name}</a>
				</li>
			{/each}
		</ul>
	</details>
</div>

<style>
	/* Design-Runde 13.12.: ein Handbuch. Jedes Kapitel ein Bogen mit Zeichen,
	   die Schritte nummeriert und durch eine Linie verbunden. */
	.abschnitte {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		max-width: 760px;
	}
	details {
		--ton-flaeche: color-mix(in srgb, var(--ton, var(--akzent)) 7%, var(--papier));
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 10px 22px -18px rgb(0 0 0 / 0.4);
		overflow: hidden;
	}
	details[open] {
		background:
			linear-gradient(var(--ton-flaeche), var(--ton-flaeche)) top / 100% 64px no-repeat,
			var(--papier);
		box-shadow:
			inset 4px 0 0 var(--ton, var(--akzent)),
			0 0 0 1px var(--farbe-linie),
			0 14px 28px -18px rgb(0 0 0 / 0.45);
	}
	summary {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto 32px;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		padding: 10px var(--abstand-4);
		font-size: var(--text-h3);
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	/* „n Schritte“ als Beschriftung, nicht Teil des Textes. */
	summary[data-anzahl]::after {
		content: attr(data-anzahl);
		grid-column: 3;
		grid-row: 1;
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--ton, var(--akzent)) 10%, var(--flaeche));
		color: var(--text-leise);
		font-size: 12px;
		font-weight: 600;
	}
	summary:focus-visible {
		outline: 3px solid var(--ton, var(--akzent));
		outline-offset: -3px;
	}
	.zeichen {
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		border-radius: 12px;
		background: color-mix(in srgb, var(--ton, var(--akzent)) 12%, var(--flaeche));
		color: var(--ton, var(--akzent));
	}
	details[open] .zeichen {
		background: var(--ton, var(--akzent));
		color: var(--flaeche);
	}
	.pfeil {
		grid-column: 4;
		grid-row: 1;
		width: 32px;
		height: 32px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--text-leise);
	}
	.pfeil :global(svg) {
		transition: rotate 0.15s;
	}
	details[open] .pfeil :global(svg) {
		rotate: 180deg;
	}
	summary:hover .pfeil {
		background: color-mix(in srgb, var(--ton, var(--akzent)) 12%, transparent);
	}
	ol {
		position: relative;
		margin: 0;
		padding: 4px var(--abstand-4) var(--abstand-5) calc(var(--abstand-4) + 60px);
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		line-height: 1.55;
		counter-reset: schritt;
	}
	/* Senkrechte Linie, die die Schritte verbindet. */
	ol::before {
		content: '';
		position: absolute;
		left: calc(var(--abstand-4) + 27px);
		top: 14px;
		bottom: calc(var(--abstand-5) + 14px);
		width: 2px;
		background: color-mix(in srgb, var(--ton, var(--akzent)) 22%, transparent);
	}
	ol > li {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: var(--abstand-3);
		counter-increment: schritt;
	}
	/* „Wo?“: sieht aus wie der Knopf in der Navigation. */
	.wo {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 10px 3px 8px;
		border-radius: var(--radius-pille);
		background: #0d4a50;
		color: #f4f1e8;
		font-size: 12px;
		font-weight: 600;
		white-space: nowrap;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.2);
	}
	ol > li::before {
		content: counter(schritt);
		position: absolute;
		left: -52px;
		top: -2px;
		width: 30px;
		height: 30px;
		margin-left: 5px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--papier);
		box-shadow: inset 0 0 0 2px var(--ton, var(--akzent));
		color: var(--ton, var(--akzent));
		font-size: 14px;
		font-weight: 700;
	}
	.offiziell-text {
		margin: 0 var(--abstand-4) var(--abstand-2) calc(var(--abstand-4) + 60px);
	}
	ul {
		margin: 0;
		padding: 0 var(--abstand-4) var(--abstand-5) calc(var(--abstand-4) + 60px + 18px);
		line-height: 1.8;
	}
	ul a {
		font-weight: 700;
	}
	@media (max-width: 559px) {
		summary {
			grid-template-columns: 36px minmax(0, 1fr) 28px;
			padding: 10px var(--abstand-3);
		}
		summary[data-anzahl]::after {
			display: none;
		}
		.pfeil {
			grid-column: 3;
		}
		.zeichen {
			width: 36px;
			height: 36px;
		}
		ol {
			padding: 4px var(--abstand-3) var(--abstand-4) calc(var(--abstand-3) + 44px);
		}
		ol::before {
			left: calc(var(--abstand-3) + 17px);
		}
		ol > li::before {
			left: -44px;
			margin-left: 2px;
		}
		.offiziell-text {
			margin-left: var(--abstand-3);
		}
		ul {
			padding-left: calc(var(--abstand-3) + 18px);
		}
		ol > li {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
		.wo {
			justify-self: start;
		}
	}
</style>
