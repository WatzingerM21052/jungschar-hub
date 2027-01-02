<script lang="ts">
	import AppInstallieren from '#lib/components/AppInstallieren.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		handy,
		handyAusschalten,
		handyEinschalten,
		handyLage,
		handyThemaSetzen,
		type HandyThema
	} from '#lib/pwa/handyNachrichten.svelte.ts';
	import type { IconName } from '#lib/icons.ts';
	import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/* Nachrichten aufs Handy (Entscheidung 0055): dieses Gerät und worüber man etwas hören will. */
	const uid = $props.id();
	let lage = $state(handyLage());
	let laeuft = $state(false);
	/* Der Schalter folgt dem Tipp sofort und springt zurück, wenn es nicht klappt. */
	let geraet = $derived(handy.an);
	let themen = $derived({ ...handy.themen });
	const leitet = $derived(
		!!kontoStand.wert?.rollen.some((r) => ['admin', 'verantwortlich', 'gl'].includes(r.art))
	);
	type Zeile = { id: HandyThema; icon: IconName; label: string };
	const teile = $derived<{ titel: string; zeilen: Zeile[] }[]>([
		{
			titel: 'Wenn sich etwas ändert',
			zeilen: [
				{ id: 'absagen', icon: 'calendar-x', label: 'Absagen' },
				{ id: 'aenderungen', icon: 'clock', label: 'Andere Zeit oder anderer Ort' }
			]
		},
		{
			titel: 'Am Abend davor',
			zeilen: [
				...(meineMiniIds().length
					? [{ id: 'dienste', icon: 'church', label: 'Ministrieren' } as const]
					: []),
				{ id: 'termine', icon: 'calendar', label: 'Gruppenstunden und andere Termine' }
			]
		},
		{
			titel: 'Neues',
			zeilen: [
				{ id: 'neuigkeiten', icon: 'mail', label: 'Infos und Elternbriefe' },
				...(leitet ? [{ id: 'anfragen', icon: 'users', label: 'Anfragen' } as const] : [])
			]
		}
	]);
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
	async function waehlen(thema: HandyThema, an: boolean) {
		themen = { ...themen, [thema]: an };
		if (!(await handyThemaSetzen(thema, an))) nichtGespeichert();
		themen = { ...handy.themen };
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
			gesperrt={laeuft || (lage === 'abgelehnt' && !handy.an)}
			bind:an={() => geraet, umschalten}
		/>
		{#if lage === 'abgelehnt'}
			<p role="status">
				Im Browser gesperrt. Erlaube Benachrichtigungen in den Einstellungen dieser Seite.
			</p>
		{/if}
	{/if}
</div>

{#if handy.an}
	<div class="karte">
		{#each teile as t (t.titel)}
			<section aria-label={t.titel}>
				<h3>{t.titel}</h3>
				{#each t.zeilen as z (z.id)}
					<Schalter
						id="{uid}-{z.id}"
						icon={z.icon}
						label={z.label}
						dicht
						bind:an={() => themen[z.id] ?? false, (an) => void waehlen(z.id, an)}
					/>
				{/each}
			</section>
		{/each}
	</div>
{/if}

<style>
	h3 {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-h3);
	}
	section + section {
		margin-top: var(--abstand-4);
		padding-top: var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	p {
		margin: 0;
		color: var(--text-leise);
		line-height: 1.5;
	}
</style>
