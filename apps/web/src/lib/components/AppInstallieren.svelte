<script lang="ts">
	import { installieren, meineInstallLage } from '#lib/pwa/zustand.svelte.ts';
	import Icon from './Icon.svelte';
	import Knopf from './Knopf.svelte';

	/*
	 * Inhalt der Karte „App installieren“ in den Einstellungen (Rework P9e2,
	 * Spez. §3): Knopf, wo der Browser die Installation anbietet, sonst eine
	 * kurze Anleitung; installiert nur eine Bestätigung.
	 */
	const lage = $derived(meineInstallLage());
</script>

{#if lage === 'installiert'}
	<p class="zeile">
		<span class="gut"><Icon name="circle-check" groesse={22} /></span>
		Der Jungschar-Hub ist auf diesem Gerät installiert.
	</p>
{:else if lage === 'angebot'}
	<div>
		<Knopf variante="haupt" onclick={installieren}>
			<span class="im-knopf"><Icon name="download" groesse={20} />Installieren</span>
		</Knopf>
	</div>
{:else if lage === 'ios'}
	<ol class="schritte">
		<li>
			<span class="nr" aria-hidden="true">1</span>
			<span>Tippe unten auf <strong>Teilen</strong> <Icon name="share" groesse="1em" /></span>
		</li>
		<li>
			<span class="nr" aria-hidden="true">2</span>
			<span>Wähle <strong>Zum Home-Bildschirm</strong></span>
		</li>
	</ol>
{:else}
	<p class="zeile">
		Im Menü deines Browsers findest du „App installieren“ oder „Zum Startbildschirm hinzufügen“.
	</p>
{/if}
<p class="leise">
	Installiert startet der Jungschar-Hub wie eine App und funktioniert auch ohne Internet.
</p>

<style>
	p {
		margin: 0;
		line-height: 1.5;
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.gut {
		display: inline-flex;
		flex-shrink: 0;
		color: var(--akzent);
	}
	.im-knopf {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.schritte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.schritte li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 32px;
	}
	.nr {
		flex-shrink: 0;
		display: inline-grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--hintergrund);
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
</style>
