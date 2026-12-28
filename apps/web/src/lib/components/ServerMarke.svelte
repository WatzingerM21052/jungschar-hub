<script lang="ts">
	import { pwa } from '#lib/pwa/zustand.svelte.ts';
	import { speicherStatus, type Status } from '#lib/testraum/abgleich.svelte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import Erklaerung from './Erklaerung.svelte';
	import Icon from './Icon.svelte';

	/*
	 * Marke in der Kopfleiste, wenn Änderungen nicht am Server ankommen
	 * (Entscheidung 0005). Läuft alles, steht hier nichts. Ohne Netz und ohne
	 * wartende Änderungen genügt die Marke „Offline“.
	 */
	const BEGRIFF: Partial<
		Record<Status, 'serverWartet' | 'serverNichtVerbunden' | 'serverNichtAngenommen'>
	> = {
		wartet: 'serverWartet',
		'nicht-geladen': 'serverNichtVerbunden',
		abgelaufen: 'serverNichtVerbunden',
		'nicht-angenommen': 'serverNichtAngenommen'
	};
	const status = $derived(speicherStatus());
	const begriff = $derived(BEGRIFF[status]);
</script>

{#if begriff && (pwa.online || status !== 'nicht-geladen')}
	<Erklaerung {begriff}>
		{#snippet ausloeser(oeffnen)}
			<button
				type="button"
				class="marke server-marke"
				aria-haspopup="dialog"
				aria-label="{wortschatz[begriff].name}. Was heißt das?"
				onclick={oeffnen}
			>
				<Icon name="cloud-off" groesse={16} />
				<span class="wort">{wortschatz[begriff].name}</span>
			</button>
		{/snippet}
	</Erklaerung>
{/if}

<style>
	/* Sichtbar eine kleine Marke wie „Testdaten“, die Trefferfläche ist 44 px hoch. */
	.marke {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		flex-shrink: 0;
		border: none;
		font: inherit;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.5;
		color: var(--text);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 1.5px var(--farbe-tinte);
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		cursor: pointer;
		white-space: nowrap;
	}
	.marke::before {
		content: '';
		position: absolute;
		inset: -12px -4px;
	}
	.marke:is(:hover, :active) {
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	.marke:focus-visible {
		outline: 2px solid var(--akzent-text);
		outline-offset: 2px;
	}
	/* Schmale Kopfleiste: nur das Icon, damit Wortmarke, Glocke und Profil Platz behalten. */
	@media (max-width: 719px) {
		.wort {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.marke {
			padding: 4px 6px;
		}
	}
</style>
