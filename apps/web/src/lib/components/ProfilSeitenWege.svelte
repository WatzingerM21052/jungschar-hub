<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Struktur-Audit 30.11., Nr. 8: Profil, Einstellungen und Konto & Sicherheit
	 * bleiben drei Seiten. Unter dem Kopf jeder Seite steht, was auf den beiden
	 * anderen zu finden ist, damit niemand raten muss.
	 */
	type Seite = 'profil' | 'einstellungen' | 'konto';
	let { aktuell }: { aktuell: Seite } = $props();

	const SEITEN: {
		id: Seite;
		pfad: '/profil' | '/einstellungen' | '/konto';
		titel: string;
		was: string;
		icon: IconName;
	}[] = [
		{ id: 'profil', pfad: '/profil', titel: 'Profil', was: 'Gruppen und Familie', icon: 'user' },
		{
			id: 'einstellungen',
			pfad: '/einstellungen',
			titel: 'Einstellungen',
			was: geraet.echt ? 'Aussehen, Listen, App' : 'Erinnerungen, App, Aussehen',
			icon: 'einstellungen'
		},
		{
			id: 'konto',
			pfad: '/konto',
			titel: 'Konto & Sicherheit',
			was: 'E-Mail, Passwort, Daten',
			icon: 'lock'
		}
	];
	const andere = $derived(SEITEN.filter((s) => s.id !== aktuell));
</script>

<nav class="wege" aria-label="Weitere Seiten zu deinem Konto">
	{#each andere as s (s.id)}
		<a href={resolve(s.pfad)}>
			<Icon name={s.icon} groesse={18} />
			<span><strong>{s.titel}</strong> {s.was}</span>
		</a>
	{/each}
</nav>

<style>
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: calc(-1 * var(--abstand-3)) 0 var(--abstand-4);
	}
	a {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
		color: var(--text-leise);
		font-size: var(--text-klein);
		text-decoration: none;
		transition: box-shadow 0.15s;
	}
	a:hover {
		box-shadow: inset 0 0 0 1.5px var(--akzent);
	}
	a:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	strong {
		color: var(--text);
	}
</style>
