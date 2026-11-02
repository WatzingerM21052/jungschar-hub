<script lang="ts">
	import {
		meldungen,
		meldungFortsetzen,
		meldungPausieren,
		meldungRueckgaengig
	} from '#lib/meldung.svelte.ts';

	// Fokus verlässt die Meldung erst, wenn er nicht in ein Kind-Element wandert.
	function fokusRaus(e: FocusEvent, id: number) {
		const ziel = e.relatedTarget as Node | null;
		if (!ziel || !(e.currentTarget as HTMLElement).contains(ziel)) meldungFortsetzen(id);
	}
</script>

<div class="meldungen" role="status" aria-live="polite">
	{#each meldungen.liste as m (m.id)}
		<div
			class="meldung"
			role="group"
			aria-label="Meldung"
			class:pausiert={m.pausiert}
			style="--dauer: {m.dauer}ms"
			onmouseenter={() => meldungPausieren(m.id)}
			onmouseleave={() => meldungFortsetzen(m.id)}
			onfocusin={() => meldungPausieren(m.id)}
			onfocusout={(e) => fokusRaus(e, m.id)}
		>
			<p>{m.text}</p>
			{#if m.rueckgaengig}
				<button type="button" onclick={() => meldungRueckgaengig(m.id)}>Rückgängig</button>
				<span class="zeit" aria-hidden="true"></span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.meldungen {
		position: fixed;
		left: 50%;
		bottom: calc(80px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		z-index: 30;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		width: min(440px, calc(100vw - 32px));
		pointer-events: none;
	}
	@media (min-width: 960px) {
		.meldungen {
			bottom: 28px;
		}
	}
	.meldung {
		position: relative;
		overflow: hidden;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		background: var(--navigation);
		color: var(--akzent-text);
		padding: var(--abstand-1) var(--abstand-2) var(--abstand-1) var(--abstand-4);
		min-height: 52px;
		border-radius: var(--radius-mittel);
		font-weight: 500;
		box-shadow: 0 12px 30px rgba(11, 74, 80, 0.3);
		animation: rein 0.2s ease-out;
		pointer-events: auto;
	}
	p {
		margin: 0;
		flex: 1;
		padding: var(--abstand-2) 0;
	}
	button {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--hinweis);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.zeit {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 3px;
		width: 100%;
		background: var(--hinweis);
		transform-origin: left;
		animation: ablauf var(--dauer) linear forwards;
	}
	.pausiert .zeit {
		animation-play-state: paused;
	}
	@keyframes rein {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
	@keyframes ablauf {
		to {
			transform: scaleX(0);
		}
	}
</style>
