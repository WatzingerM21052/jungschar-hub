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
		gap: 14px;
		height: 100%;
		padding: 14px 16px;
		border-radius: 18px;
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
		gap: 2px;
		font-size: 14px;
	}
	.gross {
		align-self: flex-start;
		background: var(--farbe-wappen-rot);
		color: #ffffff;
		border-radius: 20px;
	}
	.gross .nummer {
		color: #ffffff;
		font-size: 40px;
	}
	.gross .text strong {
		font-size: 16px;
	}
</style>
