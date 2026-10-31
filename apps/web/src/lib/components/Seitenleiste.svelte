<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Angemeldet from './Angemeldet.svelte';
	import Icon from './Icon.svelte';
	import RollenSchalter from './RollenSchalter.svelte';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { eintragAktiv, fussNavigation, ohneBasis, seitenNavigation } from '#lib/navigation.ts';

	const pfadOhneBasis = $derived(ohneBasis(page.url.pathname, resolve('/')));
	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle: So bleibt die
	// Navigation beim Wechsel zwischen Leitungsraum und „Meine Kinder“ stabil.
	const rolle = $derived(navRolle());
	const gruppen = $derived(
		seitenNavigation(rolle, rolle === 'leitung' && !!kontoSicht().elternKonto)
	);
</script>

<nav class="seitenleiste" aria-label="Hauptnavigation">
	<a
		class="marke"
		href={resolve(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)].start)}
	>
		<span class="logo"><img src={zeichen} alt="" width="34" height="35" /></span>
		<span class="marke-text">
			<span class="name">Jungschar-Hub</span>
			<span class="ort">Hofkirchen a. d. Trattnach</span>
			<span class="wappen" aria-hidden="true"><i></i><i></i><i></i></span>
		</span>
	</a>

	<div class="konto"><Angemeldet /></div>

	{#each gruppen as gruppe (gruppe.titel ?? 'haupt')}
		{#if gruppe.titel}<span class="gruppe">{gruppe.titel}</span>{/if}
		{#each gruppe.eintraege as eintrag (eintrag.id)}
			{@const aktiv = eintragAktiv(eintrag, pfadOhneBasis)}
			<a href={resolve(eintrag.pfad as '/')} class:aktiv aria-current={aktiv ? 'page' : undefined}>
				<Icon name={eintrag.icon} groesse={20} />{eintrag.label}
			</a>
		{/each}
	{/each}

	<div class="fuss">
		<div class="rolle"><RollenSchalter dunkel /></div>
		{#each fussNavigation as eintrag (eintrag.id)}
			<a
				href={resolve(eintrag.pfad as '/')}
				class:hilfe={eintrag.id === 'hilfe'}
				class:aktiv={eintragAktiv(eintrag, pfadOhneBasis)}
				aria-current={eintragAktiv(eintrag, pfadOhneBasis) ? 'page' : undefined}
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
		/* Bündig links über die volle Höhe (Spez. §1.1). */
		background: var(--navigation);
		color: var(--navigation-text);
		padding: 26px 14px 18px;
		/* Nie höher als das Fenster: sonst wären Hilfe und Einstellungen unten nicht erreichbar. */
		height: 100vh;
		height: 100dvh;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
		position: sticky;
		top: 0;
	}
	.konto {
		margin: 0 6px 8px;
		padding: 10px 12px;
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.08);
	}
	.marke {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 0 8px 18px;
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
