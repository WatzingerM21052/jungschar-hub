<script lang="ts">
	import {
		server,
		testraumZuruecksetzen,
		trennen,
		verbinden,
		type Status
	} from '#lib/testraum/abgleich.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import Bestaetigung from './Bestaetigung.svelte';
	import Feld from './Feld.svelte';
	import Icon from './Icon.svelte';
	import Knopf from './Knopf.svelte';

	/* Verbindung zum Testraum am Server: Code eingeben, Stand sehen, trennen, zurücksetzen. */
	let code = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);
	let fragen = $state(false);
	let ruecksetzFehler = $state(false);

	const STAND: Record<Exclude<Status, 'aus'>, { icon: IconName; titel: string; text: string }> = {
		gespeichert: {
			icon: 'cloud',
			titel: 'Verbunden',
			text: 'Alles gespeichert. Alle Geräte mit demselben Code sehen dieselben Testdaten.'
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
		'code-falsch': {
			icon: 'cloud-off',
			titel: 'Der Code stimmt nicht mehr',
			text: 'Änderungen werden gerade nicht gespeichert. Gib den neuen Code ein.'
		},
		'nicht-angenommen': {
			icon: 'cloud-off',
			titel: 'Nicht gespeichert',
			text: 'Der Server hat die letzte Änderung nicht angenommen. Lade die Seite neu und versuche es noch einmal.'
		}
	};
	const stand = $derived(server.status === 'aus' ? null : STAND[server.status]);
	const mitFeld = $derived(server.status === 'aus' || server.status === 'code-falsch');
	const verbunden = $derived(['gespeichert', 'speichert', 'wartet'].includes(server.status));

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt) return;
		fehler = code.trim() ? '' : 'Bitte gib den Code ein.';
		if (fehler) return;
		beschaeftigt = true;
		const ergebnis = await verbinden(code);
		if (ergebnis === 'ok') return; // Die Seite lädt neu.
		beschaeftigt = false;
		fehler = {
			code: 'Dieser Code stimmt nicht.',
			netz: 'Der Server ist gerade nicht erreichbar. Versuche es später noch einmal.',
			speicher: 'Dein Browser erlaubt hier kein Speichern, zum Beispiel in einem privaten Fenster.'
		}[ergebnis];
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
{:else}
	<p>
		Ohne Code gelten Änderungen nur, bis du die Seite neu lädst. Mit dem Test-Code bleiben sie
		gespeichert.
	</p>
{/if}

{#if mitFeld}
	<form onsubmit={absenden}>
		<Feld id="testcode" label="Test-Code" pflicht fehler={fehler || undefined}>
			{#snippet children(attribute)}
				<input
					{...attribute}
					type="password"
					autocomplete="off"
					autocapitalize="none"
					spellcheck="false"
					maxlength="200"
					bind:value={code}
				/>
			{/snippet}
		</Feld>
		<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
			>{beschaeftigt ? 'Verbindet …' : 'Verbinden'}</Knopf
		>
	</form>
{/if}

{#if server.status !== 'aus'}
	<div class="knoepfe">
		{#if server.status === 'nicht-geladen' || server.status === 'nicht-angenommen'}
			<Knopf onclick={() => location.reload()}>Seite neu laden</Knopf>
		{/if}
		{#if verbunden}
			<Knopf variante="neben" disabled={beschaeftigt} onclick={() => (fragen = true)}
				>Testdaten zurücksetzen</Knopf
			>
		{/if}
		<Knopf variante="neben" disabled={beschaeftigt} onclick={() => void trennen()}
			>Gerät trennen</Knopf
		>
	</div>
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
	form,
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
		margin-top: var(--abstand-2);
	}
	form {
		flex-direction: column;
		align-items: flex-start;
	}
	form :global(.feld) {
		width: 100%;
		max-width: 420px;
	}
	.fehler {
		color: var(--fehler, inherit);
	}
</style>
