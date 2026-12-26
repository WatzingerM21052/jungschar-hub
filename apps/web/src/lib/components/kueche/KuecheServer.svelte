<script lang="ts">
	import { onMount, type ComponentProps } from 'svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import type { KuechenZahlen } from '#lib/kueche.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';
	import {
		kuechenNamenHolen,
		kuechenZahlenHolen,
		type KuechenNamen as Namen
	} from '#lib/testraum/kueche.ts';
	import KuechenNamen from './KuechenNamen.svelte';
	import KuechenZettel from './KuechenZettel.svelte';

	/* Küchenübersicht echter Konten: Zahlen beim Öffnen, Namen erst auf Knopfdruck. */
	let {
		aktion,
		form
	}: { aktion: AktionDetail; form: ComponentProps<typeof KuechenZettel>['form'] } = $props();
	let zahlen = $state<KuechenZahlen>();
	let absage = $state('');
	let namen = $state<Namen>();
	let namenOffen = $state(false);
	let laedt = false;

	async function laden() {
		const e = await kuechenZahlenHolen(aktion.id);
		zahlen = e.art === 'ok' ? e.daten : undefined;
		absage = e.art === 'ok' ? '' : fehlerText(e);
	}
	onMount(laden);

	async function namenZeigen() {
		if (laedt) return;
		laedt = true;
		const e = await kuechenNamenHolen(aktion.id);
		laedt = false;
		if (e.art !== 'ok') return melden(fehlerText(e));
		namen = e.daten;
		namenOffen = true;
	}
	// Nach dem Schließen bleiben keine Gesundheitsdaten im Speicher der Seite.
	$effect(() => {
		if (!namenOffen) namen = undefined;
	});
</script>

{#if absage}
	<InfoBox art="fehlt" titel="Die Küchenübersicht lädt nicht">
		{absage} Bis dahin gelten die Notfallkarten der Kinder.
		<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
	</InfoBox>
{:else if !zahlen}
	<div role="status"><Ladegeruest /></div>
{:else}
	<KuechenZettel {zahlen} {form} onnamen={() => void namenZeigen()} />
{/if}
<KuechenNamen
	bind:offen={namenOffen}
	aktion={aktion.titel}
	kinder={namen?.kinder ?? []}
	andere={namen?.andere}
	geleitet={namen?.geleitet}
/>
