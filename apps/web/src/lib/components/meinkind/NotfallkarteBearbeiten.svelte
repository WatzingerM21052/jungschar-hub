<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import { einwilligen, kindBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind, KindErnaehrung, Kontaktperson } from '#lib/verwaltung/modell.ts';

	/*
	 * Notfallkarte der Familie (Paket 4, Spez. §4.5): zwei Kontakte, Allergene
	 * (die 14 Hauptallergene), Medikamente, Ernährung. Ohne gültige Einwilligung
	 * in Gesundheitsdaten gibt es nur „Einwilligen und ausfüllen“ (wenn man
	 * einwilligen darf): erst die Einwilligung, dann das Formular.
	 */
	let {
		kind,
		stichtag,
		darfEinwilligen
	}: { kind: Kind; stichtag: string; darfEinwilligen: boolean } = $props();

	const gueltig = $derived(gesundheitGueltig(kind.einwilligung, stichtag));
	const ernaehrungen: KindErnaehrung[] = ['isst alles', 'vegetarisch', 'vegan'];
	const leer = (): Kontaktperson => ({ name: '', beziehung: '', telefon: '' });

	let einwilligenOffen = $state(false);
	let offen = $state(false);
	let kontakte = $state<Kontaktperson[]>([leer(), leer()]);
	let auswahl = $state<AllergenId[]>([]);
	let medikamente = $state('');
	let ernaehrung = $state<KindErnaehrung | ''>('');
	let versucht = $state(false);

	const ausgefuellt = (k: Kontaktperson) => !!(k.name.trim() || k.telefon.trim());
	// Fehler je Kontakt: Name und Telefon gehören zusammen, Kontakt 1 ist Pflicht.
	const fehler = $derived(
		kontakte.map((k, i) => {
			if (!versucht) return {};
			if (i === 0 && !ausgefuellt(k) && !ausgefuellt(kontakte[1]))
				return { name: 'Bitte trag mindestens einen Notfallkontakt ein.' };
			if (!ausgefuellt(k)) return {};
			return {
				name: k.name.trim() ? undefined : 'Bitte gib einen Namen an.',
				telefon: k.telefon.trim() ? undefined : 'Bitte gib eine Telefonnummer an.'
			};
		}) as { name?: string; telefon?: string }[]
	);

	function oeffnen() {
		const n = $state.snapshot(kind.notfall);
		kontakte = [n.kontakte[0] ?? leer(), n.kontakte[1] ?? leer()];
		auswahl = [...n.allergene];
		medikamente = n.medikamente ?? '';
		ernaehrung = n.ernaehrung ?? '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		for (const [i, f] of fehler.entries()) {
			const feld = f.name ? 'name' : f.telefon ? 'telefon' : null;
			if (!feld) continue;
			document.getElementById(`notfall-${feld}-${i}-${kind.id}`)?.focus();
			return false;
		}
		return true;
	}

	function speichern() {
		const notfall: Kind['notfall'] = {
			...$state.snapshot(kind.notfall),
			kontakte: kontakte.filter(ausgefuellt).map((k) => ({
				name: k.name.trim(),
				beziehung: k.beziehung.trim(),
				telefon: k.telefon.trim()
			})),
			// Reihenfolge wie in der Liste der 14 Allergene.
			allergene: allergene.map((a) => a.id).filter((id) => auswahl.includes(id)),
			medikamente: medikamente.trim() || undefined,
			ernaehrung: ernaehrung || undefined
		};
		melden(
			kindBearbeiten(kind.id, { notfall }, stichtag)
				? 'Notfallkarte gespeichert.'
				: 'Nichts geändert.'
		);
	}

	async function eingewilligt() {
		if (!einwilligen(kind.id, 'gesundheit', stichtag)) return;
		await tick();
		oeffnen();
	}
</script>

{#if gueltig}
	<Knopf onclick={oeffnen}>Notfallkarte bearbeiten</Knopf>
{:else if darfEinwilligen}
	<Knopf variante="haupt" onclick={() => (einwilligenOffen = true)}>Einwilligen und ausfüllen</Knopf
	>
	<Bestaetigung
		bind:offen={einwilligenOffen}
		rueckmeldung="einwilligen"
		titel="Gesundheitsdaten freigeben?"
		bestaetigenText="Einwilligen"
		onbestaetigen={eingewilligt}
	>
		Die Notfallkarte sehen nur die Gruppenleitung und bei Aktionen die Lagerleitung, damit {kind.vorname}
		im Notfall gut versorgt ist. Die Einwilligung lässt sich jederzeit widerrufen.
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen
	rueckmeldung="karte"
	titel="Notfallkarte von {kind.vorname}"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		{#each kontakte as k, i (i)}
			<fieldset>
				<legend
					>Kontakt {i + 1}{#if i === 1}<span class="optional">&nbsp;(freiwillig)</span>{/if}</legend
				>
				<Feld id="notfall-name-{i}-{kind.id}" label="Name" pflicht fehler={fehler[i]?.name}>
					{#snippet children(a)}
						<input {...a} type="text" autocomplete="off" bind:value={k.name} />
					{/snippet}
				</Feld>
				<Feld id="notfall-beziehung-{i}-{kind.id}" label="Beziehung" hilfe="z. B. Mama, Opa">
					{#snippet children(a)}
						<input {...a} type="text" autocomplete="off" bind:value={k.beziehung} />
					{/snippet}
				</Feld>
				<Feld
					id="notfall-telefon-{i}-{kind.id}"
					label="Telefon"
					pflicht
					fehler={fehler[i]?.telefon}
				>
					{#snippet children(a)}
						<input {...a} type="tel" autocomplete="off" bind:value={k.telefon} />
					{/snippet}
				</Feld>
			</fieldset>
		{/each}

		<fieldset>
			<legend>Allergien</legend>
			<p class="hilfe">Die 14 Hauptallergene. Nichts angekreuzt heißt: keine bekannt.</p>
			<div class="allergene">
				{#each allergene as a (a.id)}
					<label class="haken">
						<input type="checkbox" value={a.id} bind:group={auswahl} />
						<span>{a.name}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<Feld
			id="notfall-medikamente-{kind.id}"
			label="Medikamente"
			hilfe="z. B. Asthmaspray im Rucksack"
		>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" maxlength="120" bind:value={medikamente} />
			{/snippet}
		</Feld>

		<Feld id="notfall-ernaehrung-{kind.id}" label="Ernährung">
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={ernaehrung}
					optionen={[
						{ wert: '', text: 'Keine Angabe' },
						...ernaehrungen.map((e) => ({ wert: e, text: e }))
					]}
					onwahl={(w) => (ernaehrung = w as typeof ernaehrung)}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: grid;
		gap: var(--abstand-4);
		color: var(--text);
	}
	fieldset {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-3) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	legend {
		padding: 0 var(--abstand-1);
		font-weight: 700;
	}
	.optional {
		font-weight: 400;
		color: var(--text-leise);
	}
	.hilfe {
		margin: -4px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.allergene {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
		gap: var(--abstand-1) var(--abstand-2);
	}
	.haken {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
		line-height: 1.25;
	}
	.haken input {
		width: 22px;
		height: 22px;
		flex-shrink: 0;
		margin: 0;
		accent-color: var(--akzent);
	}
</style>
