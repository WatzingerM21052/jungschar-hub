<script lang="ts">
	import { resolve } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import Angemeldet from './Angemeldet.svelte';
	import Icon from './Icon.svelte';
</script>

<!-- Kopfleiste am Handy: Bildzeichen, wer angemeldet ist, schneller Weg zu Hilfe & Kinderschutz. -->
<header class="kopfleiste">
	<a class="marke" href={resolve(konten[demo.rolle].start)} aria-label="Jungschar-Hub, Startseite">
		<img src={zeichen} alt="" width="30" height="31" />
	</a>
	<Angemeldet />
	<a class="hilfe" href={resolve('/hilfe')} aria-label="Hilfe und Kinderschutz">
		<Icon name="hilfe" groesse={20} />
		<span>Hilfe</span>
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
		gap: 12px;
		padding: calc(6px + env(safe-area-inset-top, 0px)) 16px 6px;
		background: var(--flaeche);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.kopfleiste > :global(.angemeldet) {
		flex: 1;
	}
	.marke {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		flex-shrink: 0;
	}
	.hilfe {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pille);
		flex-shrink: 0;
		background: #fdecea;
		color: var(--farbe-wappen-rot);
		font-weight: 700;
		font-size: 14px;
		text-decoration: none;
	}
</style>
