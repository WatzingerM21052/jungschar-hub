<script lang="ts">
	import { resolve } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import Icon from './Icon.svelte';
</script>

<!-- Kopfleiste am Handy: Logo und schneller Weg zu Hilfe & Kinderschutz. -->
<header class="kopfleiste">
	<a class="marke" href={resolve('/')}>
		<img src={zeichen} alt="" width="30" height="31" />
		<span>Jungschar-Hub</span>
	</a>
	<a class="hilfe" href={resolve('/hilfe')} aria-label="Hilfe und Kinderschutz">
		<Icon name="hilfe" groesse={20} />
		<span>Hilfe</span>
	</a>
</header>

<style>
	.kopfleiste {
		position: sticky;
		top: 0;
		z-index: 9;
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: calc(10px + env(safe-area-inset-top, 0px)) 16px 10px;
		background: color-mix(in srgb, var(--hintergrund) 88%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}
	.marke {
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--text);
		text-decoration: none;
		font-family: var(--schrift-anzeige);
		font-size: 20px;
		min-height: 44px;
	}
	.hilfe {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--farbe-wappen-rot);
		font-weight: 700;
		font-size: 14px;
		text-decoration: none;
	}
</style>
