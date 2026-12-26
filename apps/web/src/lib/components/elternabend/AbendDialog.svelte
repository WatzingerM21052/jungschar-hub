<!--
	Elternabend planen oder Eckdaten ändern (Block F2): Titel, Tag, Beginn,
	Ende, Ort und die eingeladenen Gruppen. Ein neuer Abend bekommt eine
	Vorschlags-Tagesordnung (`abendAnlegen`). Ist die Einladung schon
	verschickt, bleiben die Gruppen fest (sie stehen im Brief).
-->
<script lang="ts">
	import { postBekannt } from '../../echt/post.svelte';
	import Bestaetigung from '../Bestaetigung.svelte';
	import Feld from '../Feld.svelte';
	import GruppenPunkt from '../GruppenPunkt.svelte';
	import Icon from '../Icon.svelte';
	import {
		abendAendern,
		abendAnlegen,
		abendEingeladen,
		abendWiederherstellen
	} from '../../demo/elternabendAktionen.svelte';
	import { briefGruppenErlaubt } from '../../demo/elternbriefeAktionen.svelte';
	import { demo, demoJetzt } from '../../demo/zustand.svelte';
	import { ABEND_GRENZEN, abendFehler, type Elternabend } from '../../elternbriefe/elternabend';
	import { tagSchluessel } from '../../kalender';
	import { melden } from '../../meldung.svelte';
	import { istVerwaltung } from '../../verwaltung/rechte';

	let {
		offen = $bindable(false),
		abend,
		onfertig
	}: {
		offen?: boolean;
		/** Zu ändernder Abend; ohne ihn wird ein neuer geplant. */
		abend?: Elternabend;
		onfertig?: (id: string) => void;
	} = $props();

	const erlaubt = $derived(briefGruppenErlaubt());
	const verwaltung = $derived.by(() => {
		const p = demo.personen.find((x) => x.id === demo.ichId);
		return !!p && istVerwaltung(p);
	});
	const gruppenListe = $derived(demo.gruppen.filter((g) => erlaubt.includes(g.id)));
	const gruppenFest = $derived(!!abend && (!postBekannt() || abendEingeladen(abend.id)));

	let titel = $state('');
	let datum = $state('');
	let beginn = $state('19:30');
	let ende = $state('');
	let ort = $state('');
	let alle = $state(false);
	let gruppen = $state<string[]>([]);
	let versucht = $state(false);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			titel = abend?.titel ?? 'Elternabend';
			datum = abend?.datum ?? '';
			beginn = abend?.beginn ?? '19:30';
			ende = abend?.ende ?? '21:00';
			ort = abend?.ort ?? 'Pfarrheim';
			alle = abend?.gruppen === 'alle';
			gruppen =
				abend && abend.gruppen !== 'alle'
					? [...abend.gruppen]
					: erlaubt.length === 1 || !verwaltung
						? [...erlaubt]
						: [];
			versucht = false;
		}
		warOffen = offen;
	});

	const daten = $derived({
		titel,
		datum,
		beginn,
		ende: ende || undefined,
		ort,
		gruppen: alle
			? ('alle' as const)
			: demo.gruppen.map((g) => g.id).filter((id) => gruppen.includes(id))
	});
	const fehler = $derived(versucht ? abendFehler(daten) : {});
	const heute = $derived(tagSchluessel(demoJetzt()));

	function umschalten(id: string) {
		alle = false;
		gruppen = gruppen.includes(id) ? gruppen.filter((g) => g !== id) : [...gruppen, id];
	}

	function pruefen(): boolean {
		versucht = true;
		const f = abendFehler(daten);
		const erstes = (['titel', 'datum', 'beginn', 'ende', 'ort'] as const).find((k) => f[k]);
		if (erstes) {
			document.getElementById(`abend-${erstes}`)?.focus();
			return false;
		}
		return !f.gruppen;
	}

	function speichern() {
		if (!abend) {
			const id = abendAnlegen(daten);
			if (id) onfertig?.(id);
			else melden('Das war nicht möglich.');
			return;
		}
		const stand = JSON.parse(JSON.stringify(abend)) as Elternabend;
		const ok = abendAendern(abend.id, (a) => {
			a.titel = daten.titel.trim();
			a.datum = daten.datum;
			a.beginn = daten.beginn;
			a.ende = daten.ende;
			a.ort = daten.ort.trim();
			if (!gruppenFest) a.gruppen = daten.gruppen === 'alle' ? 'alle' : [...daten.gruppen];
		});
		if (ok)
			melden('Elternabend geändert.', { rueckgaengig: () => void abendWiederherstellen(stand) });
		else melden('Das war nicht möglich.');
	}
</script>

<Bestaetigung
	bind:offen
	titel={abend ? 'Elternabend bearbeiten' : 'Elternabend planen'}
	bestaetigenText={abend ? 'Speichern' : 'Planen'}
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		{#if !abend}
			<p class="absatz">
				Termin und Ort festlegen. Eine Tagesordnung zum Anpassen ist schon dabei, die Einladung
				schreibt ihr danach mit einem Klick.
			</p>
		{/if}
		<Feld
			id="abend-titel"
			label="Titel"
			pflicht
			fehler={fehler.titel}
			zaehler={{ laenge: titel.length, max: ABEND_GRENZEN.titelMax }}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={ABEND_GRENZEN.titelMax} bind:value={titel} />
			{/snippet}
		</Feld>
		<div class="drei">
			<Feld id="abend-datum" label="Tag" pflicht fehler={fehler.datum}>
				{#snippet children(a)}
					<input {...a} type="date" min={abend ? undefined : heute} bind:value={datum} />
				{/snippet}
			</Feld>
			<Feld id="abend-beginn" label="Beginn" pflicht fehler={fehler.beginn}>
				{#snippet children(a)}
					<input {...a} type="time" step="300" bind:value={beginn} />
				{/snippet}
			</Feld>
			<Feld id="abend-ende" label="Ende" hilfe="Ungefähr" fehler={fehler.ende}>
				{#snippet children(a)}
					<input {...a} type="time" step="300" bind:value={ende} />
				{/snippet}
			</Feld>
		</div>
		<Feld id="abend-ort" label="Ort" pflicht fehler={fehler.ort}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={ABEND_GRENZEN.ortMax} bind:value={ort} />
			{/snippet}
		</Feld>

		<fieldset
			class="gruppen-feld"
			aria-describedby={fehler.gruppen ? 'abend-gruppen-fehler' : undefined}
		>
			<legend>Eingeladen sind die Eltern der</legend>
			{#if gruppenFest}
				<p class="hilfe">Die Einladung ist verschickt, darum bleiben die Gruppen wie im Brief.</p>
			{:else}
				<div class="gruppen">
					{#if verwaltung}
						<button
							type="button"
							class="chip"
							aria-pressed={alle}
							onclick={() => {
								alle = !alle;
								gruppen = [];
							}}><Icon name="users" groesse={16} /> Alle Gruppen</button
						>
					{/if}
					{#each gruppenListe as g (g.id)}
						<button
							type="button"
							class="chip"
							aria-pressed={!alle && gruppen.includes(g.id)}
							onclick={() => umschalten(g.id)}
							><GruppenPunkt gruppe={g.id} groesse={8} /> {g.name}</button
						>
					{/each}
				</div>
			{/if}
			{#if fehler.gruppen}
				<span class="fehler" id="abend-gruppen-fehler">{fehler.gruppen}</span>
			{/if}
		</fieldset>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.absatz {
		margin: 0;
		color: var(--text-leise);
	}
	.drei {
		display: grid;
		grid-template-columns: 1.4fr 1fr 1fr;
		gap: var(--abstand-2);
	}
	@media (max-width: 480px) {
		.drei {
			grid-template-columns: 1fr 1fr;
		}
		.drei > :global(:first-child) {
			grid-column: 1 / -1;
		}
	}
	.gruppen-feld {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.gruppen {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 13px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.chip:hover {
		border-color: var(--akzent);
	}
	.chip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.chip:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.hilfe {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.fehler {
		display: block;
		margin-top: var(--abstand-1);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
