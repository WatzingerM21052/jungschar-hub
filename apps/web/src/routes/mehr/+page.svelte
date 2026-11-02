<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import RollenSchalter from '#lib/components/RollenSchalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { mehrNavigation } from '#lib/navigation.ts';

	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (GL zugleich Elternteil).
	const rolle = $derived(navRolle());
	const kacheln = $derived(
		mehrNavigation(rolle, rolle === 'leitung' && !!kontoSicht().elternKonto)
	);
	const beschreibung: Record<string, string> = {
		kinder: 'Stammblatt, Notfallkarte, Einwilligungen',
		daten: 'Dein Stammblatt und was deine Eltern sehen',
		infos: 'Nachrichten der Leitung an eure Gruppen',
		pass: 'Abzeichen eurer Kinder',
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
			<a href={resolve(eintrag.pfad as '/')} class="kachel" class:hilfe={eintrag.id === 'hilfe'}>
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
		gap: var(--abstand-2);
	}
	.kachel {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		min-height: 72px;
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	.icon {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.rolle {
		padding-bottom: var(--abstand-4);
	}
	.hilfe .icon {
		background: var(--warnung-flaeche);
		color: var(--farbe-wappen-rot);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fuss {
		padding-top: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
