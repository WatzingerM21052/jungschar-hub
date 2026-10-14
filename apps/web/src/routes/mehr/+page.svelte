<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import RollenSchalter from '#lib/components/RollenSchalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		fussNavigation,
		leitungNavigation,
		pcNavigation,
		type NavEintrag
	} from '#lib/navigation.ts';

	const werkzeuge = pcNavigation.find((g) => g.titel === 'Werkzeuge')?.eintraege ?? [];
	const leitung: NavEintrag = { ...leitungNavigation[0], label: 'Leitungsbereich' };
	const kacheln = $derived(
		demo.rolle === 'leitung'
			? [leitung, ...werkzeuge, ...fussNavigation]
			: [...werkzeuge, ...fussNavigation]
	);
	const beschreibung: Record<string, string> = {
		leitung: 'Gruppen, Termine, Dienstplan, Anmeldungen',
		spiele: 'Spiele für Gruppenstunde und Lager',
		fundbuero: 'Liegen gebliebene Sachen',
		galerie: 'Fotos von Aktionen',
		hilfe: 'Notrufe und Ansprechpersonen',
		einstellungen: 'Konto, Benachrichtigungen, Fotos'
	};
</script>

<svelte:head><title>Mehr · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Mehr" />

<div class="rolle"><RollenSchalter /></div>

<ul class="kacheln">
	{#each kacheln as eintrag (eintrag.id)}
		<li>
			<a
				href={resolve(eintrag.pfad as '/')}
				class="kachel"
				class:hilfe={eintrag.id === 'hilfe'}
				class:leitung={eintrag.id === 'leitung'}
			>
				<span class="icon"><Icon name={eintrag.icon} groesse={24} /></span>
				<span class="text">
					<strong>{eintrag.label}</strong>
					<span>{beschreibung[eintrag.id]}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<footer class="fuss">
	<span>Testversion · alle Inhalte erfunden</span>
	<span>Impressum und Datenschutz folgen vor dem Echtbetrieb.</span>
</footer>

<style>
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
		gap: 10px;
	}
	.kachel {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px;
		min-height: 72px;
		background: var(--flaeche);
		border-radius: 20px;
		color: var(--text);
		text-decoration: none;
	}
	.icon {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		border-radius: 14px;
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.rolle {
		padding-bottom: 18px;
	}
	.leitung {
		background: var(--navigation);
		color: #ffffff;
	}
	.leitung .text span {
		color: var(--navigation-text);
	}
	.hilfe .icon {
		background: #fdecea;
		color: var(--farbe-wappen-rot);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.text span {
		font-size: 13px;
		color: var(--text-leise);
	}
	.fuss {
		padding-top: 26px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 13px;
		color: var(--text-leise);
	}
</style>
