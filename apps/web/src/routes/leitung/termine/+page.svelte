<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import TerminZeile from '#lib/components/TerminZeile.svelte';
	import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import { demo, terminAbsagen, terminAnlegen } from '#lib/demo/zustand.svelte.ts';
	import {
		grenzen,
		hatFehler,
		pruefeTermin,
		type Fehler,
		type TerminEingabe
	} from '#lib/eingaben.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	// Termine nur für die eigenen Gruppen.
	const meineGruppen = gruppen.filter((g) => ichLeitung.gruppen.includes(g.id));

	const leer = (): TerminEingabe => ({
		titel: '',
		datum: '',
		beginn: '',
		ende: '',
		ort: '',
		hinweis: ''
	});
	let eingabe = $state(leer());
	let gruppeId = $state(meineGruppen[0].id);
	let gesendet = $state(false); // erst nach dem ersten Absenden live prüfen
	const fehler: Fehler<TerminEingabe> = $derived(gesendet ? pruefeTermin(eingabe, heute) : {});
	let fragen = $state(false);
	let zuletzt = $state<string | null>(null);

	const gruppeName = $derived(meineGruppen.find((g) => g.id === gruppeId)!.name);

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		gesendet = true;
		if (hatFehler(pruefeTermin(eingabe, heute))) {
			// Fokus auf das erste fehlerhafte Feld, damit man sofort korrigieren kann.
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		fragen = true;
	}

	function speichern() {
		terminAnlegen(eingabe, gruppeId);
		melden(`„${eingabe.titel.trim()}“ steht jetzt im Kalender.`);
		zuletzt = eingabe.titel.trim();
		eingabe = leer();
		gesendet = false;
	}

	const kommende = $derived(
		demo.termine
			.filter(
				(t) => (ichLeitung.gruppen as string[]).includes(t.gruppe) && t.start.slice(0, 10) >= heute
			)
			.sort((a, b) => a.start.localeCompare(b.start))
	);

	let absage = $state<KalenderTermin | null>(null);
	let absageOffen = $state(false);
</script>

<svelte:head><title>Termine planen · Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsbereich"
	titel="Termine planen"
	untertitel="Neue Termine erscheinen sofort im Kalender der Familien."
/>

<div class="spalten">
	<section aria-labelledby="neu-titel">
		<h2 class="abschnitt" id="neu-titel">Neuer Termin</h2>
		{#if zuletzt}
			<div class="erfolg">
				<InfoBox art="gut" titel="Gespeichert">
					„{zuletzt}“ steht im Kalender. <a href={resolve('/kalender')}>Im Kalender ansehen</a>
				</InfoBox>
			</div>
		{/if}
		<form class="karte" novalidate onsubmit={absenden}>
			<Feld id="t-gruppe" label="Für welche Gruppe?" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={gruppeId}>
						{#each meineGruppen as g (g.id)}
							<option value={g.id}>Gruppe {g.name}</option>
						{/each}
					</select>
				{/snippet}
			</Feld>
			<Feld
				id="t-titel"
				label="Titel"
				pflicht
				fehler={fehler.titel}
				hilfe="z. B. Gruppenstunde, Herbstwerkstatt"
			>
				{#snippet children(a)}
					<input
						{...a}
						type="text"
						maxlength={grenzen.titel}
						autocomplete="off"
						bind:value={eingabe.titel}
					/>
				{/snippet}
			</Feld>
			<div class="reihe">
				<Feld id="t-datum" label="Datum" pflicht fehler={fehler.datum}>
					{#snippet children(a)}
						<input {...a} type="date" min={heute} bind:value={eingabe.datum} />
					{/snippet}
				</Feld>
				<Feld id="t-beginn" label="Beginn" pflicht fehler={fehler.beginn}>
					{#snippet children(a)}
						<input {...a} type="time" bind:value={eingabe.beginn} />
					{/snippet}
				</Feld>
				<Feld id="t-ende" label="Ende" fehler={fehler.ende}>
					{#snippet children(a)}
						<input {...a} type="time" bind:value={eingabe.ende} />
					{/snippet}
				</Feld>
			</div>
			<Feld id="t-ort" label="Ort" pflicht fehler={fehler.ort}>
				{#snippet children(a)}
					<input {...a} type="text" list="orte" maxlength={grenzen.ort} bind:value={eingabe.ort} />
				{/snippet}
			</Feld>
			<datalist id="orte">
				<option value="Pfarrheim"></option>
				<option value="Pfarrkirche"></option>
				<option value="Pfarrsaal"></option>
				<option value="Kirchenplatz"></option>
			</datalist>
			<Feld
				id="t-hinweis"
				label="Hinweis für die Familien"
				fehler={fehler.hinweis}
				hilfe="{eingabe.hinweis.length} von {grenzen.hinweis} Zeichen, z. B. „Hausschuhe mitnehmen“"
			>
				{#snippet children(a)}
					<input {...a} type="text" maxlength={grenzen.hinweis} bind:value={eingabe.hinweis} />
				{/snippet}
			</Feld>
			{#if gesendet && hatFehler(fehler)}
				<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
			{/if}
			<button type="submit" class="haupt">Termin speichern</button>
		</form>
	</section>

	<section aria-labelledby="kommend-titel">
		<h2 class="abschnitt" id="kommend-titel">Kommende Termine deiner Gruppe</h2>
		{#if kommende.length === 0}
			<Leer titel="Noch nichts geplant" />
		{:else}
			<ul class="liste">
				{#each kommende as t (t.id)}
					<li class="eintrag">
						<span class="tag">{formatTag(t.start)}</span>
						<ul><TerminZeile termin={t} nurGruppe /></ul>
						{#if !demo.abgesagt.includes(t.id)}
							<button
								type="button"
								class="absagen"
								aria-label="{t.titel} am {formatTag(t.start)} absagen"
								onclick={() => {
									absage = t;
									absageOffen = true;
								}}>Absagen</button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<Bestaetigung
	bind:offen={fragen}
	titel="Termin speichern?"
	bestaetigenText="Speichern"
	onbestaetigen={speichern}
>
	<strong>{eingabe.titel.trim()}</strong> für die Gruppe {gruppeName}
	{#if eingabe.datum && eingabe.beginn}am {formatTag(`${eingabe.datum}T${eingabe.beginn}`)} um {formatUhrzeit(
			`${eingabe.datum}T${eingabe.beginn}`
		)} Uhr{/if}, {eingabe.ort.trim()}. Der Termin erscheint sofort im Kalender der Familien.
</Bestaetigung>

{#if absage}
	<Bestaetigung
		bind:offen={absageOffen}
		titel="Termin absagen?"
		bestaetigenText="Ja, absagen"
		gefaehrlich
		onbestaetigen={() => {
			if (!absage) return;
			terminAbsagen(absage.id);
			melden(`„${absage.titel}“ ist abgesagt. Die Familien werden benachrichtigt.`);
		}}
	>
		<strong>{absage.titel}</strong> am {formatTag(absage.start)}. Der Termin bleibt im Kalender
		sichtbar, aber als abgesagt markiert, und die Familien der Gruppe bekommen eine Nachricht.
	</Bestaetigung>
{/if}

<style>
	.spalten {
		display: grid;
		gap: 8px;
	}
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			gap: 28px;
			align-items: start;
		}
	}
	.abschnitt {
		margin: 6px 0 12px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.erfolg {
		margin-bottom: 12px;
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
		gap: 12px;
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--farbe-warnung);
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.haupt {
		align-self: flex-start;
		min-height: 46px;
		padding: 0 22px;
		border: none;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: #ffffff;
	}
	.liste,
	.eintrag ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.liste {
		display: grid;
		gap: 12px;
	}
	.eintrag {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.tag {
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
		padding-left: 4px;
	}
	.absagen {
		align-self: flex-end;
		min-height: 44px;
		padding: 0 14px;
		border: none;
		background: none;
		color: var(--farbe-warnung);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
