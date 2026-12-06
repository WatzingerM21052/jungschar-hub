<script lang="ts">
	let {
		id,
		label,
		beschreibung,
		an = $bindable(false),
		gesperrt = false,
		beschriebenVon
	}: {
		id: string;
		label: string;
		beschreibung?: string;
		an?: boolean;
		gesperrt?: boolean;
		/** IDs zusätzlicher Erklärungen außerhalb des Labels (`aria-describedby`). */
		beschriebenVon?: string;
	} = $props();
</script>

<div class="schalter-zeile">
	<label for={id} class="text">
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
