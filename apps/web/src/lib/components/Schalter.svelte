<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	let {
		id,
		label,
		beschreibung,
		an = $bindable(false),
		gesperrt = false,
		beschriebenVon,
		icon,
		dicht = false
	}: {
		id: string;
		label: string;
		beschreibung?: string;
		an?: boolean;
		gesperrt?: boolean;
		/** IDs zusätzlicher Erklärungen außerhalb des Labels (`aria-describedby`). */
		beschriebenVon?: string;
		/** Symbol vor dem Titel. */
		icon?: IconName;
		/** Niedrige Zeilen für lange Listen ohne Beschreibung. */
		dicht?: boolean;
	} = $props();
</script>

<div class="schalter-zeile" class:dicht>
	<label for={id} class="text" class:mit-icon={icon} class:doppelt={icon && beschreibung}>
		{#if icon}<Icon name={icon} groesse={20} />{/if}
		<strong>{label}</strong>
		{#if beschreibung}<span>{beschreibung}</span>{/if}
	</label>
	<input
		{id}
		type="checkbox"
		role="switch"
		bind:checked={an}
		disabled={gesperrt}
		aria-describedby={beschriebenVon || undefined}
	/>
</div>

<style>
	.schalter-zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-4);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	/* Als erste Zeile einer Karte ohne Linie darüber (Nacht-Durchsicht 6.12., Einstellungen). */
	.schalter-zeile:first-child {
		border-top: none;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		cursor: pointer;
	}
	.dicht {
		padding: 0;
	}
	.dicht .text {
		flex: 1;
		min-height: 44px;
		justify-content: center;
	}
	.text.mit-icon {
		flex-direction: row;
		align-items: center;
		justify-content: flex-start;
		gap: var(--abstand-3);
	}
	/* Mit Symbol und Beschreibung: das Symbol links über beide Zeilen. */
	.text.doppelt {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0 var(--abstand-3);
	}
	.doppelt :global(.icon) {
		grid-row: span 2;
	}
	.mit-icon :global(.icon) {
		color: var(--akzent);
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	input {
		appearance: none;
		flex-shrink: 0;
		width: 52px;
		height: 30px;
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
		position: relative;
		cursor: pointer;
		transition: background 0.15s ease;
		margin: 0;
	}
	input::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--flaeche);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
		transition: transform 0.15s ease;
	}
	input:checked {
		background: var(--akzent);
	}
	input:checked::after {
		transform: translateX(22px);
	}
	input:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
