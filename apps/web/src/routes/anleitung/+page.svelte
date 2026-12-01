<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { sitzung } from '#lib/demo/sitzung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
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
		<details open={a.art === eigene}>
			<summary>{a.titel}</summary>
			<ol>
				{#each a.schritte as schritt (schritt)}
					<li>{schritt}</li>
				{/each}
			</ol>
		</details>
	{/each}
	<details>
		<summary>Offizielle Angebote</summary>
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
	.abschnitte {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		max-width: 760px;
	}
	details {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: 0 var(--abstand-4);
	}
	summary {
		display: flex;
		align-items: center;
		min-height: 52px;
		font-size: var(--text-h3);
		font-weight: 700;
		cursor: pointer;
		border-radius: var(--radius-knopf);
	}
	summary:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.offiziell-text {
		margin: 0 0 var(--abstand-2);
	}
	ul {
		margin: 0;
		padding: 0 0 var(--abstand-4) var(--abstand-5);
		line-height: 1.8;
	}
	ul a {
		font-weight: 700;
	}
	ol {
		margin: 0;
		padding: 0 0 var(--abstand-4) var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		line-height: 1.5;
	}
</style>
