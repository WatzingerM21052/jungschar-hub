<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { blattSpeichern, type Blatt } from '#lib/testraum/stammblatt.ts';
	import { telefonGueltig } from '#lib/verwaltung/abholung.ts';
	import type { ErlaubnisId, Erlaubnisse, Kontaktperson } from '#lib/verwaltung/modell.ts';
	import { ABHOLER_MAX, erlaubnisKatalog } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Erlaubnisse und Abholung eintragen: für die Familie oder, ohne verbundene
	 * Eltern, für die Leitung vom Zettel. Was noch niemand beantwortet hat, bleibt offen.
	 */
	let { onfertig, vomZettel = false }: { onfertig: () => Promise<void>; vomZettel?: boolean } =
		$props();

	type Wahl = 'ja' | 'nein' | '';
	type Zeile = Kontaktperson & { nr: number };
	let offen = $state(false);
	let kind = $state<{ id: string; vorname: string }>();
	let blatt = $state.raw<Blatt>();
	let wahl = $state<Partial<Record<ErlaubnisId, Wahl>>>({});
	let personen = $state<Zeile[]>([]);
	let versucht = $state(false);
	let naechste = 0;
	const zeile = (p: Kontaktperson): Zeile => ({ ...p, nr: naechste++ });

	export function oeffnen(k: { id: string; vorname: string }, b: Blatt, abholung: Kontaktperson[]) {
		kind = k;
		blatt = b;
		wahl = Object.fromEntries(
			Object.entries(b.erlaubnisse).map(([id, w]) => [id, w ? 'ja' : 'nein'])
		);
		personen = abholung.map(zeile);
		versucht = false;
		offen = true;
	}

	const fehler = (p: Kontaktperson) => ({
		name: versucht && !p.name.trim() ? 'Bitte gib einen Namen an.' : undefined,
		telefon:
			versucht && !telefonGueltig(p.telefon) ? 'Bitte gib eine gültige Nummer an.' : undefined
	});
	function pruefen() {
		versucht = true;
		return personen.every((p) => p.name.trim() && telefonGueltig(p.telefon));
	}
	async function senden() {
		if (!kind || !blatt) return;
		const erlaubnisse: Erlaubnisse = {};
		for (const { id } of erlaubnisKatalog) if (wahl[id]) erlaubnisse[id] = wahl[id] === 'ja';
		const e = await blattSpeichern({
			id: kind.id,
			stand: blatt.stand,
			...(blatt.darf.erlaubnisse ? { erlaubnisse } : {}),
			abholung: personen.map((p) => ({
				name: p.name.trim(),
				beziehung: p.beziehung.trim(),
				telefon: p.telefon.trim()
			}))
		});
		if (e.art !== 'ok') return absageText(e);
		await onfertig();
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	titel="{blatt?.darf.erlaubnisse ? 'Erlaubnisse und Abholung' : 'Abholung'} von {kind?.vorname}"
	erklaerung={vomZettel
		? 'Trag ein, was die Eltern unterschrieben haben, und heb den Zettel auf.'
		: undefined}
	bestaetigenText="Speichern"
	{pruefen}
	absenden={senden}
>
	<div class="formular">
		{#if blatt?.hinweis && !vomZettel}
			<InfoBox titel="Hinweis für die Leitung">{blatt.hinweis}</InfoBox>
		{/if}
		{#if blatt?.darf.erlaubnisse}
			<ul>
				{#each erlaubnisKatalog as e (e.id)}
					<li>
						<span class="name"><Icon name={e.icon} groesse="1.1em" /> {e.label}</span>
						<Umschalter
							bezeichnung={e.label}
							optionen={[
								{ id: 'ja', label: 'Ja' },
								{ id: 'nein', label: 'Nein' }
							]}
							bind:wert={() => wahl[e.id] ?? '', (w: Wahl) => (wahl[e.id] = w)}
						/>
					</li>
				{/each}
			</ul>
		{/if}
		<section aria-labelledby="abholer-titel">
			<h3 id="abholer-titel">Wer darf {kind?.vorname} abholen?</h3>
			{#each personen as p, i (p.nr)}
				{@const f = fehler(p)}
				<fieldset>
					<legend class="unsichtbar">Person {i + 1}</legend>
					<Feld id="abholer-name-{p.nr}" label="Name" pflicht fehler={f.name}>
						{#snippet children(a)}
							<input {...a} type="text" autocomplete="off" maxlength="80" bind:value={p.name} />
						{/snippet}
					</Feld>
					<Feld id="abholer-beziehung-{p.nr}" label="Beziehung">
						{#snippet children(a)}
							<input
								{...a}
								type="text"
								autocomplete="off"
								maxlength="40"
								placeholder="z. B. Oma"
								bind:value={p.beziehung}
							/>
						{/snippet}
					</Feld>
					<Feld id="abholer-telefon-{p.nr}" label="Telefon" pflicht fehler={f.telefon}>
						{#snippet children(a)}
							<input {...a} type="tel" autocomplete="off" maxlength="30" bind:value={p.telefon} />
						{/snippet}
					</Feld>
					<Knopf
						variante="leise"
						aria-label="{p.name || `Person ${i + 1}`} entfernen"
						onclick={() => (personen = personen.filter((x) => x.nr !== p.nr))}>Entfernen</Knopf
					>
				</fieldset>
			{:else}
				<p class="leise">Außer den Eltern noch niemand.</p>
			{/each}
			{#if personen.length < ABHOLER_MAX}
				<Knopf onclick={() => personen.push(zeile({ name: '', beziehung: '', telefon: '' }))}
					>Person hinzufügen</Knopf
				>
			{/if}
		</section>
	</div>
</Bestaetigung>

<style>
	.formular,
	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		justify-items: start;
	}
	.formular > :global(*) {
		width: 100%;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.name {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-weight: 700;
	}
	h3,
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
	}
	fieldset {
		display: grid;
		gap: var(--abstand-2) var(--abstand-3);
		width: 100%;
		margin: 0;
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	fieldset > :global(*) {
		min-width: 0;
	}
	fieldset :global(input) {
		width: 100%;
	}
	fieldset > :global(button) {
		justify-self: start;
		align-self: end;
	}
	@media (min-width: 560px) {
		fieldset {
			grid-template-columns: 1fr 1fr;
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
