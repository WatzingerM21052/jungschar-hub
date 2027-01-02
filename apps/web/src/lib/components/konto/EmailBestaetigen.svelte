<script lang="ts">
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { kontoLaden } from '#lib/testraum/kontoStand.svelte.ts';
	import { codeMail, emailBestaetigen } from '#lib/testraum/mail.ts';

	/* Nur an eine bestätigte Adresse schickt der Server einen Passwort-Link (Entscheidung 0057). */
	let { email }: { email: string } = $props();
	const uid = $props.id();
	let offen = $state(false);
	let beschaeftigt = $state(false);
	let code = $state('');

	/** Der Knopf in der E-Mail bringt den Code mit. Bestätigt wird erst mit dem Tippen auf „Bestätigen“. */
	onMount(() => {
		const ausLink = () => {
			const c = /^#code=(\d{6})$/.exec(location.hash)?.[1];
			if (!c) return;
			history.replaceState(history.state, '', location.pathname);
			code = c;
			offen = true;
		};
		ausLink();
		addEventListener('hashchange', ausLink);
		return () => removeEventListener('hashchange', ausLink);
	});

	async function schicken() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const e = await codeMail();
		beschaeftigt = false;
		if (e.art !== 'ok') return melden(fehlerText(e));
		code = '';
		offen = true;
	}
	async function absenden() {
		const e = await emailBestaetigen(code);
		if (e.art !== 'ok') return fehlerText(e);
		melden('E-Mail-Adresse bestätigt.');
		await kontoLaden();
	}
</script>

<Knopf onclick={() => void schicken()} disabled={beschaeftigt}
	>{beschaeftigt ? 'Einen Moment …' : 'E-Mail bestätigen'}</Knopf
>
<Bestaetigung bind:offen titel="Code eingeben" bestaetigenText="Bestätigen" {absenden}>
	<p>Wir haben dir einen Code an <strong>{email}</strong> geschickt.</p>
	<Feld id="{uid}-code" label="Code" hilfe="Nichts da? Schau auch im Spam-Ordner nach." pflicht>
		{#snippet children(a)}
			<input
				{...a}
				type="text"
				inputmode="numeric"
				autocomplete="one-time-code"
				maxlength="8"
				bind:value={code}
			/>
		{/snippet}
	</Feld>
</Bestaetigung>
