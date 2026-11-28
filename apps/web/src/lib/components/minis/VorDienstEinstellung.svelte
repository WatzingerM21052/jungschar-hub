<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import VorDemDienst from './VorDemDienst.svelte';
	import {
		VOR_DIENST_MAX,
		VOR_DIENST_STANDARD,
		vorDienstFehler,
		vorDienstText
	} from '#lib/minis/vordienst.ts';

	/*
	 * Einstellung „Vor dem Dienst“ der Leitung (Rework P9f2b, Spez. §1.2): Text
	 * der Karte mit Zähler und Vorschau, die beim Tippen mitgeht. „Speichern“
	 * als ErfolgKnopf (nur mit Änderung und ohne Fehler), „Auf Standard
	 * zurücksetzen“ mit Rückfrage. Gespeichert wird über `onspeichern` (gibt
	 * zurück, ob es geklappt hat); null heißt Standardtext.
	 */
	let {
		text,
		onspeichern
	}: {
		/** Der gespeicherte Text; null = Standardtext. */
		text: string | null;
		onspeichern: (t: string | null) => boolean;
	} = $props();

	const uid = $props.id();
	// Eingabe startet mit dem gespeicherten Text und folgt ihm, wenn er sich von außen ändert.
	let eingabe = $state('');
	let gespeichert = $state<string | null | undefined>(undefined);
	$effect.pre(() => {
		if (text !== gespeichert) {
			gespeichert = text;
			eingabe = vorDienstText(text);
		}
	});
	const laenge = $derived(eingabe.trim().length);
	const fehler = $derived(vorDienstFehler(eingabe));
	// Leer heißt Standardtext (Review K4): verglichen wird, was die Karte zeigen würde.
	const geaendert = $derived(vorDienstText(eingabe) !== vorDienstText(text));
	const zumSpeichern = (t: string): string | null => {
		const roh = t.trim();
		return roh === '' || roh === VOR_DIENST_STANDARD ? null : roh;
	};
	let zuruecksetzenOffen = $state(false);
	// Rückmeldung, wenn „Speichern“ nichts zu tun hat (kein Knopf ohne Antwort).
	let hinweis = $state('');
</script>

<div class="rahmen">
	<div class="einstellung">
		<div class="eingabe">
			<label class="feld" for="vor-dienst-text-{uid}">
				<span>Text der Karte</span>
			</label>
			<textarea
				id="vor-dienst-text-{uid}"
				rows="4"
				bind:value={eingabe}
				oninput={() => (hinweis = '')}
				aria-invalid={fehler ? 'true' : undefined}
				aria-describedby="vor-dienst-zaehler-{uid}{fehler ? ` vor-dienst-fehler-${uid}` : ''}"
			></textarea>
			<p class="zaehler" id="vor-dienst-zaehler-{uid}" class:zu-lang={!!fehler}>
				{laenge}/{VOR_DIENST_MAX}
			</p>
			{#if fehler}<p class="fehler" id="vor-dienst-fehler-{uid}" role="alert">
					{fehler}
				</p>{/if}
			<div class="knoepfe">
				<ErfolgKnopf
					variante="haupt"
					ansage="Gespeichert"
					pruefen={() => !fehler && geaendert}
					onaktion={() => {
						if (fehler) return;
						if (!geaendert) hinweis = 'Nichts geändert.';
						else onspeichern(zumSpeichern(eingabe));
					}}>Speichern</ErfolgKnopf
				>
				<Knopf variante="leise" disabled={text === null} onclick={() => (zuruecksetzenOffen = true)}
					>Auf Standard zurücksetzen</Knopf
				>
				{#if hinweis}<span class="hinweis" role="status">{hinweis}</span>{/if}
			</div>
		</div>
		<VorDemDienst
			vorschau
			text={vorDienstText(eingabe)}
			zeitraum="Beispielwoche"
			kinder={[{ name: 'Elias', gewand: '140' }]}
			oberminis={['Hannah']}
			fuerKind={false}
		/>
	</div>
</div>

<Bestaetigung
	bind:offen={zuruecksetzenOffen}
	rueckmeldung="entfernen"
	titel="Text zurücksetzen?"
	bestaetigenText="Zurücksetzen"
	onbestaetigen={() => {
		if (onspeichern(null)) eingabe = VOR_DIENST_STANDARD;
	}}
>
	<p class="dialog-text">Dann gilt wieder der Standardtext.</p>
</Bestaetigung>

<style>
	.rahmen {
		container-type: inline-size;
	}
	.hinweis {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.einstellung {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@container (min-width: 760px) {
		.einstellung {
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		}
	}
	.eingabe {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.feld span {
		font-weight: 700;
		font-size: var(--text-klein);
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		min-height: 96px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		resize: vertical;
	}
	textarea[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.zaehler {
		margin: 0;
		align-self: flex-end;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.zaehler.zu-lang {
		color: var(--warnung);
		font-weight: 700;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
		align-items: center;
	}
	.dialog-text {
		margin: 0;
	}
</style>
