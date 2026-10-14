<script lang="ts">
	import { statusText, type AnmeldeStatus } from '#lib/demo/aktionen.ts';

	let { status }: { status: AnmeldeStatus } = $props();
</script>

<span class="chip {status}">{statusText[status]}</span>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		white-space: nowrap;
	}
	.chip::before {
		content: '';
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: currentColor;
	}
	.offen {
		background: #e3f1e4;
		color: #1f5a24;
	}
	.fast-voll {
		background: #fcefc7;
		color: #6e4a00;
	}
	.warteliste {
		background: #fdecea;
		color: #8a1f17;
	}
	.geschlossen {
		background: var(--hintergrund);
		color: var(--text-leise);
	}
</style>
