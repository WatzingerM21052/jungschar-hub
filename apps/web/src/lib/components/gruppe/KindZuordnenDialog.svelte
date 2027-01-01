<script lang="ts">
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { kindZuordnen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { alterText, type Kind, type Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Ein aktives Kind ohne Gruppe (oder generell) einer Gruppe zuordnen
	 * (Follow-up A, Paket 3 Task 4). Wiederverwendet in der Liste „Nicht
	 * zugeordnet“ und im ⋯-Menü des Stammblatts (`KindVerwalten`): beide
	 * reichen nur Kind, Gruppen-Auswahl und Stichtag herein. `onzugeordnet`
	 * lässt den Aufrufer reagieren, z. B. wenn „Nicht zugeordnet“ danach leer
	 * wird und die Seite auf die Zielgruppe wechseln soll.
	 */
	let {
		kind,
		gruppen,
		stichtag,
		offen = $bindable(false),
		onzugeordnet
	}: {
		kind: Kind;
		gruppen: Verwaltungsgruppe[];
		stichtag: string;
		offen?: boolean;
		onzugeordnet?: (gruppeId: string) => void;
	} = $props();

	const uid = $props.id();
	let ziel = $state('');
	let versucht = $state(false);
	const fehler = $derived(versucht && !ziel ? 'Bitte wähle eine Gruppe.' : undefined);

	// Beim Öffnen (Übergang geschlossen → offen) die zum Alter passende Gruppe
	// vorauswählen, wie beim Wechsel-Dialog. Nicht bei jeder reaktiven Änderung,
	// solange der Dialog schon offen ist, sonst verliert man eine schon getroffene
	// Auswahl, sobald sich z. B. `stichtag` im Hintergrund ändert.
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			const alter = kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined;
			const passend =
				alter === undefined
					? undefined
					: gruppen.find((g) => g.alterVon <= alter && alter <= g.alterBis);
			ziel = passend?.id ?? (gruppen.length === 1 ? gruppen[0].id : '');
			versucht = false;
		}
		warOffen = offen;
	});

	function pruefen(): boolean {
		versucht = true;
		if (ziel) return true;
		document.querySelector<HTMLInputElement>(`#zuordnen-${uid} input`)?.focus();
		return false;
	}

	function zuordnen() {
		const name = gruppen.find((g) => g.id === ziel)?.name ?? ziel;
		if (kindZuordnen(kind.id, ziel)) {
			melden(`${kind.vorname} ist jetzt in der Gruppe ${name}.`);
			onzugeordnet?.(ziel);
		} else {
			melden('Das war nicht möglich.');
		}
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="aufnehmen"
	titel="{kind.vorname} einer Gruppe zuordnen"
	bestaetigenText="Zuordnen"
	{pruefen}
	onbestaetigen={zuordnen}
>
	<fieldset
		id="zuordnen-{uid}"
		class="ziele"
		aria-describedby={fehler ? `zuordnen-${uid}-fehler` : undefined}
	>
		<legend>Gruppe</legend>
		{#each gruppen as g (g.id)}
			<label class="ziel" class:gewaehlt={ziel === g.id}>
				<input type="radio" name="zuordnen-{uid}" value={g.id} bind:group={ziel} />
				<span class="ziel-name">{gruppenEmoji(g.symbol)} {g.name}</span>
				<span class="ziel-alter">{alterText(g)}</span>
			</label>
		{/each}
		{#if fehler}<span class="fehler" id="zuordnen-{uid}-fehler">{fehler}</span>{/if}
	</fieldset>
</Bestaetigung>

<style>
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
		color: var(--text);
	}
	.ziel {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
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
	.ziel-alter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
