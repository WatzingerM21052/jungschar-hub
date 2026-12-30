<script lang="ts" module>
	import type { Phase } from '#lib/demo/gruppenstunden.ts';
	/** Phase im Formular: mit festem Schlüssel fürs Verschieben, Spiele immer als Liste. */
	export type FormPhase = Omit<Phase, 'spiele'> & { schluessel: number; spiele: string[] };
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import SpieleWahl from './SpieleWahl.svelte';
	import RitualWahl from '#lib/components/rituale/RitualWahl.svelte';
	import type { Gruppenstunde } from '#lib/demo/gruppenstunden.ts';
	import type { Spiel } from '#lib/demo/spiele.ts';

	/*
	 * Eine Phase im Gruppenstunden-Formular (User 13.12.: „wie kann ich Spiele
	 * hinzufügen/entfernen?“). Kopfzeile mit Nummer, Titel, Minuten und
	 * Werkzeugen (nach oben, nach unten, entfernen), darunter was passiert und
	 * die verknüpften Spiele als kleine Karten mit ×.
	 *
	 * Die Spiele-Auswahl steckt in `SpieleWahl` (auch für Posten der
	 * Geländespiele).
	 */
	let {
		phase = $bindable(),
		nummer,
		anzahl,
		stunde,
		spiele,
		onbewegen,
		onentfernen,
		name = `Phase ${nummer}`,
		marke = String(nummer),
		fest = false,
		stelle = 'mitte',
		extra
	}: {
		/** Der Schlüssel bleibt beim Aufrufer (Reihenfolge), hier zählt nur der Inhalt. */
		phase: Omit<FormPhase, 'schluessel'>;
		nummer: number;
		anzahl: number;
		stunde: Pick<Gruppenstunde, 'alterVon' | 'alterBis' | 'ort' | 'abends'>;
		spiele: readonly Spiel[];
		onbewegen: (richtung: -1 | 1) => void;
		onentfernen: () => void;
		/** Wie die Station heißt, auch in den Bezeichnungen (Spielgeschichten: „Kapitel 2“, „Einstieg“). */
		name?: string;
		/** Was im runden Kästchen steht. */
		marke?: string;
		/** Ohne Verschieben und Entfernen (Ein- und Ausstieg einer Spielgeschichte). */
		fest?: boolean;
		/** Block D: wo die Phase steht, danach richtet sich die Ritual-Auswahl. */
		stelle?: 'einstieg' | 'abschluss' | 'mitte';
		/** Weitere Felder unter „Was passiert“ (z. B. Stichworte je Rolle). */
		extra?: Snippet;
	} = $props();

	const uid = $props.id();
</script>

<li class="phase">
	<div class="kopf">
		<span class="nr" aria-hidden="true">{marke}</span>
		<input
			class="titel"
			type="text"
			maxlength="40"
			autocomplete="off"
			placeholder="Titel, z. B. Ankommen"
			aria-label="{name}: Titel"
			bind:value={phase.titel}
		/>
		<div class="minuten">
			<label class="unsichtbar" for="ph-min-{uid}">{name}: Minuten</label>
			<Stepper
				id="ph-min-{uid}"
				bezeichnung="Minuten {name}"
				min={0}
				max={300}
				schrittweite={5}
				bind:wert={phase.minuten}
			/>
			<span class="einheit" aria-hidden="true">Min</span>
		</div>
		{#if !fest}
			<div class="werkzeug">
				<button
					type="button"
					class="werkzeug-knopf"
					data-bewegen="hoch"
					aria-label="{name} nach oben"
					title="Nach oben"
					disabled={nummer === 1}
					onclick={() => onbewegen(-1)}><Icon name="arrow-up" groesse={18} /></button
				>
				<button
					type="button"
					class="werkzeug-knopf"
					data-bewegen="runter"
					aria-label="{name} nach unten"
					title="Nach unten"
					disabled={nummer === anzahl}
					onclick={() => onbewegen(1)}><Icon name="arrow-down" groesse={18} /></button
				>
				<button
					type="button"
					class="werkzeug-knopf weg"
					aria-label="{name} entfernen"
					title="Entfernen"
					disabled={anzahl === 1}
					onclick={onentfernen}><Icon name="trash" groesse={18} /></button
				>
			</div>
		{/if}
	</div>

	<textarea
		rows="2"
		maxlength="600"
		placeholder="Was passiert? Kurz für die Leitung beschreiben."
		aria-label="{name}: Was passiert"
		bind:value={phase.text}></textarea>

	{@render extra?.()}

	<SpieleWahl
		bind:ids={phase.spiele}
		{name}
		{stunde}
		{spiele}
		minuten={Number(phase.minuten) || 0}
		onminuten={(n) => (phase.minuten = n)}
	/>
	<RitualWahl
		bind:ritual={phase.ritual}
		{name}
		{stelle}
		alterVon={stunde.alterVon}
		alterBis={stunde.alterBis}
	/>
</li>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-left: 4px solid var(--akzent);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		container-type: inline-size;
	}
	.kopf {
		display: grid;
		grid-template-columns: 32px minmax(0, 1fr) auto auto;
		grid-template-areas: 'nr titel minuten werkzeug';
		align-items: center;
		gap: var(--abstand-2);
	}
	/* Schmal (Handy): Titel über die volle Breite, Minuten und Werkzeuge darunter. */
	@container (max-width: 520px) {
		.kopf {
			grid-template-columns: 32px minmax(0, 1fr) auto;
			grid-template-areas:
				'nr titel titel'
				'. minuten werkzeug';
		}
	}
	/* Sehr schmal: Die Minuten brauchen auch den Platz unter der Nummer. */
	@container (max-width: 320px) {
		.kopf {
			grid-template-areas:
				'nr titel titel'
				'minuten minuten werkzeug';
		}
	}
	.nr {
		grid-area: nr;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
		font-size: 15px;
	}
	.titel {
		grid-area: titel;
	}
	.minuten {
		grid-area: minuten;
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.einheit {
		font-size: 14px;
		color: var(--text-leise);
	}
	.werkzeug {
		grid-area: werkzeug;
		display: flex;
		justify-content: flex-end;
		gap: 2px;
	}
	.werkzeug-knopf {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		padding: 0;
		border: none;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text-leise);
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.werkzeug-knopf:hover:not(:disabled) {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.werkzeug-knopf.weg:hover:not(:disabled) {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.werkzeug-knopf:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.werkzeug-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/* Gleiche Optik wie `Feld`, nur ohne sichtbares Label (Label per aria-label). */
	.titel,
	textarea {
		font: inherit;
		width: 100%;
		box-sizing: border-box;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		transition: border-color 0.2s ease;
	}
	.titel {
		font-weight: 700;
	}
	textarea {
		min-height: 72px;
		resize: vertical;
		line-height: 1.5;
	}
	:is(.titel, textarea):hover {
		border-color: color-mix(in srgb, var(--akzent) 45%, var(--farbe-linie));
	}
	:is(.titel, textarea):focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	::placeholder {
		color: var(--text-leise);
		font-weight: 400;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
