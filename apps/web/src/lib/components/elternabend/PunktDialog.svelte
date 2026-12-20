<!--
	Punkt der Tagesordnung anlegen oder ändern (Block F2): Titel, Dauer in
	Minuten (für die Zeitleiste) und wer ihn übernimmt. Ohne Dauer zählt der
	Punkt nicht in die Zeit (z. B. „Pause, wenn es sich ergibt“).
-->
<script lang="ts">
	import Bestaetigung from '../Bestaetigung.svelte';
	import Feld from '../Feld.svelte';
	import { ABEND_GRENZEN, punktFehler, type AbendPunkt } from '../../elternbriefe/elternabend';

	let {
		offen = $bindable(false),
		punkt,
		onspeichern
	}: {
		offen?: boolean;
		/** Zu ändernder Punkt; ohne ihn ein neuer. */
		punkt?: AbendPunkt;
		onspeichern: (p: Omit<AbendPunkt, 'k'>) => void;
	} = $props();

	let titel = $state('');
	let dauer = $state('');
	let wer = $state('');
	let versucht = $state(false);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			titel = punkt?.titel ?? '';
			dauer = punkt?.dauer ? String(punkt.dauer) : '15';
			wer = punkt?.wer ?? '';
			versucht = false;
		}
		warOffen = offen;
	});

	const daten = $derived({
		titel: titel.trim(),
		dauer: dauer.trim() === '' ? undefined : Number(dauer),
		wer: wer.trim() || undefined
	});
	const fehler = $derived(versucht ? punktFehler(daten) : undefined);
	const titelFehler = $derived(fehler && /Titel/.test(fehler) ? fehler : undefined);
	const dauerFehler = $derived(fehler && /Minuten/.test(fehler) ? fehler : undefined);
	const werFehler = $derived(fehler && /Name/.test(fehler) ? fehler : undefined);

	function pruefen(): boolean {
		versucht = true;
		const f = punktFehler(daten);
		if (!f) return true;
		const id = /Titel/.test(f) ? 'punkt-titel' : /Minuten/.test(f) ? 'punkt-dauer' : 'punkt-wer';
		document.getElementById(id)?.focus();
		return false;
	}

	function speichern() {
		const p: Omit<AbendPunkt, 'k'> = { titel: daten.titel };
		if (daten.dauer !== undefined) p.dauer = daten.dauer;
		if (daten.wer) p.wer = daten.wer;
		onspeichern(p);
	}
</script>

<Bestaetigung
	bind:offen
	titel={punkt ? 'Punkt bearbeiten' : 'Punkt hinzufügen'}
	bestaetigenText={punkt ? 'Speichern' : 'Hinzufügen'}
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		<Feld
			id="punkt-titel"
			label="Worum geht es?"
			pflicht
			fehler={titelFehler}
			zaehler={{ laenge: titel.length, max: ABEND_GRENZEN.punktMax }}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={ABEND_GRENZEN.punktMax} bind:value={titel} />
			{/snippet}
		</Feld>
		<div class="zwei">
			<Feld
				id="punkt-dauer"
				label="Dauer in Minuten"
				hilfe="Leer lassen, wenn offen"
				fehler={dauerFehler}
			>
				{#snippet children(a)}
					<input {...a} type="text" inputmode="numeric" maxlength="3" bind:value={dauer} />
				{/snippet}
			</Feld>
			<Feld id="punkt-wer" label="Wer übernimmt?" hilfe="Freiwillig" fehler={werFehler}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength={ABEND_GRENZEN.werMax} bind:value={wer} />
				{/snippet}
			</Feld>
		</div>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.zwei {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: var(--abstand-2);
	}
</style>
