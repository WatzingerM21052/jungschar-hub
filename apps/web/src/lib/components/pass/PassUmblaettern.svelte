<script lang="ts">
	import { jahrText, type PassBlatt } from '#lib/pass/blaetter.ts';

	/*
	 * Vor und zurück für Aufnähertuch und Album (Pass-Rework 12.12.): Die
	 * Pfeile nennen das Ziel („2024/25“ oder „Blatt 2“), dazwischen Punkte,
	 * solange es wenige Blätter sind. `ton` passt die Farben an den Grund an.
	 */
	let {
		blaetter,
		index,
		was,
		ton = 'hell',
		wort = 'Blatt',
		ongehe
	}: {
		blaetter: PassBlatt[];
		index: number;
		/** „Im Tuch blättern“ */
		was: string;
		ton?: 'hell' | 'dunkel';
		/** Wie ein Blatt heißt: „Blatt“, „Tuch“, „Seite“. */
		wort?: string;
		ongehe: (index: number) => void;
	} = $props();

	const blatt = $derived(blaetter[index]);
	const ziel = (i: number) => {
		const b = blaetter[i];
		if (!b || !blatt) return '';
		return b.jahr !== blatt.jahr ? jahrText(b.jahr) : `${wort} ${b.nr + 1}`;
	};
</script>

{#if blaetter.length > 1}
	<nav class={['umblaettern', ton]} aria-label={was}>
		<button
			type="button"
			disabled={index === 0}
			aria-label={index > 0 ? `Zurück zu ${ziel(index - 1)}` : 'Zurück'}
			onclick={() => ongehe(index - 1)}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
			<span>{ziel(index - 1)}</span>
		</button>
		{#if blaetter.length <= 7}
			<span class="punkte" aria-hidden="true">
				{#each blaetter, i (i)}<span class:an={i === index}></span>{/each}
			</span>
		{:else if blatt}
			<span class="wo"
				>{jahrText(blatt.jahr)}{#if blatt.imJahr > 1}&nbsp;· {wort} {blatt.nr + 1}{/if}</span
			>
		{/if}
		<button
			type="button"
			disabled={index === blaetter.length - 1}
			aria-label={index < blaetter.length - 1 ? `Weiter zu ${ziel(index + 1)}` : 'Weiter'}
			onclick={() => ongehe(index + 1)}
		>
			<span>{ziel(index + 1)}</span>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
		</button>
	</nav>
{/if}

<style>
	.umblaettern {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 44px;
		min-height: 44px;
		padding: 0 16px;
		border-radius: var(--radius-pille);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	button:disabled {
		visibility: hidden;
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.hell button {
		border: 0;
		background: transparent;
		color: #4e6567;
	}
	.hell button:hover:not(:disabled) {
		background: rgb(1 154 170 / 0.1);
		color: #0b4a50;
	}
	.dunkel button {
		border: 1px solid rgb(241 231 210 / 0.35);
		background: rgb(7 37 40 / 0.6);
		color: #f1e7d2;
	}
	.dunkel button:hover:not(:disabled) {
		background: rgb(7 37 40 / 0.85);
	}
	.dunkel button:focus-visible {
		outline-color: #fdc638;
	}
	.punkte {
		display: flex;
		gap: 6px;
	}
	.punkte span {
		width: 8px;
		height: 8px;
		border-radius: var(--radius-pille);
		transition: width 0.2s;
	}
	.hell .punkte span {
		background: #c9d6d5;
	}
	.hell .punkte span.an {
		width: 22px;
		background: #007883;
	}
	.dunkel .punkte span {
		background: rgb(241 231 210 / 0.35);
	}
	.dunkel .punkte span.an {
		width: 22px;
		background: #fdc638;
	}
	.wo {
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.hell .wo {
		color: #4e6567;
	}
	.dunkel .wo {
		color: #f1e7d2;
	}

	/* Nachts auch auf hellem Grund die helle Schrift (Leiste ist dann dunkel). */
	:global(:root[data-modus='dunkel']) .hell button {
		color: #c9d6d5;
	}
	:global(:root[data-modus='dunkel']) .hell button:hover:not(:disabled) {
		background: rgb(95 196 203 / 0.14);
		color: #eef4f3;
	}
	:global(:root[data-modus='dunkel']) .hell .punkte span {
		background: #3c5254;
	}
	:global(:root[data-modus='dunkel']) .hell .punkte span.an {
		background: #5fc4cb;
	}
	:global(:root[data-modus='dunkel']) .hell .wo {
		color: #c9d6d5;
	}
</style>
