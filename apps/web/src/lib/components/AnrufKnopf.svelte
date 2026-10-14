<script lang="ts">
	import { tick } from 'svelte';

	/*
	 * Telefonnummer mit Rückfrage: Der erste Tipp wählt nie direkt, damit niemand
	 * (vor allem Kinder) aus Versehen einen Notruf auslöst.
	 */
	let {
		nummer,
		name,
		text,
		gross = false
	}: { nummer: string; name: string; text?: string; gross?: boolean } = $props();

	let offen = $state(false);
	let bestaetigen = $state<HTMLAnchorElement>();
	const panelId = $derived(`anruf-${nummer}`);

	async function oeffnen() {
		offen = true;
		await tick();
		bestaetigen?.focus();
	}

	function tasten(e: KeyboardEvent) {
		if (e.key === 'Escape') offen = false;
	}
</script>

<div class="anruf" class:gross>
	<button
		type="button"
		class="knopf"
		aria-expanded={offen}
		aria-controls={panelId}
		onclick={() => (offen ? (offen = false) : oeffnen())}
	>
		<span class="nummer">{nummer}</span>
		<span class="text">
			<strong>{name}</strong>
			{#if text}<span>{text}</span>{/if}
		</span>
	</button>

	{#if offen}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="rueckfrage" id={panelId} onkeydown={tasten}>
			<p><strong>{nummer}</strong> jetzt anrufen?</p>
			<div class="knoepfe">
				<a bind:this={bestaetigen} class="anrufen" href="tel:{nummer}">Anrufen</a>
				<button type="button" class="abbrechen" onclick={() => (offen = false)}>Abbrechen</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.anruf {
		display: flex;
		flex-direction: column;
		gap: 8px;
		height: 100%;
	}
	.knopf {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 16px;
		border: none;
		border-radius: 18px;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.nummer {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		line-height: 1;
		color: var(--farbe-wappen-rot);
		min-width: 52px;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 14px;
	}
	.gross .knopf {
		background: var(--farbe-wappen-rot);
		color: #ffffff;
		border-radius: 20px;
		align-self: flex-start;
		flex: none;
	}
	.gross .nummer {
		color: #ffffff;
		font-size: 40px;
	}
	.gross .text strong {
		font-size: 16px;
	}
	.rueckfrage {
		background: #fdecea;
		color: #7a1c14;
		border-radius: 16px;
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.rueckfrage p {
		margin: 0;
	}
	.knoepfe {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.anrufen,
	.abbrechen {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
		display: inline-flex;
		align-items: center;
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}
	.anrufen {
		background: var(--farbe-wappen-rot);
		color: #ffffff;
	}
	.abbrechen {
		border: 1.5px solid #c99a95;
		background: #ffffff;
		color: #7a1c14;
	}
</style>
