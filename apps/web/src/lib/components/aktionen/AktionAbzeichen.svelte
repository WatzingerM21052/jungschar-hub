<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { abzeichenSrc } from '#lib/bilder.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { jetztSpeichern } from '#lib/testraum/abgleich.svelte.ts';
	import { amServerAbnehmen, amServerVergeben } from '#lib/testraum/gruppe.ts';
	import { absageText } from '#lib/testraum/kinder.ts';

	/* Ein Abzeichen für alle, die bei der Aktion da waren (Entscheidung 0038). */
	let {
		offen = $bindable(false),
		kinder,
		datum
	}: {
		offen?: boolean;
		kinder: string[];
		/** Tag der Aktion, JJJJ-MM-TT. */
		datum: string;
	} = $props();

	const uid = $props.id();
	let wahl = $state('');
	let versucht = $state(false);
	const titel = (t: string) => t.replaceAll('\u00ad', '');
	const katalog = $derived(
		demo.abzeichenKatalog
			.filter((a) => !a.geloescht)
			.toSorted((a, b) => titel(a.titel).localeCompare(titel(b.titel), 'de'))
	);
	const gewaehlt = $derived(katalog.find((a) => a.id === wahl));
	const fehlt = $derived(versucht && !gewaehlt);

	function pruefen() {
		versucht = true;
		if (!gewaehlt) document.getElementById(`wahl-${uid}`)?.focus();
		return !!gewaehlt;
	}
	async function vergeben() {
		const id = wahl;
		await jetztSpeichern();
		const e = await amServerVergeben(id, kinder, datum);
		if (e.art !== 'ok') return absageText(e);
		const neu = e.daten.geaendert;
		versucht = false;
		if (!neu.length) return void melden('Alle haben es schon für diesen Tag.');
		melden(`Abzeichen an ${mehrzahl(neu.length, 'Kind', 'Kinder')} vergeben.`, {
			rueckgaengig: async () => {
				const zurueck = await amServerAbnehmen(id, neu, datum);
				return absageText(zurueck);
			}
		});
	}
</script>

<Bestaetigung
	bind:offen
	titel="Abzeichen vergeben"
	bestaetigenText="An {mehrzahl(kinder.length, 'Kind', 'Kinder')} vergeben"
	{pruefen}
	absenden={vergeben}
>
	<div class="wahl">
		{#if gewaehlt}<img
				src={abzeichenSrc(gewaehlt.motiv ?? gewaehlt.id)}
				alt=""
				width="96"
				height="96"
			/>{/if}
		<label for="wahl-{uid}">Für alle, die da waren</label>
		<Klappwahl
			id="wahl-{uid}"
			art="feld"
			wert={wahl}
			platzhalter="Abzeichen wählen"
			aria-invalid={fehlt ? 'true' : undefined}
			aria-describedby={fehlt ? `fehler-${uid}` : undefined}
			optionen={katalog.map((a) => ({ wert: a.id, text: titel(a.titel) }))}
			onwahl={(w) => (wahl = w)}
		/>
		{#if fehlt}<p id="fehler-{uid}" role="alert">Bitte wähle ein Abzeichen.</p>{/if}
	</div>
</Bestaetigung>

<style>
	.wahl {
		display: grid;
		gap: var(--abstand-2);
	}
	img {
		justify-self: center;
	}
	label {
		font-weight: 700;
	}
	p {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
</style>
