<script lang="ts">
	import { onDestroy, tick, untrack, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import Rueckmeldung from './Rueckmeldung.svelte';
	import SchrittLeiste from './formular/SchrittLeiste.svelte';
	import type { IconName } from '#lib/icons.ts';
	import type { SchrittAnsicht } from '#lib/schritte.svelte.ts';
	import {
		imTest,
		RUECK_ANSAGE,
		RUECK_DAUER,
		RUECK_NEUTRAL,
		wartezeit,
		type RueckArt
	} from '#lib/rueckmeldung.ts';

	/*
	 * Bestätigungsdialog für verbindliche Aktionen (Ich kann nicht, Vertretung, Anmeldung …).
	 * Nutzt das native <dialog>: Fokus bleibt im Dialog, Escape bricht ab.
	 *
	 * D1 (Spez. §3.2, Designbild §5.1): Am PC 480 px breit und mittig, der
	 * Hauptknopf rechts, Abbrechen links daneben. Am Handy (unter 600 px) ein
	 * Blatt unten mit Griffleiste (nur Dekoration, keine Wischgeste) und
	 * Knöpfen in voller Breite, Hauptknopf oben. Bei langem Inhalt scrollt nur
	 * die Mitte, Titel und Knöpfe bleiben stehen.
	 *
	 * Bewusste Abwägung zur Reihenfolge: Im DOM steht Abbrechen vor Bestätigen
	 * (bestehende Tests halten). Am Handy dreht `column-reverse` nur die
	 * Anzeige, die Tab-Reihenfolge läuft dort also von unten nach oben. Am
	 * Touch-Gerät ohne Tastatur zählt die Sichtfolge; für Tastatur- und
	 * Screenreader-Nutzer ist „Abbrechen“ zuerst der sichere Standard.
	 *
	 * P9f2b §0b.4: drei Größen. `klein` (Standard, bis 440 px) für Rückfragen,
	 * `mittel` (bis 640 px) für kurze Formulare und Listen, `gross` (bis 880 px)
	 * für lange Formulare; dort stellt `<div class="dialog-spalten">` den Inhalt
	 * ab 760 px Dialogbreite in zwei Spalten (Container-Query auf `.text`).
	 * Kopf: optionale Icon-Kachel, Titel, optional ein Satz `erklaerung`
	 * (über `aria-describedby` verbunden) und immer ein Schließen-Knopf oben
	 * rechts, der wie „Abbrechen“ wirkt. Er steht im DOM zuletzt, damit
	 * `showModal()` den Fokus wie bisher auf das erste Feld bzw. „Abbrechen“
	 * legt und nicht auf das Kreuz. Die Bewegung ist nur noch Deckkraft.
	 *
	 * Haken app-weit (28.11.): Mit `rueckmeldung` zeigt der Hauptknopf nach dem
	 * Tipp die zur Handlung passende Rückmeldung (`#lib/rueckmeldung.ts`:
	 * speichern, entfernen, senden, feiern). Erst danach geht der Dialog zu und
	 * `onbestaetigen` läuft. `pruefen` greift vorher und genau einmal. Solange
	 * die Rückmeldung läuft, zählen weder ein zweiter Tipp noch Abbrechen,
	 * Kreuz, Escape oder ein Klick daneben. Wird der Dialog mittendrin von
	 * außen zugemacht oder abgebaut, läuft `onbestaetigen` sofort (der Tipp war
	 * schon geprüft und als gelungen gezeigt). Ohne `rueckmeldung` (reine
	 * Ansichten, „Fertig“, „Weiter“) bleibt alles wie bisher. In Unit-Tests ist
	 * die Dauer 0, es geht also sofort weiter.
	 *
	 * `absenden` (24.12.) für alles, was der Server erst annehmen muss: Der Dialog
	 * wartet auf die Antwort und bleibt mit dem Fehlertext offen, wenn es nicht
	 * geklappt hat. So geht keine Eingabe verloren. Eine `rueckmeldung` kommt erst
	 * nach dem Ja des Servers.
	 *
	 * Sagt `pruefen` Nein, springt der Fokus auf das erste falsche Feld
	 * (`aria-invalid`), außer die Seite hat ihn schon selbst gesetzt. So sieht
	 * man auch in langen Formularen sofort, was fehlt.
	 *
	 * `schritte` (30.12.) teilt lange Formulare in Teile: Leiste links (schmal
	 * oben), feste Höhe, „Zurück“ und „Weiter“, der Hauptknopf erst im letzten
	 * Teil. Beim Bearbeiten steht er immer da. Ohne `schritte` ändert sich nichts.
	 */
	let {
		offen = $bindable(false),
		titel,
		bestaetigenText = 'Bestätigen',
		abbrechenText = 'Abbrechen',
		abbrechen = true,
		gefaehrlich = false,
		pruefen,
		absenden,
		onbestaetigen,
		onschliessen,
		fokusZiel,
		children,
		fuss,
		groesse = 'klein',
		icon,
		erklaerung,
		rueckmeldung,
		ansage,
		dauer,
		schritte,
		knoepfe = true,
		vorSchliessen
	}: {
		offen?: boolean;
		titel: string;
		bestaetigenText?: string;
		abbrechenText?: string;
		/** P9f2b: false bei reinen Ansichten (nur Hauptknopf, z. B. „Fertig“, und das Kreuz). */
		abbrechen?: boolean;
		gefaehrlich?: boolean;
		/** Gibt false zurück, wenn die Eingaben im Dialog nicht passen: Er bleibt dann offen. */
		pruefen?: () => boolean;
		/**
		 * Schickt an den Server. Ergebnis: Fehlertext, oder nichts, wenn es geklappt
		 * hat. `false`: geklappt, aber der Dialog bleibt für das Nächste offen.
		 */
		absenden?: () => Promise<string | false | undefined>;
		onbestaetigen?: () => void;
		/**
		 * P9f2b Review W4: wenn der Dialog ohne den Hauptknopf zugeht (Abbrechen,
		 * Kreuz, Escape, Klick daneben), z. B. um auch dann zu speichern.
		 */
		onschliessen?: () => void;
		/**
		 * #145: Wohin der Fokus nach dem Schließen geht, wenn das auslösende
		 * Element verschwunden ist (z. B. „… kann nicht“ wird zu „Zurückziehen“).
		 */
		fokusZiel?: () => HTMLElement | null | undefined;
		children?: Snippet;
		/** P9f1: eine Zeile über den Knöpfen, die beim Scrollen stehen bleibt (z. B. „4 von 5 da“). */
		fuss?: Snippet;
		/** P9f2b: klein bis 440 px (Rückfragen), mittel bis 640, gross bis 880 px. */
		groesse?: 'klein' | 'mittel' | 'gross';
		/** Icon in einer Kachel links vom Titel (Formulare). */
		icon?: IconName;
		/** Ein Satz unter dem Titel, als Beschreibung des Dialogs vorgelesen. */
		erklaerung?: string;
		/** Rückmeldung am Hauptknopf, passend zur Handlung; ohne Angabe keine. */
		rueckmeldung?: RueckArt;
		/** Was ein Screenreader während der Rückmeldung hört (Standard je Art). */
		ansage?: string;
		/** Länge der Rückmeldung in ms (Standard je Art, im Test 0). */
		dauer?: number;
		/** Langes Formular in Teilen (`SchrittLauf`), der Inhalt steht in `Teil`. */
		schritte?: SchrittAnsicht;
		/** false: keine Knöpfe unten, wenn der Inhalt selbst welche hat (Startwahl). */
		knoepfe?: boolean;
		/** Gibt false zurück, wenn der Dialog noch offen bleiben soll (z. B. Rückfrage). */
		vorSchliessen?: () => boolean;
	} = $props();

	let dialog = $state<HTMLDialogElement>();
	const uid = $props.id();
	const titelId = `dialog-${uid}`;
	const textId = `${titelId}-text`;

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		if (!offen && dialog.open) dialog.close();
	});

	/*
	 * Review W1 (P9f2b): Das native <dialog> gibt den Fokus beim Schließen an
	 * das Element zurück, das ihn vorher hatte. Gibt es das nicht mehr (z. B.
	 * „Absagen“ wird nach der Rückfrage zu „Absage zurücknehmen“), landet der
	 * Fokus auf body. Dann kommt er auf `fokusZiel` (sagt die Seite), sonst auf
	 * den Titel des Dialogs darunter, falls einer offen ist.
	 */
	function fokusRetten() {
		setTimeout(() => {
			const aktiv = document.activeElement;
			if (aktiv && aktiv !== document.body) return;
			const ziel = fokusZiel?.();
			if (ziel?.isConnected) {
				ziel.focus();
				return;
			}
			const titelDarunter = [...document.querySelectorAll('dialog[open]')]
				.at(-1)
				?.querySelector<HTMLElement>('h2');
			if (!titelDarunter) return;
			titelDarunter.setAttribute('tabindex', '-1');
			titelDarunter.focus();
		}, 0);
	}

	// Geht der Dialog über den Hauptknopf zu, ist das kein „Schließen“.
	let perHauptknopf = false;
	/** Die Rückmeldung am Hauptknopf läuft gerade. */
	let laeuft = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function abschliessen() {
		if (timer !== undefined) clearTimeout(timer);
		timer = undefined;
		laeuft = false;
		perHauptknopf = true;
		offen = false;
		onbestaetigen?.();
	}

	/** Der Server hat noch nicht geantwortet. */
	let wartet = $state(false);
	let absage = $state<string>();
	$effect(() => {
		if (offen) absage = undefined;
	});

	const BEDIENBAR = 'input, select, textarea, button, [tabindex]';
	async function zumFehler(vorher: Element | null) {
		await tick();
		if (!dialog?.open || document.activeElement !== vorher) return;
		// Nur im sichtbaren Teil, geschlossene Teile nehmen keinen Fokus an.
		const falsch = [...dialog.querySelectorAll<HTMLElement>('.text [aria-invalid="true"]')].find(
			(e) => e.checkVisibility()
		);
		if (falsch) {
			const ziel = falsch.matches(BEDIENBAR)
				? falsch
				: falsch.querySelector<HTMLElement>(BEDIENBAR);
			ziel?.focus();
		} else {
			// Meldung zu einer Auswahl oder Liste: wenigstens ins Bild holen.
			dialog.querySelector('.text [role="alert"]')?.scrollIntoView({ block: 'nearest' });
		}
	}

	async function bestaetigen() {
		if (laeuft || wartet) return;
		const vorher = document.activeElement;
		if (pruefen && !pruefen()) {
			void zumFehler(vorher);
			return;
		}
		if (absenden) {
			wartet = true;
			absage = undefined;
			let e: string | false | undefined;
			try {
				e = await absenden();
			} catch {
				e = 'Das hat nicht geklappt. Versuche es noch einmal.';
			} finally {
				wartet = false;
			}
			if (e === false) return;
			if (e) {
				absage = e;
				return;
			}
		}
		const ms = rueckmeldung ? (dauer ?? (imTest() ? 0 : RUECK_DAUER[rueckmeldung])) : 0;
		if (ms <= 0) {
			abschliessen();
			return;
		}
		laeuft = true;
		timer = setTimeout(abschliessen, wartezeit(ms));
	}

	/** Abbrechen, Kreuz und Klick daneben zählen nicht, solange die Rückmeldung läuft. */
	function schliessen() {
		if (!laeuft && !wartet && (vorSchliessen?.() ?? true)) offen = false;
	}

	let inhaltText = $state<HTMLElement>();
	let teileOffen = $state(false);
	/** Neuer Teil: oben anfangen, die Überschrift bekommt den Fokus (wird vorgelesen). */
	async function teilZeigen() {
		teileOffen = false;
		await tick();
		if (inhaltText) inhaltText.scrollTop = 0;
		[...(dialog?.querySelectorAll<HTMLElement>('[data-teil-titel]') ?? [])]
			.find((e) => e.checkVisibility())
			?.focus({ preventScroll: true });
	}
	// Beim Öffnen und nach der Startwahl beim offenen Teil beginnen.
	$effect(() => {
		if (offen && schritte) untrack(() => void teilZeigen());
	});
	function geheZu(nr: number) {
		schritte?.gehe(nr);
		void teilZeigen();
	}
	function weiter() {
		const vorher = document.activeElement;
		if (schritte?.weiter()) void teilZeigen();
		else void zumFehler(vorher);
	}

	// Von außen zugemacht, während die Rückmeldung läuft: Aktion sofort ausführen.
	$effect(() => {
		if (!offen && timer !== undefined) abschliessen();
	});

	onDestroy(() => {
		if (timer === undefined) return;
		clearTimeout(timer);
		timer = undefined;
		onbestaetigen?.();
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby={titelId}
	aria-describedby={erklaerung ? textId : undefined}
	data-groesse={groesse}
	class:mit-schritten={!!schritte}
	oncancel={(e) => {
		// Escape während der Rückmeldung: Der Tipp gilt schon, nicht abbrechen.
		if (laeuft || wartet) e.preventDefault();
		else if (teileOffen) {
			e.preventDefault();
			teileOffen = false;
		} else if (vorSchliessen && !vorSchliessen()) e.preventDefault();
	}}
	onclose={() => {
		// Das close-Ereignis kommt verzögert. Ist der Dialog inzwischen wieder offen
		// (schnelles Abbrechen und erneut Öffnen), darf es ihn nicht schließen.
		if (!dialog?.open) offen = false;
		// Ging der Dialog mitten in der Rückmeldung trotzdem zu (z. B. zweites
		// Escape, das der Browser nicht mehr verhindern lässt): Der Tipp gilt.
		if (timer !== undefined) abschliessen();
		else if (!perHauptknopf) onschliessen?.();
		perHauptknopf = false;
		fokusRetten();
	}}
	onclick={(e) => {
		// Klick auf den abgedunkelten Hintergrund schließt den Dialog.
		if (e.target === dialog) schliessen();
		else if (teileOffen && !(e.target as Element).closest('.leiste')) teileOffen = false;
	}}
>
	<div class="inhalt">
		<span class="griff" aria-hidden="true"></span>
		<div class="kopf" class:mit-icon={!!icon}>
			{#if icon}<span class="kachel" aria-hidden="true"><Icon name={icon} groesse={20} /></span
				>{/if}
			<div class="kopf-worte">
				<h2 id={titelId}>{titel}</h2>
				{#if erklaerung}<p class="erklaerung" id={textId}>{erklaerung}</p>{/if}
			</div>
		</div>
		{#if schritte}
			<div class="mitte">
				<SchrittLeiste lauf={schritte} bind:offen={teileOffen} onwahl={geheZu} />
				<div class="text" bind:this={inhaltText}>{@render children?.()}</div>
			</div>
		{:else if children}<div class="text">{@render children()}</div>{/if}
		{#if absage}<p class="absage" role="alert">{absage}</p>{/if}
		{#if fuss}<div class="fuss">{@render fuss()}</div>{/if}
		{#snippet hauptknopf()}
			<button
				type="button"
				class={['bestaetigen', rueckmeldung && `rm-${rueckmeldung}`]}
				class:gefaehrlich
				class:laeuft
				aria-disabled={laeuft || wartet || undefined}
				onclick={() => void bestaetigen()}
				>{#if rueckmeldung}<span class="bestaetigen-text">{bestaetigenText}</span><Rueckmeldung
						art={rueckmeldung}
						ton={RUECK_NEUTRAL.includes(rueckmeldung) ? 'neutral' : 'gut'}
						aktiv={laeuft}
					/>{:else}{wartet ? 'Einen Moment …' : bestaetigenText}{/if}</button
			>
		{/snippet}
		{#if schritte}
			<div class="knoepfe reihe">
				{#if schritte.frei}
					<span class="pfeile">
						<button
							type="button"
							class="abbrechen"
							aria-label="Voriger Teil"
							disabled={schritte.nr === 0}
							onclick={() => geheZu(schritte.nr - 1)}
							><Icon name="chevron-left" groesse={20} /></button
						><button
							type="button"
							class="abbrechen"
							aria-label="Nächster Teil"
							disabled={schritte.letzter}
							onclick={() => geheZu(schritte.nr + 1)}
							><Icon name="chevron-right" groesse={20} /></button
						>
					</span>
					<button type="button" class="abbrechen nur-breit" onclick={schliessen}
						>{abbrechenText}</button
					>
				{:else if schritte.nr > 0}
					<button
						type="button"
						class="abbrechen zurueck"
						aria-disabled={laeuft || undefined}
						onclick={() => !laeuft && geheZu(schritte.nr - 1)}>Zurück</button
					>
				{/if}
				{#if schritte.frei || schritte.letzter}{@render hauptknopf()}{:else}
					<button type="button" class="bestaetigen" onclick={weiter}>Weiter</button>
				{/if}
			</div>
		{:else if knoepfe}
			<div class="knoepfe">
				{#if abbrechen}<button
						type="button"
						class="abbrechen"
						aria-disabled={laeuft || undefined}
						onclick={schliessen}>{abbrechenText}</button
					>{/if}
				{@render hauptknopf()}
			</div>
		{/if}
		<button
			type="button"
			class="zu"
			aria-label="Schließen"
			aria-disabled={laeuft || undefined}
			onclick={schliessen}><Icon name="x" groesse={20} /></button
		>
		{#if rueckmeldung}<span class="unsichtbar" aria-live="polite"
				>{laeuft ? (ansage ?? RUECK_ANSAGE[rueckmeldung]) : ''}</span
			>{/if}
	</div>
</dialog>

<style>
	.absage {
		margin: 0;
		padding: 0 var(--abstand-5);
		color: var(--warnung);
		font-weight: 700;
		line-height: 1.5;
	}
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		--dialog-breite: 440px;
		width: min(var(--dialog-breite), calc(100vw - 32px));
		max-width: calc(100vw - 32px);
		max-height: calc(100dvh - 32px);
		overflow: hidden;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog[data-groesse='mittel'] {
		--dialog-breite: 640px;
	}
	dialog[data-groesse='gross'] {
		--dialog-breite: 880px;
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
		backdrop-filter: blur(2px);
	}
	/* Bewegung nur am Dialog selbst und ohne `transform`; bei reduced motion keine. */
	@media (prefers-reduced-motion: no-preference) {
		dialog[open] {
			animation: auf 0.18s ease-out;
		}
	}
	/* P9f2b: nur Deckkraft, keine Verschiebung (Designbild: kein transform). */
	@keyframes auf {
		from {
			opacity: 0;
		}
	}
	/* Titel und Knöpfe bleiben stehen, nur `.text` scrollt. */
	.inhalt {
		position: relative;
		box-sizing: border-box;
		max-height: inherit;
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.griff {
		display: none;
	}
	/* Kopf: Kachel, Titel und Erklärung; rechts Platz für den Schließen-Knopf. */
	.kopf {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding-right: 44px;
		min-width: 0;
	}
	dialog:not([data-groesse='klein']) .kopf {
		padding-bottom: var(--abstand-3);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.kachel {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		color: var(--akzent);
	}
	.kopf-worte {
		min-width: 0;
	}
	.erklaerung {
		margin: 2px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		line-height: 1.4;
	}
	.zu {
		position: absolute;
		top: var(--abstand-3);
		right: var(--abstand-3);
		display: grid;
		place-items: center;
		width: 44px;
		min-height: 44px;
		padding: 0;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
	}
	.zu:is(:hover, :active):not([aria-disabled='true']) {
		background: var(--akzent-hell);
		color: var(--text);
	}
	h2 {
		flex-shrink: 0;
		margin: 0;
		overflow-wrap: anywhere;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.text {
		min-height: 0;
		overflow-y: auto;
		/* Platz für den Fokusring (3 px + Abstand), sonst schneidet der Scroll-
		   Bereich ihn ab; der negative Rand hält den Inhalt an seiner Stelle. */
		padding: 6px 16px 6px 6px;
		/* Rechts weiter in den Dialogrand: Dort liegt der Scrollstrich, nicht auf den Feldern. */
		margin: -6px -16px -6px -6px;
		overscroll-behavior: contain;
		color: var(--text-leise);
		line-height: 1.55;
		container-type: inline-size;
	}
	/* P9f2b §0b.4: lange Formulare ab 760 px Dialogbreite in zwei Spalten. */
	:global(.dialog-spalten) {
		display: grid;
		gap: var(--abstand-5);
		min-width: 0;
	}
	:global(.dialog-spalten > *) {
		min-width: 0;
	}
	@container (min-width: 760px) {
		:global(.dialog-spalten) {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
	}
	/* Teile (30.12.): feste Höhe, damit die Knöpfe beim Weitergehen nicht springen. */
	dialog.mit-schritten {
		height: min(680px, calc(100dvh - 32px));
	}
	.mit-schritten .inhalt {
		height: 100%;
	}
	.mitte {
		flex: 1;
		min-height: 0;
		display: flex;
		gap: var(--abstand-5);
	}
	.mitte .text {
		flex: 1;
		min-width: 0;
	}
	.knoepfe.reihe {
		flex-wrap: nowrap;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.zurueck {
		margin-right: auto;
	}
	.pfeile {
		display: none;
		gap: var(--abstand-2);
		margin-right: auto;
	}
	.pfeile button {
		display: grid;
		place-items: center;
		width: 48px;
		padding: 0;
	}
	.pfeile button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	@media (max-width: 799px) {
		.mitte {
			flex-direction: column;
			gap: var(--abstand-3);
		}
		.pfeile {
			display: flex;
		}
	}
	.fuss {
		flex-shrink: 0;
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	.knoepfe {
		flex-shrink: 0;
		display: flex;
		gap: var(--abstand-2);
		justify-content: flex-end;
		flex-wrap: wrap;
		padding-top: var(--abstand-1);
	}
	/* Handy: Blatt unten, Knöpfe in voller Breite, Hauptknopf oben (nur Anzeige). */
	@media (max-width: 599px) {
		dialog {
			margin: auto auto 0;
			width: 100%;
			max-width: 100%;
			max-height: 85dvh;
			border-radius: var(--radius-gross) var(--radius-gross) 0 0;
		}
		@media (prefers-reduced-motion: no-preference) {
			dialog[open] {
				animation: auf 0.2s ease-out;
			}
		}
		.inhalt {
			padding: var(--abstand-2) var(--abstand-4)
				calc(var(--abstand-4) + env(safe-area-inset-bottom, 0px));
		}
		.griff {
			display: block;
			flex-shrink: 0;
			width: 40px;
			height: 4px;
			margin: 0 auto var(--abstand-1);
			border-radius: var(--radius-pille);
			background: var(--farbe-linie);
		}
		.knoepfe {
			flex-direction: column-reverse;
			flex-wrap: nowrap;
		}
		.knoepfe button {
			width: 100%;
		}
		dialog.mit-schritten {
			height: 88dvh;
			max-height: 88dvh;
		}
		.knoepfe.reihe {
			flex-direction: row;
		}
		.reihe > button {
			width: auto;
			flex: 1;
		}
		.reihe > .bestaetigen {
			flex: 2;
		}
		.pfeile button {
			width: 48px;
		}
		.nur-breit {
			display: none;
		}
	}
	/* Wie `Knopf.svelte` (B1 §5): 44 px, Hover/Aktiv nur als Farbe. */
	button {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.abbrechen {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.bestaetigen {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.bestaetigen.gefaehrlich {
		background: var(--warnung);
	}
	/* Rückmeldung am Hauptknopf: liegt über dem Knopf, Breite und Höhe bleiben. */
	.bestaetigen:is([class*='rm-']) {
		position: relative;
	}
	.bestaetigen-text {
		position: relative;
		transition: opacity 0.15s;
	}
	.bestaetigen.laeuft .bestaetigen-text {
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.bestaetigen-text {
			transition: none;
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
	.abbrechen:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.bestaetigen:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		background: var(--akzent-dunkel);
	}
	.bestaetigen.gefaehrlich:is(:hover, :active):not(:disabled, [aria-disabled='true']) {
		background: var(--warnung-dunkel);
	}
</style>
