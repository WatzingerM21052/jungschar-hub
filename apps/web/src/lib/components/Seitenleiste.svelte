<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import RollenSchalter from './RollenSchalter.svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		fussNavigation,
		istAktiv,
		leitungNavigation,
		ohneBasis,
		pcNavigation
	} from '#lib/navigation.ts';

	const pfadOhneBasis = $derived(ohneBasis(page.url.pathname, resolve('/')));
</script>

<nav class="seitenleiste" aria-label="Hauptnavigation">
	<a class="marke" href={resolve('/')}>
		<span class="logo"><img src={zeichen} alt="" width="34" height="35" /></span>
		<span class="marke-text">
			<span class="name">Jungschar-Hub</span>
			<span class="ort">Hofkirchen a. d. Trattnach</span>
			<span class="wappen" aria-hidden="true"><i></i><i></i><i></i></span>
		</span>
	</a>

	{#each pcNavigation as gruppe (gruppe.titel ?? 'haupt')}
		{#if gruppe.titel}<span class="gruppe">{gruppe.titel}</span>{/if}
		{#each gruppe.eintraege as eintrag (eintrag.id)}
			<a
				href={resolve(eintrag.pfad as '/')}
				class:aktiv={istAktiv(eintrag.pfad, pfadOhneBasis)}
				aria-current={istAktiv(eintrag.pfad, pfadOhneBasis) ? 'page' : undefined}
			>
				<Icon name={eintrag.icon} groesse={20} />{eintrag.label}
			</a>
		{/each}
	{/each}

	{#if demo.rolle === 'leitung'}
		<span class="gruppe">Leitung</span>
		{#each leitungNavigation as eintrag (eintrag.id)}
			{@const aktiv = istAktiv(eintrag.pfad, pfadOhneBasis, eintrag.exakt)}
			<a href={resolve(eintrag.pfad as '/')} class:aktiv aria-current={aktiv ? 'page' : undefined}>
				<Icon name={eintrag.icon} groesse={20} />{eintrag.label}
			</a>
		{/each}
	{/if}

	<div class="fuss">
		<div class="rolle"><RollenSchalter dunkel /></div>
		{#each fussNavigation as eintrag (eintrag.id)}
			<a
				href={resolve(eintrag.pfad as '/')}
				class:hilfe={eintrag.id === 'hilfe'}
				class:aktiv={istAktiv(eintrag.pfad, pfadOhneBasis)}
				aria-current={istAktiv(eintrag.pfad, pfadOhneBasis) ? 'page' : undefined}
			>
				<Icon name={eintrag.icon} groesse={20} />{eintrag.label}
			</a>
		{/each}
	</div>
</nav>

<style>
	.seitenleiste {
		display: flex;
		flex-direction: column;
		gap: 2px;
		background: var(--navigation);
		color: var(--navigation-text);
		border-radius: 28px;
		padding: 26px 14px;
		min-height: calc(100vh - 32px);
		/* Nie höher als das Fenster: sonst wären Hilfe und Einstellungen unten nicht erreichbar. */
		max-height: calc(100vh - 32px);
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
		position: sticky;
		top: 16px;
	}
	.marke {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 0 8px 22px;
		min-height: 0;
		border-radius: 0;
	}
	.marke:hover {
		background: none;
	}
	.logo {
		width: 48px;
		height: 48px;
		flex-shrink: 0;
		border-radius: 14px;
		background: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.marke-text {
		display: flex;
		flex-direction: column;
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-size: 22px;
		line-height: 1.1;
		color: #ffffff;
	}
	.ort {
		font-size: 12px;
		font-weight: 400;
	}
	.wappen {
		display: flex;
		width: 48px;
		height: 4px;
		margin-top: 8px;
	}
	.wappen i {
		flex: 1;
	}
	.wappen i:nth-child(1) {
		background: var(--farbe-wappen-rot);
	}
	.wappen i:nth-child(2) {
		background: #ffffff;
	}
	.wappen i:nth-child(3) {
		background: var(--farbe-wappen-gruen);
	}
	.gruppe {
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #8fc3c7;
		padding: 18px 14px 4px;
	}
	a {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pille);
		color: var(--navigation-text);
		text-decoration: none;
		font-weight: 500;
	}
	a:hover {
		background: rgba(255, 255, 255, 0.08);
	}
	a.aktiv {
		background: var(--akzent-hell);
		color: var(--navigation);
		font-weight: 700;
	}
	a.hilfe {
		color: var(--farbe-gelb);
		font-weight: 700;
	}
	a.hilfe.aktiv {
		color: var(--navigation);
	}
	.rolle {
		padding: 0 6px 14px;
	}
	.fuss {
		margin-top: auto;
		padding-top: 18px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
</style>
