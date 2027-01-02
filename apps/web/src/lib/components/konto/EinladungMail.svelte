<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import { einladungMail } from '#lib/testraum/mail.ts';

	/* Den neuen Einladungs-Link gleich verschicken (Entscheidung 0057). Die Adresse wird nicht gespeichert. */
	let { link }: { link: string } = $props();
	const uid = $props.id();
	let email = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
			? ''
			: 'Bitte gib eine vollständige E-Mail-Adresse ein.';
		if (fehler) return;
		beschaeftigt = true;
		const e = await einladungMail(link, email);
		beschaeftigt = false;
		if (e.art !== 'ok') return void (fehler = fehlerText(e));
		melden(`Einladung an ${email.trim()} geschickt.`);
		email = '';
	}
</script>

<form onsubmit={absenden} novalidate>
	<Feld id="{uid}-email" label="Per E-Mail schicken" pflicht fehler={fehler || undefined}>
		{#snippet children(a)}
			<input
				{...a}
				type="email"
				placeholder="name@beispiel.at"
				autocomplete="off"
				autocapitalize="none"
				spellcheck="false"
				maxlength="254"
				bind:value={email}
			/>
		{/snippet}
	</Feld>
	<Knopf type="submit" disabled={beschaeftigt}>{beschaeftigt ? 'Einen Moment …' : 'Schicken'}</Knopf
	>
</form>

<style>
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: var(--abstand-2);
		width: 100%;
	}
	form :global(.feld) {
		flex: 1 1 200px;
		width: auto;
	}
</style>
