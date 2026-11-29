<script lang="ts">
	import { resolve } from '$app/paths';
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { familie, meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { minisErinnerung, minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { passAnsicht, passAnsichtSetzen, type PassAnsicht } from '#lib/pass/ansicht.svelte.ts';

	// Testversion: Push und Gruppenstunden werden noch nicht gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	// P9e: Die beiden Minis-Schalter wirken auf die Glocke (je Konto im Demo-Zustand).
	const hatMinis = $derived(meineMiniIds().length > 0);
	const minis = $derived(minisErinnerung());
	// Entwurfsrunde 30.11.: Wanderkarte als Standard, Pass-Heft als Alternative (je Gerät).
	const pass = $derived(passAnsicht());
	const PASS_ANSICHTEN: { id: PassAnsicht; titel: string; text: string }[] = [
		{
			id: 'karte',
			titel: 'Wanderkarte',
			text: 'Ein Weg durch die Jahreszeiten, vom Beitritt bis heute.'
		},
		{ id: 'heft', titel: 'Pass-Heft', text: 'Alle Abzeichen als Stempel auf einer Seite.' }
	];
	// Fotos sind seit der Design-Runde D2 an einer Stelle geregelt: im
	// Stammblatt des Kindes. Hier steht nur noch der Weg dorthin.
	// Rework P4: „Familie“ steht jetzt auf /profil, „Deine Daten“ auf /konto.
	// Rework P13: derselbe Aufbau wie „Konto & Sicherheit“: links, worum es
	// geht, rechts die Karte dazu.
</script>

<svelte:head><title>Einstellungen · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Einstellungen" untertitel="Benachrichtigungen, App, Fotos und Darstellung." />

<div class="abschnitte">
	<section class="abschnitt" aria-labelledby="e-benachrichtigungen">
		<div class="worum">
			<h2 id="e-benachrichtigungen">Benachrichtigungen</h2>
			<p>Woran dich der Jungschar-Hub erinnern darf.</p>
		</div>
		<div class="karte">
			<Schalter
				id="push"
				label="Push-Nachrichten"
				beschreibung="Nur kurze Hinweise ohne Namen, z. B. „Neue Info in deiner Gruppe“"
				bind:an={push}
			/>
			<Schalter
				id="erinnerung"
				label="Gruppenstunden: am Vortag"
				beschreibung="Erinnerung an die nächste Gruppenstunde"
				bind:an={erinnerungen}
			/>
			{#if hatMinis}
				<Schalter
					id="minis-woche"
					label="Minis: eine Woche vorher"
					beschreibung="Am Sonntag, bevor die Dienstwoche beginnt"
					bind:an={() => minis.wocheVorher, (an) => minisErinnerungSetzen({ wocheVorher: an })}
				/>
				<Schalter
					id="minis-vortag"
					label="Minis: am Vortag"
					beschreibung="Am Tag vor jedem Gottesdienst der Dienstwoche"
					bind:an={() => minis.vortag, (an) => minisErinnerungSetzen({ vortag: an })}
				/>
			{/if}
			<p class="hinweis">
				Erinnerungen erscheinen derzeit in der Glocke der App. Nachrichten aufs Handy folgen später.
			</p>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="e-app">
		<div class="worum">
			<h2 id="e-app">App installieren</h2>
			<p>Den Jungschar-Hub auf den Startbildschirm legen.</p>
		</div>
		<div class="karte">
			<AppInstallieren />
		</div>
	</section>

	{#if familie.kinder.length}
		<section class="abschnitt" aria-labelledby="e-fotos">
			<div class="worum">
				<h2 id="e-fotos">Fotos</h2>
				<p>Wo Fotos gezeigt werden dürfen, steht im Stammblatt.</p>
			</div>
			<ul class="karte kinder">
				{#each familie.kinder as kind (kind.id)}
					<li>
						<a href="{resolve('/mehr/kinder/[kind]', { kind: kind.id })}#fotos"
							>Fotos von {kind.vorname} im Stammblatt</a
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if demo.rolle === 'eltern' && familie.kinder.length}
		<section class="abschnitt" aria-labelledby="e-pass">
			<div class="worum">
				<h2 id="e-pass">Abenteuer-Pass</h2>
				<p>Wie der Pass deiner Kinder aussieht. Gilt für dieses Gerät.</p>
			</div>
			<fieldset class="karte wahl">
				<legend class="unsichtbar">Ansicht des Abenteuer-Passes</legend>
				{#each PASS_ANSICHTEN as a (a.id)}
					<label class={{ an: pass === a.id }}>
						<input
							type="radio"
							name="pass-ansicht"
							value={a.id}
							checked={pass === a.id}
							onchange={() => passAnsichtSetzen(a.id)}
						/>
						<span><strong>{a.titel}</strong>{a.text}</span>
					</label>
				{/each}
			</fieldset>
		</section>
	{/if}

	<section class="abschnitt" aria-labelledby="e-darstellung">
		<div class="worum">
			<h2 id="e-darstellung">Darstellung</h2>
			<p>Das Farbkleid der App. Weitere folgen.</p>
		</div>
		<ul class="karte themes">
			<li class="aktiv"><span class="vorschau wald"></span>Wald <small>aktiv</small></li>
			<li><span class="vorschau klar"></span>Klar <small>bald</small></li>
			<li><span class="vorschau kirchenjahr"></span>Kirchenjahr <small>bald</small></li>
		</ul>
	</section>
</div>

<style>
	.abschnitte {
		margin-top: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		max-width: 1200px;
	}
	/* Schmal: Erklärung über der Karte. Ab 900 px: Erklärung links, Karte rechts. */
	.abschnitt {
		display: grid;
		gap: var(--abstand-3);
		align-items: start;
	}
	@media (min-width: 900px) {
		.abschnitt {
			grid-template-columns: minmax(0, 280px) minmax(0, 1fr);
			gap: var(--abstand-6);
		}
		.worum {
			padding-top: var(--abstand-3);
		}
	}
	.karte {
		list-style: none;
		margin: 0;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.worum p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
		line-height: 1.5;
	}
	.hinweis {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
		font-size: 14px;
		line-height: 1.5;
	}
	.kinder a {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.kinder a:hover {
		text-decoration-color: var(--akzent);
	}
	.wahl {
		border: 0;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.wahl label {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-height: 44px;
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.wahl label.an {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.wahl input {
		flex: none;
		width: 20px;
		height: 20px;
		margin: 2px 0 0;
		accent-color: var(--akzent);
	}
	.wahl span {
		display: grid;
		gap: 2px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wahl strong {
		font-size: 1rem;
		color: var(--text);
	}
	.themes li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		border: 1px solid var(--farbe-linie);
		color: var(--text-leise);
	}
	.themes li.aktiv {
		border-color: var(--akzent);
		color: var(--text);
		font-weight: 700;
	}
	small {
		margin-left: auto;
		font-size: 12px;
	}
	.vorschau {
		width: 36px;
		height: 36px;
		border-radius: var(--radius-klein);
	}
	.wald {
		background: linear-gradient(135deg, #007883 50%, #f1e7d2 50%);
	}
	.klar {
		background: linear-gradient(135deg, #ffffff 50%, #007883 50%);
		border: 1px solid var(--farbe-linie);
	}
	.kirchenjahr {
		background: linear-gradient(135deg, #3e7d4f 50%, #fbfcfc 50%);
		border: 1px solid var(--farbe-linie);
	}
</style>
