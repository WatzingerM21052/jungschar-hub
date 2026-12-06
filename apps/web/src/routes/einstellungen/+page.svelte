<script lang="ts">
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import ProfilSeitenWege from '#lib/components/ProfilSeitenWege.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { minisErinnerung, minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';
	import {
		DESIGNS,
		design,
		designSetzen,
		type DesignSeite
	} from '#lib/darstellung/designs.svelte.ts';

	// Testversion: Push und Gruppenstunden werden noch nicht gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	// P9e: Die beiden Minis-Schalter wirken auf die Glocke (je Konto im Demo-Zustand).
	const hatMinis = $derived(meineMiniIds().length > 0);
	const minis = $derived(minisErinnerung());
	// Struktur-Audit 30.11.: Fotos stehen nur im Stammblatt des Kindes (Nr. 3),
	// die Ansicht des Abenteuer-Passes wählt man auf dessen Seite (Nr. 4).
	// Rework P4: „Familie“ steht jetzt auf /profil, „Deine Daten“ auf /konto.
	// Rework P13: derselbe Aufbau wie „Konto & Sicherheit“: links, worum es
	// geht, rechts die Karte dazu.
</script>

<svelte:head><title>Einstellungen · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Einstellungen" untertitel="Woran dich die App erinnert und wie sie aussieht." />
<ProfilSeitenWege aktuell="einstellungen" />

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

	<!-- Designs selbst gestalten (User 6.12.): die nicht gewählten Entwürfe als Wahl. -->
	<section class="abschnitt" aria-labelledby="e-designs">
		<div class="worum">
			<h2 id="e-designs">Designs</h2>
			<p>Wie einzelne Seiten aussehen. Gilt für dieses Gerät.</p>
		</div>
		<div class="karte">
			{#each Object.entries(DESIGNS) as [seite, eintrag] (seite)}
				{@const s = seite as DesignSeite}
				<fieldset class="design-wahl">
					<legend>{eintrag.titel}</legend>
					{#each eintrag.varianten as v (v.id)}
						<label class:gewaehlt={design(s) === v.id}>
							<input
								type="radio"
								name="design-{seite}"
								value={v.id}
								checked={design(s) === v.id}
								onchange={() => designSetzen(s, v.id as never)}
							/>
							<span class="design-text">
								<strong
									>{v.name}{#if v.id === eintrag.standard}<small class="standard">Standard</small
										>{/if}</strong
								>
								<span>{v.text}</span>
							</span>
						</label>
					{/each}
				</fieldset>
			{/each}
		</div>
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
	.design-wahl + .design-wahl {
		margin-top: var(--abstand-4);
	}
	.design-wahl {
		margin: 0;
		padding: 0;
		border: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.design-wahl legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
	}
	.design-wahl label {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
	}
	.design-wahl label.gewaehlt {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.design-wahl input {
		margin: 3px 0 0;
		width: 18px;
		height: 18px;
		accent-color: var(--akzent);
		flex: none;
	}
	.design-wahl input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.design-text {
		display: grid;
		gap: 2px;
	}
	.design-text strong {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.design-text span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.standard {
		margin-left: 0;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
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
