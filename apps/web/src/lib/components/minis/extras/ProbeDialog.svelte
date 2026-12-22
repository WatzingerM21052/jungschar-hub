<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import type { ProbeEingabe, ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { grenzen } from '#lib/eingaben.ts';
	import type { ProbeArt } from '#lib/minis/extras.ts';
	import { PROBE_ICON } from '#lib/minis/symbole.ts';

	/*
	 * Probe oder Mini-Stunde ansetzen bzw. bearbeiten (Rework P9f2a, Spez.
	 * §3.3). Aufbau wie der Extra-Dienst-Dialog. Der Titel ist nach der Art
	 * vorbelegt und wechselt mit ihr, solange er nicht selbst geändert wurde.
	 * Die Prüfung entspricht `probeAnsetzen`/`probeAendern`; `onspeichern`
	 * läuft in `pruefen`, damit der Dialog bei Ablehnung offen bleibt.
	 *
	 * P9f2b §0b.4: Dialog mittel, die Art als zwei Kacheln mit Icon, Datum
	 * und Uhrzeit nebeneinander, Ende und Ort nebeneinander.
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
	rueckmeldung={v ? 'speichern' : 'senden'}
	titel={v ? 'Probe bearbeiten' : 'Probe ansetzen'}
	groesse="mittel"
	icon={PROBE_ICON[art]}
	erklaerung="Die Familien sagen zu oder ab, hier siehst du, wer kommt."
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder" id="probe-{uid}">
		<div class="wahl-liste">
			<span class="legende" id="art-{uid}">Art</span>
			<div class="arten" role="radiogroup" aria-labelledby="art-{uid}">
				{#each ARTEN as a (a.id)}
					<label class="kachel">
						<input
							type="radio"
							name="art-{uid}"
							value={a.id}
							checked={art === a.id}
							onchange={() => artWaehlen(a.id)}
						/>
						<span class="kachel-icon" aria-hidden="true"
							><Icon name={PROBE_ICON[a.id]} groesse={18} /></span
						>
						<span>{a.wort}</span>
					</label>
				{/each}
			</div>
		</div>
		<Feld id="titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={grenzen.titel} autocomplete="off" bind:value={titel} />
			{/snippet}
		</Feld>
		<div class="zwei">
			<Feld id="datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
				{#snippet children(a)}
					<input {...a} type="date" min={heute} bind:value={datum} />
				{/snippet}
			</Feld>
			<Feld id="uhrzeit-{uid}" label="Uhrzeit" pflicht fehler={fehler.uhrzeit}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={uhrzeit} />
				{/snippet}
			</Feld>
		</div>
		<div class="zwei">
			<Feld id="ende-{uid}" label="Ende" fehler={fehler.ende}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={ende} />
				{/snippet}
			</Feld>
			<Feld id="ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength={grenzen.ort} bind:value={ort} />
				{/snippet}
			</Feld>
		</div>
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
	.zwei {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
	}
	.wahl-liste {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.legende {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.arten {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
	}
	/* Wie im Extra-Dienst-Dialog: das Radio liegt unsichtbar über der Kachel. */
	.kachel {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 4px var(--abstand-2);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		font-size: var(--text-mittel);
		font-weight: 500;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.kachel input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel:has(input:checked) {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
		box-shadow: inset 0 0 0 1px var(--akzent);
		font-weight: 700;
	}
	.kachel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kachel-icon {
		display: flex;
		color: var(--akzent);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
