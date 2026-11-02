<script lang="ts">
	/*
	 * Notruf- und Beratungsnummer, nur zum Lesen. Bewusst kein Knopf und kein
	 * tel:-Link: Kinder sollen nicht aus Versehen einen Notruf auslösen.
	 * Wer anrufen will, tippt die Nummer selbst ins Telefon.
	 */
	let {
		nummer,
		name,
		text,
		gross = false
	}: { nummer: string; name: string; text?: string; gross?: boolean } = $props();
</script>

<div class="nummer-karte" class:gross>
	<span class="nummer">{nummer}</span>
	<span class="text">
		<strong>{name}</strong>
		{#if text}<span>{text}</span>{/if}
	</span>
</div>

<style>
	.nummer-karte {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		height: 100%;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.nummer {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		line-height: 1;
		color: var(--farbe-wappen-rot);
		min-width: 52px;
		font-variant-numeric: tabular-nums;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-size: 14px;
	}
	/* Design-Runde B2 (F-46): ein Schild, kein Anruf-Knopf. */
	.gross {
		align-self: flex-start;
		border: 2px solid var(--farbe-wappen-rot);
		border-radius: var(--radius-mittel);
	}
	.gross .nummer {
		font-size: 40px;
	}
	.gross .text strong {
		font-size: 16px;
	}
</style>
