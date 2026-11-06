<script lang="ts">
	import { resolve } from '$app/paths';
	import Angemeldet from './Angemeldet.svelte';
	import Icon from './Icon.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { wortschatz } from '../wortschatz';
</script>

<!-- Kopfleiste am Handy: wer angemeldet ist, schneller Weg zu Hilfe & Schutz (Entwurf konten.html). -->
<header class="kopfleiste">
	<!-- Badge unter dem Namen, damit der Name bei 390 px nicht abgeschnitten wird. -->
	<div class="wer">
		<Angemeldet />
		<TestdatenHinweis />
	</div>
	<a class="hilfe" href={resolve('/hilfe')}>
		<Icon name="hilfe" groesse={18} />
		<span>{wortschatz.hilfe.name}</span>
	</a>
</header>

<style>
	.kopfleiste {
		/* Bündig am oberen Rand, volle Breite (Spez. §1.1). */
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--navigation);
	}
	.wer {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		min-width: 0;
	}
	.hilfe {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		flex-shrink: 0;
		border-radius: var(--radius-knopf);
		background: var(--hinweis);
		color: var(--farbe-tinte);
		font-weight: 700;
		font-size: 14px;
		text-decoration: none;
	}
</style>
