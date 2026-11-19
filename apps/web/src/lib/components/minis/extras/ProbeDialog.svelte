<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import type { ProbeEingabe, ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { grenzen } from '#lib/eingaben.ts';
	import type { ProbeArt } from '#lib/minis/extras.ts';

	/*
	 * Probe oder Mini-Stunde ansetzen bzw. bearbeiten (Rework P9f2a, Spez.
	 * §3.3). Aufbau wie der Extra-Dienst-Dialog. Der Titel ist nach der Art
	 * vorbelegt und wechselt mit ihr, solange er nicht selbst geändert wurde.
	 * Die Prüfung entspricht `probeAnsetzen`/`probeAendern`; `onspeichern`
	 * läuft in `pruefen`, damit der Dialog bei Ablehnung offen bleibt.
	 */
	let {
		offen = $bindable(false),
		vorlage,
		onspeichern
	}: {
		offen?: boolean;
		vorlage?: ProbeSicht;
		onspeichern: (e: ProbeEingabe) => boolean;
	} = $props();

	const uid = $props.id();
	const VORGABE: Record<ProbeArt, string> = { probe: 'Minis-Probe', ministunde: 'Mini-Stunde' };
	const ARTEN: { id: ProbeArt; wort: string }[] = [
		{ id: 'probe', wort: 'Probe' },
		{ id: 'ministunde', wort: 'Mini-Stunde' }
	];
	const v = untrack(() => vorlage);

	let art = $state<ProbeArt>(v?.art ?? 'probe');
	let titel = $state(v?.termin.titel ?? VORGABE.probe);
	let datum = $state(v?.termin.start.slice(0, 10) ?? '');
	let uhrzeit = $state(v?.termin.start.slice(11, 16) ?? '');
	let ende = $state(v?.termin.ende?.slice(11, 16) ?? '');
	let ort = $state(v?.termin.ort ?? 'Pfarrkirche');
	let gesendet = $state(false);
	let abgelehnt = $state(false);

	const heute = jetztLokal().slice(0, 10);

	function artWaehlen(neu: ProbeArt) {
		// Nur den vorbelegten Titel mitwechseln, einen eigenen nicht.
		if (titel === VORGABE[art]) titel = VORGABE[neu];
		art = neu;
	}

	type Fehler = Partial<Record<'titel' | 'datum' | 'uhrzeit' | 'ende' | 'ort', string>>;
	function pruefe(): Fehler {
		const f: Fehler = {};
		// Wortlaut wie bei Terminen (`pruefeTermin`), wo es eine Entsprechung gibt.
		if (!titel.trim()) f.titel = 'Bitte gib einen Titel ein.';
		if (!datum) f.datum = 'Bitte wähle ein Datum.';
		else if (datum < heute) f.datum = 'Das Datum liegt in der Vergangenheit.';
		if (!uhrzeit) f.uhrzeit = 'Bitte gib eine Uhrzeit ein.';
		else if (datum && !f.datum && `${datum}T${uhrzeit}` <= jetztLokal())
			f.uhrzeit = 'Die Uhrzeit liegt in der Vergangenheit.';
		if (ende && uhrzeit && ende <= uhrzeit) f.ende = 'Das Ende muss nach dem Beginn liegen.';
		if (!ort.trim()) f.ort = 'Bitte gib einen Ort ein.';
		return f;
	}
	const fehler = $derived(gesendet ? pruefe() : {});

	function pruefen(): boolean {
		gesendet = true;
		abgelehnt = false;
		if (Object.keys(pruefe()).length) {
			tick().then(() =>
				document.querySelector<HTMLElement>(`#probe-${uid} [aria-invalid="true"]`)?.focus()
			);
			return false;
		}
		const e: ProbeEingabe = {
			art,
			titel: titel.trim(),
			start: `${datum}T${uhrzeit}`,
			ort: ort.trim()
		};
		if (ende) e.ende = `${datum}T${ende}`;
		if (onspeichern(e)) return true;
		abgelehnt = true;
		return false;
	}
</script>

<Bestaetigung
	bind:offen
	titel={v ? 'Probe bearbeiten' : 'Probe ansetzen'}
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder" id="probe-{uid}">
		<fieldset class="wahl-liste">
			<legend class="legende">Art</legend>
			<div class="arten">
				{#each ARTEN as a (a.id)}
					<label class="art">
						<input
							type="radio"
							name="art-{uid}"
							value={a.id}
							checked={art === a.id}
							onchange={() => artWaehlen(a.id)}
						/>
						<span>{a.wort}</span>
					</label>
				{/each}
			</div>
		</fieldset>
		<Feld id="titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={grenzen.titel} autocomplete="off" bind:value={titel} />
			{/snippet}
		</Feld>
		<Feld id="datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
			{#snippet children(a)}
				<input {...a} type="date" min={heute} bind:value={datum} />
			{/snippet}
		</Feld>
		<div class="reihe">
			<Feld id="uhrzeit-{uid}" label="Uhrzeit" pflicht fehler={fehler.uhrzeit}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={uhrzeit} />
				{/snippet}
			</Feld>
			<Feld id="ende-{uid}" label="Ende" fehler={fehler.ende}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={ende} />
				{/snippet}
			</Feld>
		</div>
		<Feld id="ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={grenzen.ort} bind:value={ort} />
			{/snippet}
		</Feld>
		{#if abgelehnt}
			<p class="fehler-zusammen" role="alert">Das war nicht möglich.</p>
		{:else if gesendet && Object.values(fehler).some(Boolean)}
			<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--abstand-3);
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.legende {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	.arten {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.art:hover {
		border-color: var(--akzent);
	}
	.art:has(input:checked) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		font-weight: 700;
	}
	.art input {
		width: 20px;
		height: 20px;
		margin: 0;
		flex: none;
		accent-color: var(--akzent);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
