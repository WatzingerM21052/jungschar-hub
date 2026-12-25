<script lang="ts">
	import {
		eingeloggt,
		kontoAusloggen,
		server,
		testraumZuruecksetzen,
		type Status
	} from '#lib/testraum/abgleich.svelte.ts';
	import { abmelden } from '#lib/demo/sitzung.svelte.ts';
	import { resolve } from '$app/paths';
	import type { IconName } from '#lib/icons.ts';
	import Bestaetigung from './Bestaetigung.svelte';
	import Icon from './Icon.svelte';
	import Knopf from './Knopf.svelte';
	import LoginFormular from './LoginFormular.svelte';

	/*
	 * Verbindung zum Testraum am Server mit dem Testkonto (Entscheidung 0007).
	 * Stand sehen, ausloggen, zurücksetzen.
	 */
	let beschaeftigt = $state(false);
	let fragen = $state(false);
	let ruecksetzFehler = $state(false);

	const STAND: Record<Exclude<Status, 'aus'>, { icon: IconName; titel: string; text: string }> = {
		gespeichert: {
			icon: 'cloud',
			titel: 'Verbunden',
			text: 'Alles gespeichert.'
		},
		speichert: {
			icon: 'cloud',
			titel: 'Speichert gerade',
			text: 'Deine Änderungen werden übertragen.'
		},
		wartet: {
			icon: 'cloud-off',
			titel: 'Noch nicht gespeichert',
			text: 'Der Server ist gerade nicht erreichbar. Die App versucht es von selbst weiter.'
		},
		'nicht-geladen': {
			icon: 'cloud-off',
			titel: 'Nicht verbunden',
			text: 'Der Server war beim Öffnen nicht erreichbar. Änderungen werden gerade nicht gespeichert.'
		},
		abgelaufen: {
			icon: 'cloud-off',
			titel: 'Bitte neu einloggen',
			text: 'Deine Sitzung ist abgelaufen. Logg dich hier ein, dann werden offene Änderungen gespeichert.'
		},
		'nicht-angenommen': {
			icon: 'cloud-off',
			titel: 'Nicht gespeichert',
			text: 'Der Server hat die letzte Änderung nicht angenommen. Lade die Seite neu und versuche es noch einmal.'
		}
	};
	const stand = $derived.by(() => {
		if (server.status === 'aus') return null;
		const s = STAND[server.status];
		if (server.status === 'gespeichert')
			return { ...s, text: `Eingeloggt als ${server.konto}. Alles gespeichert.` };
		return s;
	});
	const verbunden = $derived(['gespeichert', 'speichert', 'wartet'].includes(server.status));

	let ausloggenFehler = $state(false);
	async function ausloggen(ueberall: boolean) {
		beschaeftigt = true;
		ausloggenFehler = !(await kontoAusloggen(ueberall));
		if (!ausloggenFehler) {
			abmelden();
			location.assign(resolve('/einloggen'));
			return;
		}
		beschaeftigt = false;
	}

	async function zuruecksetzen() {
		beschaeftigt = true;
		ruecksetzFehler = !(await testraumZuruecksetzen());
		beschaeftigt = false;
	}
</script>

{#if stand}
	<div class="stand" class:gut={verbunden && server.status !== 'wartet'} role="status">
		<Icon name={stand.icon} groesse={24} />
		<div>
			<strong>{stand.titel}</strong>
			<span>{stand.text}</span>
		</div>
	</div>
{:else if server.konto}
	<div class="stand gut" role="status">
		<Icon name="cloud" groesse={24} />
		<div>
			<strong>Eingeloggt</strong>
			<span
				>Als {server.konto}. Du siehst die Testdaten. Was du daran änderst, gilt nur, bis du die
				Seite neu lädst.</span
			>
		</div>
	</div>
{:else}
	<p>
		Ohne Konto gelten Änderungen nur, bis du die Seite neu lädst. <a href={resolve('/einloggen')}
			>Logg dich ein</a
		>, dann bleiben sie gespeichert.
	</p>
{/if}

{#if server.konto && server.status === 'abgelaufen'}
	<LoginFormular
		onfertig={async (email) => {
			if ((await eingeloggt(email)) === 'speicher')
				return 'Dein Browser erlaubt hier kein Speichern.';
		}}
	/>
{/if}

{#if server.status !== 'aus' || server.konto}
	<div class="knoepfe">
		{#if server.status === 'nicht-geladen' || server.status === 'nicht-angenommen'}
			<Knopf onclick={() => location.reload()}>Seite neu laden</Knopf>
		{/if}
		{#if verbunden}
			<Knopf variante="neben" disabled={beschaeftigt} onclick={() => (fragen = true)}
				>Testdaten zurücksetzen</Knopf
			>
		{/if}
		{#if server.konto}
			<Knopf variante="neben" disabled={beschaeftigt} onclick={() => void ausloggen(false)}
				>Ausloggen</Knopf
			>
			{#if verbunden || server.status === 'aus'}
				<Knopf variante="neben" disabled={beschaeftigt} onclick={() => void ausloggen(true)}
					>Auf allen Geräten ausloggen</Knopf
				>
			{/if}
		{/if}
	</div>
	{#if ausloggenFehler}
		<p class="fehler" role="alert">
			Ausloggen geht gerade nicht, der Server ist nicht erreichbar. Versuche es später noch einmal.
		</p>
	{/if}
	{#if ruecksetzFehler}
		<p class="fehler" role="alert">Das hat nicht geklappt. Versuche es später noch einmal.</p>
	{/if}
{/if}

<Bestaetigung
	bind:offen={fragen}
	titel="Testdaten zurücksetzen?"
	bestaetigenText="Zurücksetzen"
	gefaehrlich
	onbestaetigen={() => void zuruecksetzen()}
>
	<p>
		Alle Änderungen gehen auf allen verbundenen Geräten verloren, und die Testdaten beginnen von
		vorn. Das lässt sich nicht rückgängig machen.
	</p>
</Bestaetigung>

<style>
	p {
		margin: 0;
		line-height: 1.5;
	}
	.stand {
		display: flex;
		gap: var(--abstand-3);
		align-items: flex-start;
		color: var(--fehler-text, var(--text));
	}
	.stand.gut {
		color: var(--akzent-dunkel);
	}
	.stand div {
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--text);
		line-height: 1.5;
	}
	.stand span {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
		margin-top: var(--abstand-2);
	}
	.fehler {
		color: var(--fehler, inherit);
	}
</style>
