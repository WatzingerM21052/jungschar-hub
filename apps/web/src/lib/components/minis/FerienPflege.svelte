<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KlappPfeil from '#lib/components/KlappPfeil.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import type { FerienEingabe } from '#lib/demo/minisFerien.svelte.ts';
	import {
		FERIEN_NAME_MAX,
		ferienFehler,
		ferienLueckeText,
		tagPunkt,
		type Ferien
	} from '#lib/minis/ferien.ts';

	/*
	 * Ferien pflegen im Reiter „Neuer Plan“ (Rework P9f2b, Spez. §2.1): die
	 * Ferien, die den Planzeitraum [von, bis] berühren, als kompakte Liste;
	 * „Alle Ferien zeigen“ klappt die ganze Tabelle auf. Je Ferien ⋯ mit
	 * „Bearbeiten“ (Dialog mittel) und „Entfernen“ (Rückfrage). „Ferien
	 * ergänzen“ für schulautonome Tage, „Zurücksetzen“ auf die OÖ-Tabelle mit
	 * Rückfrage. Gespeichert wird über die Handler der Seite; `onergaenzen`
	 * und `onaendern` sagen, ob es geklappt hat (sonst bleibt der Dialog offen).
	 *
	 * Review W3: Reicht der Plan über die hinterlegten Ferien hinaus (`luecke`,
	 * z. B. ab 13.9.2027, weil 2027/28 noch nicht veröffentlicht ist), steht
	 * ein Warnhinweis da statt still „keine Ferien“.
	 */
	let {
		ferien,
		von,
		bis,
		luecke,
		onergaenzen,
		onaendern,
		onentfernen,
		onzuruecksetzen
	}: {
		ferien: readonly Ferien[];
		von: string;
		bis: string;
		/** Erster Tag im Plan ohne hinterlegte Ferien. */
		luecke?: string;
		onergaenzen: (e: FerienEingabe) => boolean;
		onaendern: (id: string, e: FerienEingabe) => boolean;
		onentfernen: (id: string) => void;
		onzuruecksetzen: () => void;
	} = $props();

	const uid = $props.id();
	const sortiert = $derived([...ferien].sort((a, b) => a.von.localeCompare(b.von)));
	const imPlan = $derived(sortiert.filter((f) => f.von <= bis && f.bis >= von));
	let alle = $state(false);
	const sichtbar = $derived(alle ? sortiert : imPlan);

	/** '24.12.–6.1.' bzw. bei einem Tag '8.1.' */
	const zeit = (f: Ferien) =>
		f.von === f.bis ? tagPunkt(f.von) : `${tagPunkt(f.von)}–${tagPunkt(f.bis)}`;
	const jahr = (f: Ferien) => f.bis.slice(0, 4);

	// Dialog „Ferien ergänzen“ bzw. „Ferien bearbeiten“.
	let eingabeOffen = $state(false);
	let bearbeitet = $state<string | null>(null);
	let name = $state('');
	let erster = $state('');
	let letzter = $state('');
	let fehler = $state('');
	function oeffnen(f?: Ferien) {
		bearbeitet = f?.id ?? null;
		name = f?.name ?? '';
		erster = f?.von ?? '';
		letzter = f?.bis ?? '';
		fehler = '';
		eingabeOffen = true;
	}
	function speichern(): boolean {
		const e = { name, von: erster, bis: letzter };
		fehler = ferienFehler(e) ?? '';
		if (fehler) return false;
		const ok = bearbeitet ? onaendern(bearbeitet, e) : onergaenzen(e);
		if (!ok) fehler = 'Das hat nicht geklappt. Bitte die Eingaben prüfen.';
		return ok;
	}

	let entfernenOffen = $state(false);
	let entfernt = $state<Ferien | null>(null);
	let zuruecksetzenOffen = $state(false);
</script>

<div class="karte ferien">
	<p class="leise">
		Ferienwochen sind Wochen mit mindestens 4 Ferientagen. Die Zeiträume gelten für die ganze
		Pfarre.
	</p>
	{#if sichtbar.length}
		<ul class="liste" id="ferien-liste-{uid}" aria-label="Ferien">
			{#each sichtbar as f (f.id)}
				<li class="eintrag">
					<span class="kachel" aria-hidden="true"><Icon name="calendar-days" groesse={16} /></span>
					<span class="worte">
						<strong>{f.name}</strong>
						<span class="zeit">{zeit(f)}{jahr(f)}</span>
					</span>
					<MehrMenue
						bezeichnung={f.name}
						eintraege={[
							{ text: 'Bearbeiten', aktion: () => oeffnen(f) },
							{
								text: 'Entfernen',
								gefahr: true,
								aktion: () => {
									entfernt = f;
									entfernenOffen = true;
								}
							}
						]}
					/>
				</li>
			{/each}
		</ul>
	{:else if !luecke}
		<p class="leise">Im Planzeitraum liegen keine Ferien.</p>
	{/if}
	{#if luecke}
		<p class="warnung" role="note">
			<Icon name="triangle-alert" groesse={16} /><span
				>{ferienLueckeText(luecke)} Bitte über „Ferien ergänzen“ eintragen.</span
			>
		</p>
	{/if}
	{#if sortiert.length > imPlan.length || alle}
		<button
			type="button"
			class="aufklappen"
			aria-expanded={alle}
			aria-controls="ferien-liste-{uid}"
			onclick={() => (alle = !alle)}
			>{alle ? 'Nur Ferien im Plan zeigen' : `Alle Ferien zeigen (${sortiert.length})`}<KlappPfeil
				offen={alle}
				groesse={16}
			/></button
		>
	{/if}
	<div class="knoepfe">
		<Knopf onclick={() => oeffnen()}><Icon name="plus" groesse={16} />Ferien ergänzen</Knopf>
		<Knopf variante="leise" onclick={() => (zuruecksetzenOffen = true)}
			>Auf hinterlegte Ferien zurücksetzen</Knopf
		>
	</div>
</div>

<Bestaetigung
	bind:offen={eingabeOffen}
	rueckmeldung="kalender"
	titel={bearbeitet ? 'Ferien bearbeiten' : 'Ferien ergänzen'}
	groesse="mittel"
	icon="calendar-days"
	erklaerung="Zum Beispiel schulautonome Tage. Erster und letzter Tag zählen mit."
	bestaetigenText="Speichern"
	pruefen={speichern}
	onbestaetigen={() => {}}
>
	<div class="felder">
		<label class="feld name">
			<span>Name</span>
			<input type="text" bind:value={name} maxlength={FERIEN_NAME_MAX} autocomplete="off" />
		</label>
		<div class="tage">
			<label class="feld">
				<span>Erster Tag</span>
				<input type="date" bind:value={erster} />
			</label>
			<label class="feld">
				<span>Letzter Tag</span>
				<input type="date" bind:value={letzter} min={erster || undefined} />
			</label>
		</div>
		{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={entfernenOffen}
	rueckmeldung="loeschen"
	titel="Ferien entfernen?"
	bestaetigenText="Entfernen"
	gefaehrlich
	onbestaetigen={() => entfernt && onentfernen(entfernt.id)}
>
	{#if entfernt}
		<p class="dialog-text">
			„{entfernt.name}“ ({zeit(entfernt)}) zählt dann nicht mehr als Ferien.
		</p>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={zuruecksetzenOffen}
	titel="Ferien zurücksetzen?"
	bestaetigenText="Zurücksetzen"
	gefaehrlich
	onbestaetigen={onzuruecksetzen}
>
	<p class="dialog-text">
		Eigene Änderungen gehen verloren, es gelten wieder die hinterlegten OÖ-Schulferien.
	</p>
</Bestaetigung>

<style>
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
	}
	.ferien {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.warnung {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 600;
	}
	.warnung :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.eintrag:last-child {
		border-bottom: none;
	}
	.kachel {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--navigation) 12%, var(--flaeche));
		color: var(--text-stark);
	}
	.worte {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--abstand-2);
		flex: 1;
		min-width: 0;
	}
	.zeit {
		color: var(--text-leise);
		font-size: var(--text-klein);
		white-space: nowrap;
	}
	.aufklappen {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		align-self: flex-start;
		min-height: 44px;
		padding: 0 var(--abstand-1);
		border: none;
		background: none;
		color: var(--text-stark);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.aufklappen:hover {
		text-decoration: underline;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.tage {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.feld span {
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.feld input {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.dialog-text {
		margin: 0;
	}
</style>
