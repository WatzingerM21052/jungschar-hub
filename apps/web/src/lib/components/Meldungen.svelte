<script lang="ts">
	import { meldungen } from '#lib/meldung.svelte.ts';
</script>

<div class="meldungen" role="status" aria-live="polite">
	{#each meldungen.liste as m (m.id)}
		<p class="meldung">{m.text}</p>
	{/each}
</div>

<style>
	.meldungen {
		position: fixed;
		left: 50%;
		bottom: calc(96px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		z-index: 30;
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: min(440px, calc(100vw - 32px));
		pointer-events: none;
	}
	@media (min-width: 960px) {
		.meldungen {
			bottom: 28px;
		}
	}
	.meldung {
		margin: 0;
		background: var(--navigation);
		color: #ffffff;
		padding: 14px 18px;
		border-radius: 18px;
		font-weight: 500;
		box-shadow: 0 12px 30px rgba(11, 74, 80, 0.3);
		animation: rein 0.2s ease-out;
	}
	@keyframes rein {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
</style>
