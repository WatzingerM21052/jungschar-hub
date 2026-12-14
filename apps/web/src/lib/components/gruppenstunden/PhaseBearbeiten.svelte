<script lang="ts" module>
	import type { Phase } from '#lib/demo/gruppenstunden.ts';
	/** Phase im Formular: mit festem Schlüssel fürs Verschieben, Spiele immer als Liste. */
	export type FormPhase = Omit<Phase, 'spiele'> & { schluessel: number; spiele: string[] };
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import {
		ORT_TEXT,
		spielMinuten,
		spielPasst,
		type Gruppenstunde
	} from '#lib/demo/gruppenstunden.ts';
	import type { Spiel } from '#lib/demo/spiele.ts';

	/*
	 * Eine Phase im Gruppenstunden-Formular (User 13.12.: „wie kann ich Spiele
	 * hinzufügen/entfernen?“). Kopfzeile mit Nummer, Titel, Minuten und
	 * Werkzeugen (nach oben, nach unten, entfernen), darunter was passiert und
	 * die verknüpften Spiele als kleine Karten mit ×.
	 *
	 * „Spiel hinzufügen“ öffnet eine Suche mit Vorschlagsliste (höchstens 60,
	 * passende Spiele zuerst). Passt ein Spiel nicht ganz (Alter, Ort,
	 * Dunkelheit), steht der Grund gleich an seiner Karte; brauchen die Spiele
	 * mehr Minuten als die Phase hat, gibt es einen Knopf zum Verlängern.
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
		extra
	}: {
		phase: FormPhase;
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
		/** Weitere Felder unter „Was passiert“ (z. B. Stichworte je Rolle). */
		extra?: Snippet;
	} = $props();

	const uid = $props.id();
	const verknuepft = $derived(
		phase.spiele.map((id) => ({ id, spiel: spiele.find((s) => s.id === id) }))
	);
	const brauchen = $derived(spielMinuten(phase, spiele));
	const minuten = $derived(Number(phase.minuten) || 0);

	const PASST = 'Passt zur Stunde';
	const NICHT_GANZ = 'Passt nicht ganz';
	const vorschlaege = $derived.by(() => {
		const frei = spiele.filter((s) => !phase.spiele.includes(s.id));
		const passt = frei.filter((s) => spielPasst(s, stunde).length === 0);
		const rest = frei.filter((s) => !passt.includes(s));
		const sortiert = (l: Spiel[]) => [...l].sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
		return [
			...sortiert(passt).map((s) => ({ wert: s.titel, gruppe: PASST })),
			...sortiert(rest).map((s) => ({ wert: s.titel, gruppe: NICHT_GANZ }))
		];
	});

	let suchen = $state(false);
	let suche = $state('');
	let hinzuKnopf = $state<HTMLButtonElement>();
	let sucheWurzel = $state<HTMLElement>();

	async function sucheOeffnen() {
		suche = '';
		suchen = true;
		await tick();
		sucheWurzel?.querySelector<HTMLInputElement>('input')?.focus();
	}
	async function sucheSchliessen() {
		suchen = false;
		await tick();
		hinzuKnopf?.focus();
	}
	function hinzufuegen(titel: string) {
		const spiel = spiele.find((s) => s.titel === titel);
		if (spiel && !phase.spiele.includes(spiel.id)) phase.spiele.push(spiel.id);
		void sucheSchliessen();
	}
	async function entfernen(i: number) {
		phase.spiele.splice(i, 1);
		await tick();
		// Fokus auf das nächste ×, sonst auf „Spiel hinzufügen“.
		const kreuze = Array.from(
			document.querySelectorAll<HTMLButtonElement>(`[data-phase="${uid}"] .spiel-weg`)
		);
		(kreuze[i] ?? kreuze[i - 1] ?? hinzuKnopf)?.focus();
	}
</script>

<li class="phase" data-phase={uid}>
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

	<div class="spiele">
		{#if verknuepft.length}
			<ul class="spiel-liste" aria-label="Spiele in {name}">
				{#each verknuepft as v, i (v.id)}
					{@const probleme = v.spiel ? spielPasst(v.spiel, stunde) : []}
					<li class="spiel" class:warnt={!v.spiel || probleme.length > 0}>
						<span class="spiel-icon" aria-hidden="true"><Icon name="spiele" groesse={18} /></span>
						<span class="spiel-text">
							{#if v.spiel}
								<b>{v.spiel.titel}</b>
								<span class="meta"
									>{v.spiel.dauer} Min · {v.spiel.alterVon}–{v.spiel.alterBis} J. · {ORT_TEXT[
										v.spiel.ort
									]}</span
								>
								{#each probleme as p (p.art)}
									<span class="grund"
										><Icon name="triangle-alert" groesse={14} /> Passt nicht ganz: {p.text}</span
									>
								{/each}
							{:else}
								<b>Spiel nicht mehr in der Sammlung</b>
								<span class="grund"
									><Icon name="triangle-alert" groesse={14} /> Bitte entfernen.</span
								>
							{/if}
						</span>
						<button
							type="button"
							class="spiel-weg"
							aria-label="{v.spiel?.titel ?? 'Spiel'} aus {name} entfernen"
							title="Entfernen"
							onclick={() => entfernen(i)}><Icon name="x" groesse={18} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}

		{#if brauchen > minuten}
			<p class="zeit-hinweis" role="status">
				<Icon name="clock" groesse={16} />
				<span>Die Spiele brauchen etwa {brauchen} Min, die Phase hat {minuten}.</span>
				<button type="button" class="leise" onclick={() => (phase.minuten = brauchen)}
					>Auf {brauchen} Min stellen</button
				>
			</p>
		{/if}

		{#if suchen}
			<!-- Escape ohne offene Liste schließt nur die Suche, nicht den ganzen Dialog.
			     Die Taste kommt vom Suchfeld darin (Bubbling), die Gruppe selbst ist nicht bedienbar. -->
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div
				class="spiel-suche"
				bind:this={sucheWurzel}
				role="group"
				aria-label="Spiel für {name} suchen"
				onkeydown={(e) => {
					if (e.key === 'Escape' && !e.defaultPrevented) {
						e.preventDefault();
						e.stopPropagation();
						void sucheSchliessen();
					}
				}}
			>
				<Auswahlfeld
					icon="search"
					aria-label="Spiel suchen ({name})"
					listeName="Spiele aus der Sammlung"
					placeholder="Spiel suchen …"
					{vorschlaege}
					bind:wert={suche}
					onwahl={hinzufuegen}
				/>
				<button
					type="button"
					class="werkzeug-knopf"
					aria-label="Suche schließen"
					onclick={sucheSchliessen}><Icon name="x" groesse={18} /></button
				>
			</div>
		{:else}
			<button type="button" class="hinzu-spiel" bind:this={hinzuKnopf} onclick={sucheOeffnen}>
				<Icon name="plus" groesse={16} /> Spiel hinzufügen
			</button>
		{/if}
	</div>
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
	.werkzeug-knopf,
	.spiel-weg {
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
	.werkzeug-knopf:hover:not(:disabled),
	.spiel-weg:hover {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.werkzeug-knopf.weg:hover:not(:disabled),
	.spiel-weg:hover {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.werkzeug-knopf:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.werkzeug-knopf:focus-visible,
	.spiel-weg:focus-visible,
	.hinzu-spiel:focus-visible,
	.leise:focus-visible {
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
	.spiele {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.spiel-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.spiel {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		padding: 4px 4px 4px var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		border: 1px solid transparent;
	}
	.spiel.warnt {
		background: var(--hinweis-flaeche);
		border-color: color-mix(in srgb, var(--hinweis-text) 30%, transparent);
	}
	.spiel-icon {
		display: flex;
		color: var(--akzent);
	}
	.spiel.warnt .spiel-icon {
		color: var(--hinweis-text);
	}
	.spiel-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.3;
	}
	.spiel-text b {
		overflow-wrap: anywhere;
	}
	.meta {
		font-size: 13px;
		color: var(--text-leise);
	}
	.grund {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 13px;
		color: var(--hinweis-text);
		font-weight: 600;
	}
	.zeit-hinweis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px var(--abstand-2);
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: 14px;
	}
	.zeit-hinweis span {
		flex: 1;
		min-width: 12em;
	}
	.leise {
		min-height: 36px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid currentColor;
		border-radius: var(--radius-pille);
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.hinzu-spiel {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		font-size: 14px;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.hinzu-spiel:hover {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	.spiel-suche {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-1);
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
