<script lang="ts" module>
	/** Ab hier wird angesagt: die letzten 10 %, mindestens die letzten 20 Zeichen. */
	export const ansageAb = (max: number) => Math.max(20, Math.ceil(max * 0.1));

	/** Ansage für Screenreader; leer, solange noch genug Platz ist. */
	export function zaehlerAnsage(laenge: number, max: number): string {
		const rest = max - laenge;
		if (rest < 0) return `${-rest} Zeichen zu viel`;
		if (rest > ansageAb(max)) return '';
		return `Noch ${rest} Zeichen`;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	/*
	 * Formularfeld mit Beschriftung, Hilfetext und Fehlermeldung. Das Eingabeelement
	 * kommt als Snippet und bekommt die passenden ARIA-Attribute mit, damit
	 * Screenreader Hilfe und Fehler vorlesen.
	 *
	 * `zaehler`: Bei Feldern mit Höchstlänge sagt ein Screenreader den Rest an,
	 * aber erst kurz vor der Grenze und mit kurzer Verzögerung nach dem Tippen,
	 * nicht bei jedem Tastendruck (wie die GOV.UK-Zeichenzählung). Der sichtbare
	 * Zähler bleibt im Hilfetext.
	 */
	let {
		id,
		label,
		hilfe,
		fehler,
		pflicht = false,
		zaehler,
		children
	}: {
		id: string;
		label: string;
		hilfe?: string;
		fehler?: string;
		pflicht?: boolean;
		zaehler?: { laenge: number; max: number };
		children: Snippet<[{ id: string; 'aria-describedby'?: string; 'aria-invalid'?: 'true' }]>;
	} = $props();

	const beschrieben = $derived(
		[hilfe ? `${id}-hilfe` : '', fehler ? `${id}-fehler` : ''].filter(Boolean).join(' ') ||
			undefined
	);

	let ansage = $state('');
	$effect(() => {
		if (!zaehler) return;
		const text = zaehlerAnsage(zaehler.laenge, zaehler.max);
		const t = setTimeout(() => (ansage = text), 800);
		return () => clearTimeout(t);
	});
</script>

<div class="feld" class:fehlerhaft={!!fehler}>
	<label for={id}
		>{label}{#if !pflicht}<span class="optional">&nbsp;(freiwillig)</span>{/if}</label
	>
	{@render children({
		id,
		'aria-describedby': beschrieben,
		'aria-invalid': fehler ? 'true' : undefined
	})}
	{#if hilfe}<span class="hilfe" id="{id}-hilfe">{hilfe}</span>{/if}
	{#if fehler}<span class="fehler" id="{id}-fehler">{fehler}</span>{/if}
	{#if zaehler}<span class="vorlesen" aria-live="polite">{ansage}</span>{/if}
</div>

<style>
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	label {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.optional {
		font-weight: 400;
		color: var(--text-leise);
	}
	.feld :global(input),
	.feld :global(textarea) {
		font: inherit;
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		/* Fehlerfarbe kommt weich statt hart (User 28.11.). */
		transition: border-color 0.2s ease;
	}
	.feld :global(textarea) {
		min-height: 140px;
		resize: vertical;
		line-height: 1.5;
	}
	.feld :global(:is(input, textarea):focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.fehlerhaft :global(:is(input, textarea)) {
		border-color: var(--warnung);
	}
	.hilfe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
	@media (prefers-reduced-motion: no-preference) {
		.fehler {
			animation: fehler-ein 0.2s ease-out;
		}
	}
	@keyframes fehler-ein {
		from {
			opacity: 0;
			translate: 0 -3px;
		}
	}
	/* Fest: Der Text bleibt lesbar, aber es schaut nicht zum Hineinschreiben aus. */
	.feld :global(:is(input, textarea):disabled) {
		border-style: dashed;
		background: var(--flaeche-zart);
		color: var(--text-leise);
		-webkit-text-fill-color: currentColor;
		opacity: 1;
	}
</style>
