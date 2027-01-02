<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import {
		freigabeHolen,
		freigabeSetzen,
		type FreigabeKonto
	} from '#lib/testraum/protokollFamilie.ts';

	/* Kind-Protokoll im echten Konto (Entscheidung 0027): für die Familie freigeben oder als PDF laden. */
	let {
		kindId,
		vorname,
		onpdf
	}: {
		kindId: string;
		vorname: string;
		/** Liefert einen Fehlertext, wenn es nicht geht. */
		onpdf: () => Promise<string | undefined>;
	} = $props();

	const uid = $props.id();
	let konten = $state.raw<FreigabeKonto[]>();
	const frei = $derived((konten ?? []).filter((k) => k.seit !== null));

	async function laden() {
		const id = kindId;
		const e = await freigabeHolen(id);
		if (id === kindId) konten = e.art === 'ok' ? e.daten.konten : undefined;
	}
	$effect(() => {
		void kindId;
		untrack(() => {
			konten = undefined;
			void laden();
		});
	});

	let offen = $state(false);
	let gewaehlt = $state<string[]>([]);
	function oeffnen() {
		gewaehlt = (frei.length ? frei : (konten ?? [])).map((k) => k.id);
		offen = true;
	}
	async function senden() {
		const e = await freigabeSetzen(kindId, gewaehlt);
		await laden();
		if (e.art !== 'ok') return absageText(e);
		melden(gewaehlt.length ? 'Freigegeben.' : 'Freigabe zurückgenommen.');
	}

	let erstellt = $state(false);
	async function pdf() {
		if (erstellt) return;
		erstellt = true;
		const fehler = await onpdf().catch(() => 'Das PDF konnte nicht erstellt werden.');
		erstellt = false;
		melden(fehler ?? 'PDF heruntergeladen.');
	}
</script>

<div class="leiste">
	{#if konten?.length}
		<Knopf onclick={oeffnen}
			><Icon name={frei.length ? 'check' : 'users'} groesse={18} />
			{frei.length ? 'Für die Familie freigegeben' : 'Für die Familie freigeben'}</Knopf
		>
	{/if}
	<Knopf onclick={() => void pdf()} disabled={erstellt} aria-busy={erstellt}
		><Icon name="download" groesse={18} /> {erstellt ? 'Wird erstellt…' : 'PDF'}</Knopf
	>
</div>

<Bestaetigung
	bind:offen
	titel="Protokoll von {vorname} freigeben"
	bestaetigenText="Speichern"
	absenden={senden}
>
	<fieldset aria-describedby="satz-{uid}">
		<legend>Wer darf es sehen?</legend>
		{#each konten ?? [] as k (k.id)}
			<label><input type="checkbox" value={k.id} bind:group={gewaehlt} /> {k.name}</label>
		{/each}
	</fieldset>
	<p id="satz-{uid}">Zu finden bei „Daten und Notfallkarte“.</p>
</Bestaetigung>

<style>
	.leiste {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	fieldset {
		display: grid;
		margin: 0;
		padding: 0;
		border: none;
	}
	legend {
		padding: 0;
		font-weight: 700;
	}
	label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		cursor: pointer;
	}
	input {
		width: 22px;
		height: 22px;
		margin: 0;
		accent-color: var(--akzent);
	}
	p {
		margin: var(--abstand-2) 0 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
</style>
