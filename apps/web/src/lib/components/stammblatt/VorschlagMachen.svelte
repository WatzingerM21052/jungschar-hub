<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { allergene, type AllergenId } from '#lib/allergene.ts';
	import { vorschlagMachen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Aenderung, ErlaubnisId, Kind } from '#lib/verwaltung/modell.ts';
	import { aenderungText, erlaubnisKatalog } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Vorschlag der Leitung zu Allergien oder Erlaubnissen (Spez. §3.2): gilt
	 * sofort, die Eltern bestätigen ihn später (Paket 4). Angeboten wird nur, was
	 * wirklich etwas ändert: kein Ergänzen einer schon eingetragenen Allergie,
	 * keine Erlaubnis auf ihren jetzigen Wert.
	 */
	let {
		kind,
		bereich,
		stichtag
	}: { kind: Kind; bereich: 'allergie' | 'erlaubnis'; stichtag: string } = $props();

	let offen = $state(false);

	// Allergien
	type Richtung = 'ergaenzen' | 'entfernen';
	let richtung = $state<Richtung>('ergaenzen');
	let allergen = $state<AllergenId | ''>('');
	const auswahlAllergene = $derived(
		allergene.filter((a) => kind.notfall.allergene.includes(a.id) === (richtung === 'entfernen'))
	);

	// Erlaubnisse
	let erlaubnis = $state<ErlaubnisId>(erlaubnisKatalog[0].id);
	let wert = $state<'ja' | 'nein'>('ja');
	const jetzt = (id: ErlaubnisId) =>
		kind.erlaubnisse[id] === true ? 'ja' : kind.erlaubnisse[id] === false ? 'nein' : 'noch offen';

	let versucht = $state(false);
	const fehler = $derived.by(() => {
		if (!versucht) return undefined;
		if (bereich === 'allergie') return allergen ? undefined : 'Bitte wähle ein Allergen.';
		if (jetzt(erlaubnis) !== wert) return undefined;
		const e = erlaubnisKatalog.find((x) => x.id === erlaubnis)!;
		return `„${e.label}“ steht schon auf „${wert}“.`;
	});

	function erlaubnisGewaehlt() {
		// Vorbelegt mit dem Gegenteil des jetzigen Werts: Das ist fast immer gemeint.
		wert = kind.erlaubnisse[erlaubnis] === true ? 'nein' : 'ja';
	}

	function oeffnen() {
		versucht = false;
		richtung = 'ergaenzen';
		allergen = '';
		erlaubnis = erlaubnisKatalog[0].id;
		erlaubnisGewaehlt();
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		if (!fehler) return true;
		// Fokus auf das erste ungültige Feld, wie beim Hinweis.
		const ziel =
			bereich === 'allergie'
				? document.getElementById(`vorschlag-allergen-${kind.id}`)
				: document.querySelector<HTMLInputElement>(`#vorschlag-wert-${kind.id} input:checked`);
		ziel?.focus();
		return false;
	}

	function bestaetigen() {
		const aenderung: Aenderung =
			bereich === 'allergie'
				? { bereich, allergen: allergen as AllergenId, hinzufuegen: richtung === 'ergaenzen' }
				: { bereich, erlaubnis, wert: wert === 'ja' };
		const geaendert = vorschlagMachen(kind.id, aenderung, stichtag);
		melden(geaendert ? aenderungText(aenderung) : 'Das ist schon so eingetragen.');
	}
</script>

<!-- Design-Runde B2 (L-22): Unterzeile sagt, wem man etwas vorschlägt. -->
<span class="vorschlag">
	<Knopf onclick={oeffnen}>Vorschlag machen</Knopf>
	<span class="unter">den Eltern eine Änderung vorschlagen</span>
</span>

<Bestaetigung
	bind:offen
	rueckmeldung="senden"
	titel={bereich === 'allergie' ? 'Allergie ändern' : 'Erlaubnis ändern'}
	bestaetigenText="Vorschlag eintragen"
	{pruefen}
	onbestaetigen={bestaetigen}
>
	<div class="formular">
		{#if bereich === 'allergie'}
			{#if kind.notfall.allergene.length}
				<div class="links">
					<Umschalter
						bezeichnung="Allergie ergänzen oder entfernen"
						optionen={[
							{ id: 'ergaenzen', label: 'Ergänzen' },
							{ id: 'entfernen', label: 'Entfernen' }
						]}
						bind:wert={() => richtung, (r) => ((richtung = r), (allergen = ''))}
					/>
				</div>
			{/if}
			<Feld id="vorschlag-allergen-{kind.id}" label="Allergen" pflicht {fehler}>
				{#snippet children(a)}
					<select {...a} bind:value={allergen}>
						<option value="" disabled>Bitte wählen</option>
						{#each auswahlAllergene as al (al.id)}
							<option value={al.id}>{al.name}</option>
						{/each}
					</select>
				{/snippet}
			</Feld>
		{:else}
			<Feld id="vorschlag-erlaubnis-{kind.id}" label="Erlaubnis" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={erlaubnis} onchange={erlaubnisGewaehlt}>
						{#each erlaubnisKatalog as e (e.id)}
							<option value={e.id}>{e.label} (jetzt: {jetzt(e.id)})</option>
						{/each}
					</select>
				{/snippet}
			</Feld>
			<div class="neu">
				<span class="neu-label" aria-hidden="true">Neu</span>
				<Umschalter
					id="vorschlag-wert-{kind.id}"
					bezeichnung="Neuer Wert"
					optionen={[
						{ id: 'ja', label: 'Ja' },
						{ id: 'nein', label: 'Nein' }
					]}
					beschrieben={fehler ? `vorschlag-wert-${kind.id}-fehler` : undefined}
					ungueltig={!!fehler}
					bind:wert
				/>
				{#if fehler}<span class="fehler" id="vorschlag-wert-{kind.id}-fehler">{fehler}</span>{/if}
			</div>
		{/if}
		<p class="gilt">Gilt sofort. Die Eltern bekommen den Vorschlag zum Bestätigen.</p>
	</div>
</Bestaetigung>

<style>
	.vorschlag {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.formular {
		display: grid;
		gap: var(--abstand-3);
	}
	.links {
		justify-self: start;
	}
	.neu {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
	}
	.neu-label {
		font-weight: 700;
		font-size: 14px;
		color: var(--text);
	}
	.fehler {
		flex-basis: 100%;
		font-size: 14px;
		font-weight: 700;
		color: var(--warnung);
	}
	.gilt {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		font-size: 14px;
		font-weight: 700;
	}
</style>
