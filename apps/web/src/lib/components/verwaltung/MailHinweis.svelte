<script lang="ts">
	import { onMount } from 'svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import { mailStandHolen } from '#lib/testraum/mail.ts';

	/* Der Admin erfährt, wenn E-Mails nicht hinausgehen (Entscheidung 0057). Sonst ist hier nichts. */
	let seit = $state<number | null>();
	onMount(async () => void (seit = (await mailStandHolen())?.fehlerSeit));
</script>

{#if seit}
	<div>
		<InfoBox art="fehlt" titel="E-Mails gehen gerade nicht hinaus"
			>Seit {new Date(seit).toLocaleDateString('de-AT', { day: 'numeric', month: 'long' })}. Meist
			braucht das Mailkonto ein neues App-Passwort.</InfoBox
		>
	</div>
{/if}

<style>
	div {
		max-width: 760px;
		margin-bottom: var(--abstand-4);
	}
</style>
