<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { vorschlagAblehnen, vorschlagBestaetigen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind, Vorschlag } from '#lib/verwaltung/modell.ts';
	import { aenderungText, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Vorschläge der Leitung bestätigen oder ablehnen (Spez. §3.2): Sie gelten
	 * schon. „Passt so“ lässt den Wert stehen, „Stimmt nicht“ stellt nach einer
	 * Rückfrage den alten Wert wieder her. Welche Vorschläge hier stehen, filtert
	 * die Seite (`sichtbareVorschlaege`).
	 */
	let { kind, vorschlaege }: { kind: Kind; vorschlaege: Vorschlag[] } = $props();

	let ablehnen = $state<Vorschlag | null>(null);
	let ablehnenOffen = $state(false);
	/** Zeile, deren Hauptknopf gerade seine Rückmeldung zeigt: Nachbarknopf gesperrt. */
	let laeuft = $state<string | null>(null);
	const laeuftIn = (id: string) => (an: boolean) => {
		laeuft = an ? id : laeuft === id ? null : laeuft;
	};
	const uid = $props.id();
</script>

<section class="karte" aria-labelledby="vorschlaege-{uid}">
	<h2 id="vorschlaege-{uid}">
		{vorschlaege.length === 1 ? 'Ein Vorschlag der Leitung' : 'Vorschläge der Leitung'}
	</h2>
	<p class="erklaerung">
		Die Leitung hat bei {kind.vorname} etwas eingetragen. Es gilt schon. Passt es so?
	</p>
	<ul class="liste">
		{#each vorschlaege as v (v.id)}
			<li>
				<p class="text" id="vorschlag-{v.id}">
					<strong>{aenderungText(v.aenderung)}</strong>
					<span class="von">· vorgeschlagen von {v.vonName} am {datumText(v.datum)}</span>
				</p>
				<div class="knoepfe">
					<ErfolgKnopf
						art="passt"
						aria-describedby="vorschlag-{v.id}"
						ansage="Bestätigt"
						onlaeuft={laeuftIn(v.id)}
						onaktion={() => {
							if (vorschlagBestaetigen(kind.id, v.id)) melden('Danke, bestätigt.');
						}}>Passt so</ErfolgKnopf
					>
					<Knopf
						aria-describedby="vorschlag-{v.id}"
						aria-disabled={laeuft === v.id || undefined}
						onclick={() => {
							if (laeuft === v.id) return;
							ablehnen = v;
							ablehnenOffen = true;
						}}>Stimmt nicht</Knopf
					>
				</div>
			</li>
		{/each}
	</ul>
</section>

{#if ablehnen}
	<Bestaetigung
		bind:offen={ablehnenOffen}
		rueckmeldung="ablehnen"
		titel="Vorschlag ablehnen?"
		bestaetigenText="Ablehnen"
		onbestaetigen={() => {
			if (ablehnen && vorschlagAblehnen(kind.id, ablehnen.id))
				melden('Abgelehnt. Der alte Wert gilt wieder.');
		}}
	>
		<strong>{aenderungText(ablehnen.aenderung)}</strong>. Der alte Wert wird wiederhergestellt.
	</Bestaetigung>
{/if}

<style>
	.karte {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--vorschlag-flaeche);
		border: 1.5px dashed var(--vorschlag-rand);
		color: var(--vorschlag-text);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.erklaerung {
		margin: var(--abstand-1) 0 0;
	}
	.liste {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.text {
		margin: 0;
		flex: 1 1 260px;
		min-width: 0;
	}
	.von {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
