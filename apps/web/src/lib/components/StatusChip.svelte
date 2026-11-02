<script lang="ts">
	import { statusText, type AnmeldeStatus } from '#lib/demo/aktionen.ts';

	let { status }: { status: AnmeldeStatus } = $props();
</script>

<span class="chip {status}">{statusText[status]}</span>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: var(--abstand-1) var(--abstand-2);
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
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.fast-voll {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.warteliste {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.geschlossen {
		background: var(--hintergrund);
		color: var(--text-leise);
	}
</style>
