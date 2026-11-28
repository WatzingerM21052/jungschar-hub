<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { wartendeAnmeldungen } from '#lib/demo/auswahl.svelte.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import {
		anmeldungAblehnen,
		anmeldungBestaetigen,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Verwaltungsgruppe, WartendeAnmeldung } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Anmeldungen über den Gruppen-Code, die auf die GL warten (Spez. §4.1
	 * Weg 2). Ohne wartende Anmeldung zeigt die Komponente nichts.
	 *
	 * Follow-up D: „Bestätigen“/„Ablehnen“ bekommen den Namen des Kindes als
	 * sichtbar angehängten, aber visuell versteckten Teil ihres zugänglichen
	 * Namens (WCAG 2.5.3: der sichtbare Text bleibt am Anfang enthalten). Nach
	 * dem Verschwinden einer Zeile springt der Fokus auf die eigene
	 * Überschrift, wenn sie noch da ist, sonst (Liste jetzt leer) ruft die
	 * Komponente `fokusNachLeer`, das die Gruppenseite auf die nächste noch
	 * vorhandene Überschrift im Teil „Aufnehmen“ setzt.
	 */
	let {
		gruppe,
		stichtag,
		fokusNachLeer
	}: { gruppe: Verwaltungsgruppe; stichtag: string; fokusNachLeer?: () => void } = $props();

	const uid = $props.id();
	const liste = $derived(wartendeAnmeldungen(gruppe.id));
	// Ohne Recht „Kinder aufnehmen“ (Paket 5b Task 6): nur ansehen.
	const gesperrt = $derived(glRechtFehlt('aufnehmen'));
	let abzulehnen = $state<WartendeAnmeldung>();
	let rueckfrage = $state(false);
	/** Zeile, deren Hauptknopf gerade seine Rückmeldung zeigt: Nachbarknopf gesperrt. */
	let laeuft = $state<string | null>(null);
	const laeuftIn = (id: string) => (an: boolean) => {
		laeuft = an ? id : laeuft === id ? null : laeuft;
	};
	let ueberschrift = $state<HTMLElement>();

	async function nachAenderung() {
		await tick();
		if (ueberschrift?.isConnected) ueberschrift.focus();
		else fokusNachLeer?.();
	}

	async function bestaetigen(a: WartendeAnmeldung) {
		if (anmeldungBestaetigen(a.id)) {
			melden(`${a.vorname} ist jetzt in der Gruppe.`);
			await nachAenderung();
		}
	}

	function ablehnenFragen(a: WartendeAnmeldung) {
		abzulehnen = a;
		rueckfrage = true;
	}

	async function ablehnen() {
		if (abzulehnen && anmeldungAblehnen(abzulehnen.id)) {
			melden('Anmeldung abgelehnt.');
			await nachAenderung();
		}
	}
</script>

{#if liste.length}
	<section aria-labelledby="wartend-{uid}">
		<h2 class="abschnitt" id="wartend-{uid}" tabindex="-1" bind:this={ueberschrift}>
			Anmeldung wartet ({liste.length})
		</h2>
		<ul class="liste">
			{#each liste as a (a.id)}
				<li class="eintrag">
					<div class="text">
						<strong class="name"
							>{a.vorname}
							{a.nachname}{#if a.geburtsdatum}<span class="alter"
									>, {alterAm(a.geburtsdatum, stichtag)} Jahre</span
								>{/if}</strong
						>
						<span class="meta">angemeldet von {a.elternName} am {datumText(a.datum)}</span>
					</div>
					{#if !gesperrt}
						<div class="knoepfe">
							<ErfolgKnopf
								variante="haupt"
								art="aufnehmen"
								ansage="Aufgenommen"
								onlaeuft={laeuftIn(a.id)}
								onaktion={() => bestaetigen(a)}
								>Bestätigen<span class="unsichtbar"> {a.vorname} {a.nachname}</span></ErfolgKnopf
							>
							<Knopf
								aria-disabled={laeuft === a.id || undefined}
								onclick={() => {
									if (laeuft !== a.id) ablehnenFragen(a);
								}}>Ablehnen<span class="unsichtbar"> {a.vorname} {a.nachname}</span></Knopf
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if gesperrt}<NichtFreigeschaltet />{/if}
	</section>
{/if}

<Bestaetigung
	bind:offen={rueckfrage}
	rueckmeldung="zuruecknehmen"
	titel="Anmeldung von {abzulehnen?.vorname ?? ''} ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={ablehnen}
>
	Die Anmeldung verschwindet, {abzulehnen?.vorname ?? 'das Kind'} kommt nicht in die Gruppe. Die Eltern
	können ihr Kind später wieder anmelden.
</Bestaetigung>

<style>
	.abschnitt {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.abschnitt:focus {
		outline: none;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.eintrag {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
		box-shadow: inset 4px 0 0 var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.alter {
		font-weight: 400;
		color: var(--text-leise);
	}
	.meta {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
