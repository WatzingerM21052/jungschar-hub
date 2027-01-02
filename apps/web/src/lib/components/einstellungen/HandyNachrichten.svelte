<script lang="ts">
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		handy,
		handyAusschalten,
		handyDienste,
		handyEinschalten,
		handyLage
	} from '#lib/pwa/handyNachrichten.svelte.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/* Nachrichten aufs Handy (Entscheidung 0055): dieses Gerät und die Erinnerung an Dienste. */
	const uid = $props.id();
	let lage = $state(handyLage());
	let laeuft = $state(false);
	/* Der Schalter folgt dem Tipp sofort und springt zurück, wenn es nicht klappt. */
	let geraet = $derived(handy.an);
	let dienst = $derived(handy.dienste);
	const nichtGespeichert = () => melden('Das hat nicht geklappt. Versuch es später noch einmal.');

	async function umschalten(an: boolean) {
		const konto = kontoStand.wert?.id;
		if (laeuft || !konto) return;
		laeuft = true;
		geraet = an;
		const r = an ? await handyEinschalten(konto) : (await handyAusschalten()) ? 'ok' : 'fehler';
		lage = handyLage();
		laeuft = false;
		geraet = handy.an;
		if (r === 'fehler') nichtGespeichert();
	}
	async function dienste(an: boolean) {
		dienst = an;
		if (!(await handyDienste(an))) nichtGespeichert();
		dienst = handy.dienste;
	}
</script>

<div class="karte">
	{#if lage === 'zuerst-installieren'}
		<h3>Zuerst installieren</h3>
		<AppInstallieren />
	{:else if lage === 'geht-nicht'}
		<p>Dieser Browser kann keine Nachrichten empfangen.</p>
	{:else}
		<Schalter
			id="{uid}-geraet"
			icon="bell"
			label="Auf diesem Gerät"
			beschreibung="Wenn etwas abgesagt oder verschoben wird"
			gesperrt={laeuft || (lage === 'abgelehnt' && !handy.an)}
			bind:an={() => geraet, umschalten}
		/>
		{#if lage === 'abgelehnt'}
			<p role="status">
				Im Browser gesperrt. Erlaube Benachrichtigungen in den Einstellungen dieser Seite.
			</p>
		{:else if handy.an}
			<Schalter
				id="{uid}-dienste"
				icon="church"
				label="Ministrieren"
				beschreibung="Am Abend davor"
				bind:an={() => dienst, dienste}
			/>
		{/if}
	{/if}
</div>

<style>
	h3 {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
		color: var(--text-leise);
		line-height: 1.5;
	}
</style>
