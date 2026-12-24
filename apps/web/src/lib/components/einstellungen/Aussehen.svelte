<script lang="ts">
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ThemeVorschau from '#lib/components/designs/ThemeVorschau.svelte';
	import ThemeWerkstatt from '#lib/components/designs/ThemeWerkstatt.svelte';
	import {
		JAHRESZEIT_NAME,
		JAHRESZEIT_WAHL,
		jahreszeitSetzen,
		jahreszeitWahl
	} from '#lib/darstellung/jahreszeit.svelte.ts';
	import { MODI, MODUS_NAME, modus, modusSetzen } from '#lib/darstellung/modus.svelte.ts';
	import {
		SCHRIFTGROESSEN,
		SCHRIFT_NAME,
		schriftgroesse,
		schriftgroesseSetzen
	} from '#lib/darstellung/schriftgroesse.svelte.ts';
	import { THEMES, theme, themeEintrag } from '#lib/darstellung/themes.svelte.ts';

	/* Einstellungen, Bereich „Aussehen“ (24.12.): oben die Sofort-Vorschau, darunter die Wahl. */
	let offen = $state(false);
	const aktuell = $derived(themeEintrag(theme()));
</script>

<div class="karte vorschau">
	<span class="theme-bild" aria-hidden="true"><ThemeVorschau id={theme()} klein /></span>
	<div class="text">
		<strong>{aktuell.name}</strong>
		<span>{aktuell.kurz}. {THEMES.length} Themes zur Wahl.</span>
		<button type="button" class="gestalten" onclick={() => (offen = true)}>
			<Icon name="palette" groesse={18} />Theme wählen
		</button>
	</div>
</div>
<ThemeWerkstatt bind:offen />

<div class="karte">
	<div class="wahl">
		<FilterChips
			bezeichnung="Hell oder dunkel"
			umbrechen
			optionen={MODI.map((id) => ({ id, label: MODUS_NAME[id] }))}
			bind:wert={() => modus(), (m) => modusSetzen(m)}
		/>
	</div>
	<div class="wahl">
		<FilterChips
			bezeichnung="Schriftgröße"
			umbrechen
			optionen={SCHRIFTGROESSEN.map((id) => ({ id, label: SCHRIFT_NAME[id] }))}
			bind:wert={() => schriftgroesse(), (g) => schriftgroesseSetzen(g)}
		/>
	</div>
	<div class="wahl">
		<FilterChips
			bezeichnung="Jahreszeit der Landschaft"
			umbrechen
			optionen={JAHRESZEIT_WAHL.map((id) => ({ id, label: JAHRESZEIT_NAME[id] }))}
			bind:wert={() => jahreszeitWahl(), (w) => jahreszeitSetzen(w)}
		/>
		<p>Automatisch folgt dem Kalender: Schnee ab Dezember, Blüten ab März.</p>
	</div>
</div>

<style>
	.vorschau {
		display: flex;
		flex-flow: row wrap;
		align-items: center;
		gap: var(--abstand-4);
	}
	.theme-bild {
		flex: none;
		width: 168px;
		height: 126px;
		border-radius: 14px;
		overflow: hidden;
		box-shadow:
			0 8px 18px rgba(21, 40, 42, 0.12),
			0 0 0 1px var(--farbe-linie);
	}
	.text {
		flex: 1 1 130px;
		display: grid;
		gap: 4px;
		justify-items: start;
	}
	.text strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.text span,
	.wahl p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.text .gestalten {
		margin-top: var(--abstand-2);
	}
	.wahl {
		display: grid;
		gap: var(--abstand-2);
		padding: var(--abstand-3) 0;
	}
	.wahl + .wahl {
		border-top: 1px solid var(--farbe-linie);
	}
</style>
