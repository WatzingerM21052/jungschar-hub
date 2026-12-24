<script lang="ts">
	import { designSicht } from '#lib/demo/bereich.svelte.ts';
	import ServerKarte from '#lib/components/ServerKarte.svelte';
	import { hatServer } from '#lib/testraum/abgleich.svelte.ts';
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import ProfilSeitenWege from '#lib/components/ProfilSeitenWege.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { minisErinnerung, minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';
	import DesignSkizze from '#lib/components/designs/DesignSkizze.svelte';
	import DesignWerkstatt from '#lib/components/designs/DesignWerkstatt.svelte';
	import ThemeVorschau from '#lib/components/designs/ThemeVorschau.svelte';
	import ThemeWerkstatt from '#lib/components/designs/ThemeWerkstatt.svelte';
	import { THEMES, theme, themeEintrag } from '#lib/darstellung/themes.svelte.ts';
	import { kartenbilder, kartenbilderSetzen } from '#lib/darstellung/kartenbilder.svelte.ts';
	import { filterZu, filterZuSetzen } from '#lib/darstellung/filterwahl.svelte.ts';
	import {
		JAHRESZEIT_NAME,
		JAHRESZEIT_WAHL,
		jahreszeitSetzen,
		jahreszeitWahl
	} from '#lib/darstellung/jahreszeit.svelte.ts';
	import { MODI, MODUS_NAME, modus, modusSetzen } from '#lib/darstellung/modus.svelte.ts';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import {
		DESIGNS,
		design,
		designAngepasst,
		designSeitenFuerMich
	} from '#lib/darstellung/designs.svelte.ts';

	// Testversion: Push und Gruppenstunden werden noch nicht gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	// P9e: Die beiden Minis-Schalter wirken auf die Glocke (je Konto im Demo-Zustand).
	const hatMinis = $derived(meineMiniIds().length > 0);
	const minis = $derived(minisErinnerung());
	// Design-Werkstatt (User 6.12.): Dialog statt langer Liste.
	let werkstattOffen = $state(false);
	let themesOffen = $state(false);
	const aktuellesTheme = $derived(themeEintrag(theme()));
	const designSeiten = $derived(designSeitenFuerMich(designSicht()));
	const angepasst = $derived(designSeiten.filter((s) => designAngepasst(s)).length);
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
			<span class="medaillon" aria-hidden="true"><Icon name="bell" groesse={24} /></span>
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

	{#if hatServer}
		<!-- Testraum am Server (Entscheidung 0005), bis es Konten gibt. -->
		<section class="abschnitt" aria-labelledby="e-server">
			<div class="worum">
				<span class="medaillon" aria-hidden="true"><Icon name="cloud" groesse={24} /></span>
				<h2 id="e-server">Testdaten speichern</h2>
				<p>Änderungen behalten und auf mehreren Geräten sehen.</p>
			</div>
			<div class="karte"><ServerKarte /></div>
		</section>
	{/if}

	<section class="abschnitt" aria-labelledby="e-app">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="download" groesse={24} /></span>
			<h2 id="e-app">App installieren</h2>
			<p>Den Jungschar-Hub auf den Startbildschirm legen.</p>
		</div>
		<div class="karte">
			<AppInstallieren />
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="e-darstellung">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="palette" groesse={24} /></span>
			<h2 id="e-darstellung">Darstellung</h2>
			<p>Das Farbkleid der ganzen App, hell oder dunkel. Gilt für dieses Gerät.</p>
		</div>
		<!-- Themes-Editor (User 6.12.): neun Farbkleider in einem Dialog wie die Werkstatt. -->
		<div class="karte themes-karte">
			<span class="theme-bild" aria-hidden="true"><ThemeVorschau id={theme()} klein /></span>
			<div class="designs-text">
				<strong>{aktuellesTheme.name}</strong>
				<span>{aktuellesTheme.kurz}. {THEMES.length} Themes zur Wahl.</span>
			</div>
			<button type="button" class="gestalten" onclick={() => (themesOffen = true)}>
				<Icon name="palette" groesse={18} />Theme wählen
			</button>
			<!-- Hell/Dunkel (7.12., #41): eigener Schalter, gilt für jedes Theme. -->
			<div class="modus">
				<FilterChips
					bezeichnung="Hell oder dunkel"
					umbrechen
					optionen={MODI.map((id) => ({ id, label: MODUS_NAME[id] }))}
					bind:wert={() => modus(), (m) => modusSetzen(m)}
				/>
			</div>
			<!-- Jahreszeiten (24.12.): Landschaften mit Blüten, Laub oder Schnee. -->
			<div class="modus jahreszeit">
				<FilterChips
					bezeichnung="Jahreszeit der Landschaft"
					umbrechen
					optionen={JAHRESZEIT_WAHL.map((id) => ({ id, label: JAHRESZEIT_NAME[id] }))}
					bind:wert={() => jahreszeitWahl(), (w) => jahreszeitSetzen(w)}
				/>
				<span>Automatisch folgt dem Kalender: Schnee ab Dezember, Blüten ab März.</span>
			</div>
			<div class="bilderwahl">
				<Schalter
					id="kartenbilder"
					label="Bilder auf den Karten"
					beschreibung="In den Listen der Ideenkiste. Beim Öffnen siehst du das Bild immer."
					bind:an={() => kartenbilder(), (an) => kartenbilderSetzen(an)}
				/>
			</div>
			<div class="filterwahl">
				<Schalter
					id="filter-zu"
					label="Filter zum Aufklappen"
					beschreibung="Suche und Filter kompakt wie am Handy, zum Beispiel in der Ideenkiste"
					bind:an={() => filterZu(), (an) => filterZuSetzen(an)}
				/>
			</div>
		</div>
		<ThemeWerkstatt bind:offen={themesOffen} />
	</section>

	<!-- Designs selbst gestalten (User 6.12.): die nicht gewählten Entwürfe als Wahl. -->
	<section class="abschnitt" aria-labelledby="e-designs">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="sparkles" groesse={24} /></span>
			<h2 id="e-designs">Designs</h2>
			<p>Wie einzelne Seiten aussehen. Gilt für dieses Gerät.</p>
		</div>
		<div class="karte designs-karte">
			<div class="faecher" aria-hidden="true">
				{#each designSeiten.slice(0, 3) as s, i (s)}
					<span class="fach" style="--i:{i}"
						><DesignSkizze schluessel="{s}:{design(s)}" klein /></span
					>
				{/each}
			</div>
			<div class="designs-text">
				<strong>{designSeiten.length} Bereiche zum Gestalten</strong>
				<span
					>{angepasst === 0 ? 'Alles im Standard.' : `${angepasst} davon nach deinem Geschmack.`}
					{designSeiten.map((s) => DESIGNS[s].titel).join(', ')}.</span
				>
			</div>
			<button type="button" class="gestalten" onclick={() => (werkstattOffen = true)}>
				<Icon name="sparkles" groesse={18} />Designs gestalten
			</button>
		</div>
		<DesignWerkstatt bind:offen={werkstattOffen} />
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
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	.hinweis {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	/* Themes: kleine Live-Vorschau des gewählten Themes, daneben Name und Knopf. */
	.themes-karte {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
	}
	.theme-bild {
		width: 112px;
		height: 84px;
		border-radius: 12px;
		overflow: hidden;
		box-shadow:
			0 8px 18px rgba(21, 40, 42, 0.12),
			0 0 0 1px var(--farbe-linie);
	}
	.modus {
		grid-column: 1 / -1;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.jahreszeit {
		display: grid;
		gap: var(--abstand-2);
	}
	.jahreszeit > span {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.bilderwahl,
	.filterwahl {
		grid-column: 1 / -1;
	}
	/* Am Handy klappen die Filter immer, dort gibt es nichts zu wählen. */
	@media (max-width: 719px) {
		.filterwahl {
			display: none;
		}
	}
	/* Design-Werkstatt: drei Skizzen wie ein aufgefächerter Stapel. */
	.designs-karte {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
	}
	.faecher {
		position: relative;
		width: 150px;
		height: 92px;
	}
	.fach {
		position: absolute;
		top: 8px;
		left: calc(var(--i) * 30px);
		width: 96px;
		height: 60px;
		border-radius: 10px;
		overflow: hidden;
		background: var(--flaeche);
		box-shadow:
			0 8px 18px rgba(21, 40, 42, 0.14),
			0 0 0 1px var(--farbe-linie);
		rotate: calc((var(--i) - 1) * 6deg);
		z-index: calc(3 - var(--i));
	}
	.designs-text {
		display: grid;
		gap: 4px;
	}
	.designs-text span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.gestalten {
		grid-column: 1 / -1;
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 20px;
		border: none;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: var(--akzent-text, #fff);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.gestalten:hover {
		background: var(--akzent-dunkel, var(--akzent));
	}
	.gestalten:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fach {
			animation: faechern 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--i) * 0.08s);
		}
	}
	@keyframes faechern {
		from {
			opacity: 0;
			rotate: 0deg;
			left: 30px;
		}
	}
	@media (max-width: 420px) {
		.themes-karte,
		.designs-karte {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	/* Design-Runde 13.12.: Medaillon je Abschnitt, Karten als Papierbogen mit
	   farbiger Oberkante, verbunden durch eine feine Linie links. */
	.worum {
		display: grid;
		grid-template-columns: 46px minmax(0, 1fr);
		column-gap: 14px;
		align-items: start;
	}
	.worum > :global(:not(.medaillon)) {
		grid-column: 2;
	}
	.medaillon {
		grid-row: 1 / span 3;
		width: 46px;
		height: 46px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background:
			radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), transparent 60%),
			color-mix(in srgb, var(--ton, var(--akzent)) 14%, var(--flaeche));
		color: var(--ton, var(--akzent));
		box-shadow:
			inset 0 0 0 1.5px color-mix(in srgb, var(--ton, var(--akzent)) 35%, transparent),
			0 0 0 4px color-mix(in srgb, var(--ton, var(--akzent)) 6%, transparent);
	}
	.abschnitt > .karte {
		position: relative;
		background:
			linear-gradient(var(--ton, var(--akzent)), var(--ton, var(--akzent))) top / 100% 3px no-repeat,
			var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 12px 26px -20px rgb(0 0 0 / 0.4);
	}
</style>
