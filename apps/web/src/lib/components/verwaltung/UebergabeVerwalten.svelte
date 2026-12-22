<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import UebergabeZustimmen from '#lib/components/verwaltung/UebergabeZustimmen.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import {
		aktiveSperren,
		darfUebergabeBestaetigen,
		offeneUebergabe,
		sperreAufheben,
		uebergabeBeantragen,
		uebergabeBestaetigen,
		uebergabeWidersprechen,
		uebergabeZurueckziehen
	} from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Uebergabeantrag } from '#lib/verwaltung/modell.ts';
	import { istAdmin } from '#lib/verwaltung/rechte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';
	import {
		benachrichtigungen,
		ENTWURF_TAGE,
		FRIST_TAGE,
		vollzugAm
	} from '#lib/verwaltung/uebergabe.ts';

	/*
	 * Abschnitt „Admin-Übergabe“ im Teil „Anfragen“ (Spez. §1.2, Paket 7).
	 * Verantwortliche ohne offenen Antrag sehen die Erklärung und können eine
	 * Übergabe beantragen. Ein offener Antrag steht als Zeitleiste da, mit
	 * „Bestätigen“ (nur eine andere Verantwortliche), „Zurückziehen“ (wer
	 * beantragt oder bestätigt hat) und „Widersprechen“ (Admins). Gesperrte
	 * Paare stehen als Satz da, der Admin kann die Sperre aufheben.
	 */
	let { stichtag }: { stichtag: string } = $props();

	const uid = $props.id();
	const person = $derived(ich());
	const admin = $derived(istAdmin(person));
	const verantwortlich = $derived(person.stufe === 'verantwortlich');
	const antrag = $derived(offeneUebergabe());
	const sperren = $derived(aktiveSperren(stichtag));
	const admins = $derived(demo.personen.filter((p) => p.stufe === 'admin'));
	const name = (id: string | undefined) =>
		demo.personen.find((p) => p.id === id)?.name ?? 'eine Person';
	const sichtbar = $derived(verantwortlich || (admin && (!!antrag || sperren.length > 0)));

	type Schritt = { titel: string; datum?: string; erledigt: boolean; mails?: string[] };
	function schritte(a: Uebergabeantrag): Schritt[] {
		const tage = benachrichtigungen(a);
		return [
			{ titel: `Beantragt von ${a.vonName}`, datum: a.gestellt, erledigt: true },
			a.bestaetigt
				? { titel: `Bestätigt von ${a.bestaetigtVonName}`, datum: a.bestaetigt, erledigt: true }
				: {
						titel: 'Wartet auf eine zweite Verantwortliche',
						datum: tagPlus(a.gestellt, ENTWURF_TAGE),
						erledigt: false
					},
			...[1, 7, 13].map((tag, i) => ({
				titel: `Benachrichtigung an den Admin (Tag ${tag})`,
				datum: tage[i],
				erledigt: !!tage[i] && tage[i] <= stichtag,
				mails: tage[i]
					? admins.map(
							(p) =>
								`Mail an ${p.name} am ${datumText(tage[i])} (Testversion: wird nicht verschickt)`
						)
					: undefined
			})),
			{
				titel: `${name(a.zielId)} wird zusätzlich Admin`,
				datum: a.bestaetigt ? vollzugAm(a) : undefined,
				erledigt: false
			}
		];
	}

	const schrittDatum = (s: Schritt, i: number) => {
		if (!s.datum) return 'nach der Bestätigung';
		if (i === 1 && !s.erledigt) return `verfällt am ${datumText(s.datum)}`;
		return datumText(s.datum);
	};

	// --- Beantragen ------------------------------------------------------------
	let beantragenOffen = $state(false);
	let ziel = $state('');
	let zielVersucht = $state(false);
	const kandidaten = $derived(demo.personen.filter((p) => p.stufe === 'verantwortlich'));
	const zielFehler = $derived(
		zielVersucht && !ziel ? 'Bitte wähle, wer zusätzlich Admin werden soll.' : undefined
	);

	function beantragenOeffnen() {
		ziel = '';
		zielVersucht = false;
		beantragenOffen = true;
	}
	function beantragenPruefen(): boolean {
		zielVersucht = true;
		if (ziel) return true;
		document.querySelector<HTMLInputElement>(`#ziel-${uid} input`)?.focus();
		return false;
	}
	function beantragen() {
		if (uebergabeBeantragen(ziel, stichtag))
			melden('Beantragt. Jetzt muss eine zweite Verantwortliche bestätigen.');
		else melden('Das war nicht möglich.');
	}

	// --- Bestätigen, Zurückziehen, Widersprechen -------------------------------
	let bestaetigenOffen = $state(false);
	let zurueckOffen = $state(false);
	let widerOffen = $state(false);

	function bestaetigen() {
		if (antrag && uebergabeBestaetigen(antrag.id, stichtag))
			melden('Bestätigt. Der Admin wird benachrichtigt.');
		else melden('Das war nicht möglich.');
	}
	function zurueckziehen() {
		if (antrag && uebergabeZurueckziehen(antrag.id, stichtag)) melden('Antrag zurückgezogen.');
		else melden('Das war nicht möglich.');
	}
	function widersprechen() {
		// Antrag vorher festhalten: Nach dem Widerspruch ist er nicht mehr offen,
		// `antrag` ist dann undefined.
		const a = antrag;
		if (a && uebergabeWidersprechen(a.id, stichtag))
			melden(`Widersprochen. ${name(a.zielId)} wird nicht Admin.`);
		else melden('Das war nicht möglich.');
	}

	// --- Sperre aufheben -------------------------------------------------------
	let sperreAntrag = $state<Uebergabeantrag>();
	let sperreOffen = $state(false);
	let mitRolle = $state(false);

	function sperreOeffnen(a: Uebergabeantrag) {
		sperreAntrag = a;
		mitRolle = false;
		sperreOffen = true;
	}
	function aufheben() {
		if (!sperreAntrag) return;
		if (sperreAufheben(sperreAntrag.id, mitRolle, stichtag))
			melden(
				mitRolle
					? `Sperre aufgehoben. ${sperreAntrag.vonName} und ${sperreAntrag.bestaetigtVonName} sind jetzt GL.`
					: 'Sperre aufgehoben.'
			);
		else melden('Das war nicht möglich.');
	}
</script>

{#if sichtbar}
	<section class="uebergabe" aria-labelledby="titel-{uid}">
		<!-- User 30.11.: Erklärsatz hinter ⓘ. -->
		<div class="titelzeile">
			<h2 id="titel-{uid}">Admin-Übergabe</h2>
			<Erklaerung
				titel="Admin-Übergabe"
				text="Wenn der Admin länger nicht erreichbar ist, könnt ihr zu zweit beantragen, dass eine Verantwortliche zusätzlich Admin wird. Der Admin kann 14 Tage lang widersprechen."
			/>
		</div>

		{#if !antrag && verantwortlich}
			<div class="knoepfe">
				<Knopf onclick={beantragenOeffnen}>Übergabe beantragen…</Knopf>
			</div>
		{/if}

		{#if antrag}
			<div class="karte">
				<p class="kopf">
					{#if antrag.status === 'laeuft'}
						{antrag.vonName} und {antrag.bestaetigtVonName} möchten, dass {name(antrag.zielId)} zusätzlich
						Admin wird.
					{:else}
						{antrag.vonName} möchte, dass {name(antrag.zielId)} zusätzlich Admin wird.
					{/if}
				</p>
				<ol class="zeitleiste" aria-label="Ablauf des Antrags">
					{#each schritte(antrag) as s, i (i)}
						<li class:erledigt={s.erledigt}>
							<span class="punkt" aria-hidden="true"></span>
							<div class="schritt">
								<span class="titel">{s.titel}</span>
								<span class="datum">{schrittDatum(s, i)}</span>
								{#if s.mails}
									{#each s.mails as m (m)}<span class="mail">{m}</span>{/each}
								{/if}
							</div>
						</li>
					{/each}
				</ol>
				<div class="knoepfe">
					{#if darfUebergabeBestaetigen(antrag, stichtag)}
						<Knopf variante="haupt" onclick={() => (bestaetigenOffen = true)}>Bestätigen</Knopf>
					{/if}
					<UebergabeZustimmen {antrag} {stichtag} />
					{#if admin && antrag.status === 'laeuft'}
						<Knopf variante="gefahr" onclick={() => (widerOffen = true)}>Widersprechen</Knopf>
					{/if}
					{#if antrag.vonId === person.id || antrag.bestaetigtVonId === person.id}
						<Knopf variante="leise" onclick={() => (zurueckOffen = true)}>Zurückziehen</Knopf>
					{/if}
				</div>
			</div>
		{/if}

		{#each sperren as { antrag: a, bis } (a.id)}
			<div class="sperre-zeile">
				<p class="sperre">
					{a.vonName} und {a.bestaetigtVonName} können bis {datumText(bis)} keinen neuen Antrag stellen.
				</p>
				{#if admin}
					<Knopf onclick={() => sperreOeffnen(a)}>Sperre aufheben…</Knopf>
				{/if}
			</div>
		{/each}
	</section>
{/if}

<Bestaetigung
	bind:offen={beantragenOffen}
	rueckmeldung="senden"
	titel="Admin-Übergabe beantragen"
	bestaetigenText="Beantragen"
	pruefen={beantragenPruefen}
	onbestaetigen={beantragen}
>
	<div class="inhalt">
		<p>
			Eine zweite Verantwortliche muss den Antrag innerhalb von {ENTWURF_TAGE} Tagen bestätigen. Danach
			hat der Admin {FRIST_TAGE} Tage Zeit zu widersprechen.
		</p>
		<fieldset
			id="ziel-{uid}"
			class="ziele"
			aria-describedby={zielFehler ? `ziel-${uid}-fehler` : undefined}
		>
			<legend>Wer soll zusätzlich Admin werden?</legend>
			{#each kandidaten as p (p.id)}
				<label class="ziel" class:gewaehlt={ziel === p.id}>
					<input type="radio" name="ziel-{uid}" value={p.id} bind:group={ziel} />
					<span class="ziel-name">{p.name}{p.id === person.id ? ' (du)' : ''}</span>
				</label>
			{/each}
			{#if zielFehler}<span class="fehler" id="ziel-{uid}-fehler">{zielFehler}</span>{/if}
		</fieldset>
	</div>
</Bestaetigung>

{#if antrag}
	<Bestaetigung
		bind:offen={bestaetigenOffen}
		rueckmeldung="senden"
		titel="Antrag bestätigen?"
		bestaetigenText="Bestätigen"
		onbestaetigen={bestaetigen}
	>
		Ab heute hat der Admin {FRIST_TAGE} Tage Zeit zu widersprechen. Ohne Widerspruch wird {name(
			antrag.zielId
		)} am {datumText(tagPlus(stichtag, FRIST_TAGE))} zusätzlich Admin.
	</Bestaetigung>

	<Bestaetigung
		bind:offen={zurueckOffen}
		rueckmeldung="zurueckziehen"
		titel="Antrag zurückziehen?"
		bestaetigenText="Zurückziehen"
		gefaehrlich
		onbestaetigen={zurueckziehen}
	>
		Der Antrag endet. {name(antrag.zielId)} wird nicht zusätzlich Admin.
	</Bestaetigung>

	<Bestaetigung
		bind:offen={widerOffen}
		rueckmeldung="ablehnen"
		titel="Dem Antrag widersprechen?"
		bestaetigenText="Widersprechen"
		gefaehrlich
		onbestaetigen={widersprechen}
	>
		{name(antrag.zielId)} wird nicht zusätzlich Admin. {antrag.vonName} und {antrag.bestaetigtVonName}
		können danach 90 Tage lang keinen neuen Antrag gemeinsam stellen.
	</Bestaetigung>
{/if}

{#if sperreAntrag}
	<Bestaetigung
		bind:offen={sperreOffen}
		rueckmeldung="entsperren"
		titel="Sperre aufheben?"
		bestaetigenText="Sperre aufheben"
		gefaehrlich={mitRolle}
		onbestaetigen={aufheben}
	>
		<div class="inhalt">
			<p>
				{sperreAntrag.vonName} und {sperreAntrag.bestaetigtVonName} können danach wieder gemeinsam einen
				Antrag stellen.
			</p>
			<label class="haken">
				<input type="checkbox" bind:checked={mitRolle} />
				<span>Beiden die Rolle Verantwortliche nehmen</span>
			</label>
			<p class="leise">Beide werden dann GL. Sie bleiben in der Leitung.</p>
		</div>
	</Bestaetigung>
{/if}

<style>
	.uebergabe {
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
		min-width: 0;
		margin-top: var(--abstand-5);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.karte {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		min-width: 0;
	}
	.zeitleiste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0;
	}
	.zeitleiste li {
		position: relative;
		display: flex;
		gap: var(--abstand-3);
		padding-bottom: var(--abstand-3);
	}
	.zeitleiste li:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 6px;
		top: 16px;
		bottom: 0;
		width: 2px;
		background: var(--farbe-linie);
	}
	.punkt {
		flex-shrink: 0;
		width: 14px;
		height: 14px;
		margin-top: 3px;
		border-radius: 50%;
		border: 2px solid var(--akzent);
		background: var(--flaeche);
	}
	.erledigt .punkt {
		background: var(--akzent);
	}
	.schritt {
		display: grid;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.titel {
		font-weight: 700;
	}
	.datum,
	.mail,
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.sperre {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
		color: var(--text);
		font-weight: 700;
	}
	.sperre-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.sperre-zeile .sperre {
		flex: 1 1 240px;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.knoepfe:empty {
		display: none;
	}
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	.ziele {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.ziel {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
	}
	.ziel.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.ziel input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.ziel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.ziel-name {
		font-weight: 700;
	}
	.haken {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-weight: 700;
		cursor: pointer;
	}
	.haken input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
