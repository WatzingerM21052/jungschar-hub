<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { emailForm, fehlerText } from '#lib/testraum/konto.ts';
	import { passwortMail } from '#lib/testraum/mail.ts';

	/* Passwort vergessen (Entscheidung 0057). Ob es das Konto gibt, sagt die Antwort nie. */
	let email = $state('');
	let fehler = $state('');
	let beschaeftigt = $state(false);
	let fertig = $state(false);

	async function absenden(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt) return;
		fehler = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailForm(email))
			? ''
			: 'Bitte gib eine vollständige E-Mail-Adresse ein.';
		if (fehler) return;
		beschaeftigt = true;
		const e = await passwortMail(email);
		beschaeftigt = false;
		if (e.art === 'ok') fertig = true;
		else fehler = fehlerText(e);
	}
</script>

{#if fertig}
	<div role="status">
		<p><strong>Schau in dein Postfach.</strong></p>
		<p>
			Gibt es zu {email.trim()} ein Konto und ist die Adresse dort bestätigt, ist der Link gleich da.
			Sonst hilft dir der Admin eurer Jungschar.
		</p>
	</div>
{:else}
	<form onsubmit={absenden} novalidate>
		<Feld id="pl-email" label="E-Mail" pflicht fehler={fehler || undefined}>
			{#snippet children(a)}
				<input
					{...a}
					type="email"
					autocomplete="username"
					autocapitalize="none"
					spellcheck="false"
					maxlength="254"
					bind:value={email}
				/>
			{/snippet}
		</Feld>
		<Knopf variante="haupt" type="submit" disabled={beschaeftigt}
			>{beschaeftigt ? 'Einen Moment …' : 'Link schicken'}</Knopf
		>
	</form>
{/if}

<style>
	form,
	div {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
</style>
