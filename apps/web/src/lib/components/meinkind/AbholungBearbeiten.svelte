<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { kindBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind, Kontaktperson } from '#lib/verwaltung/modell.ts';

	/*
	 * Wer darf abholen? (Paket 4): Liste mit Hinzufügen und Entfernen. Entfernen
	 * geht ohne Rückfrage, die Meldung bietet „Rückgängig“ an. Ohne `darf` nur
	 * die Liste. `leerText` erlaubt der Leitung (Stammblatt ohne Eltern-Konto)
	 * einen Satz, der nicht die Eltern anspricht.
	 */
	let {
		kind,
		stichtag,
		darf,
		leerText = 'Niemand eingetragen. Dann holt nur ihr selbst ab.'
	}: { kind: Kind; stichtag: string; darf: boolean; leerText?: string } = $props();

	let offen = $state(false);
	let name = $state('');
	let beziehung = $state('');
	let telefon = $state('');
	let versucht = $state(false);

	const nameFehler = $derived(versucht && !name.trim() ? 'Bitte gib einen Namen an.' : undefined);
	const telefonFehler = $derived(
		versucht && !telefon.trim() ? 'Bitte gib eine Telefonnummer an.' : undefined
	);

	function oeffnen() {
		name = '';
		beziehung = '';
		telefon = '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		const ziel = nameFehler ? 'name' : telefonFehler ? 'telefon' : null;
		if (!ziel) return true;
		document.getElementById(`abholung-${ziel}-${kind.id}`)?.focus();
		return false;
	}

	function hinzufuegen() {
		const neu: Kontaktperson = {
			name: name.trim(),
			beziehung: beziehung.trim(),
			telefon: telefon.trim()
		};
		const liste = [...$state.snapshot(kind.abholung), neu];
		if (kindBearbeiten(kind.id, { abholung: liste }, stichtag))
			melden(`${neu.name} darf ${kind.vorname} abholen.`);
	}

	function entfernen(i: number) {
		const vorher = $state.snapshot(kind.abholung);
		const person = vorher[i];
		if (!kindBearbeiten(kind.id, { abholung: vorher.filter((_, j) => j !== i) }, stichtag)) return;
		melden(`${person.name} entfernt.`, {
			rueckgaengig: () => kindBearbeiten(kind.id, { abholung: vorher }, stichtag)
		});
	}
</script>

{#if kind.abholung.length}
	<ul class="liste">
		{#each kind.abholung as p, i (i)}
			<li>
				<span class="person">
					<strong>{p.name}</strong>{#if p.beziehung}<span class="leise">&nbsp;({p.beziehung})</span
						>{/if}
				</span>
				<span class="nummer">{p.telefon}</span>
				{#if darf}
					<ErfolgKnopf
						art="entfernen"
						ansage="Entfernt"
						variante="leise"
						aria-label="{p.name} entfernen"
						onaktion={() => entfernen(i)}>Entfernen</ErfolgKnopf
					>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="leer">{leerText}</p>
{/if}

{#if darf}
	<div class="aktion">
		<Knopf onclick={oeffnen}>Person hinzufügen</Knopf>
	</div>

	<Bestaetigung
		bind:offen
		rueckmeldung="speichern"
		titel="Wer darf {kind.vorname} abholen?"
		bestaetigenText="Hinzufügen"
		{pruefen}
		onbestaetigen={hinzufuegen}
	>
		<div class="formular">
			<Feld id="abholung-name-{kind.id}" label="Name" pflicht fehler={nameFehler}>
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={name} />
				{/snippet}
			</Feld>
			<Feld id="abholung-beziehung-{kind.id}" label="Beziehung" hilfe="z. B. Oma, Nachbarin">
				{#snippet children(a)}
					<input {...a} type="text" autocomplete="off" bind:value={beziehung} />
				{/snippet}
			</Feld>
			<Feld id="abholung-telefon-{kind.id}" label="Telefon" pflicht fehler={telefonFehler}>
				{#snippet children(a)}
					<input {...a} type="tel" autocomplete="off" bind:value={telefon} />
				{/snippet}
			</Feld>
		</div>
	</Bestaetigung>
{/if}

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	li:first-child {
		border-top: none;
	}
	.person {
		flex: 1 1 160px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
	}
	.nummer {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.leer {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
	}
	.aktion {
		display: flex;
		margin-top: var(--abstand-3);
	}
	.formular {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
</style>
