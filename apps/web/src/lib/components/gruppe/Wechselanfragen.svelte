<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		ausgehendeWechselAus,
		eingehendeWechselAnsicht,
		gruppePerId,
		kindPerId,
		type EingehenderWechsel
	} from '#lib/demo/auswahl.svelte.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import {
		glRechtFehlt,
		wechselAblehnen,
		wechselAnnehmen,
		wechselZurueckziehen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Gruppenwechsel (Spez. §2.1): Die alte GL schlägt vor, die neue nimmt an.
	 * Eingehend liest die Oberfläche nur die schmale Projektion
	 * `eingehendeWechselAnsicht` (Vorname, Initial, Alter), nie das Stammblatt:
	 * Die neue Gruppe sieht das Kind erst nach dem Annehmen. Leere Listen
	 * erscheinen gar nicht.
	 *
	 * Follow-up D: „Annehmen“/„Ablehnen“ bekommen den (projizierten) Namen als
	 * versteckten Zusatz im zugänglichen Namen. Verschwindet eine eingehende
	 * Zeile, springt der Fokus auf die eigene Überschrift oder, ist sie jetzt
	 * weg, über `fokusNachLeer` auf die nächste Überschrift im Teil
	 * „Aufnehmen“. Für „Zurückziehen“ (ausgehend) gilt das nicht.
	 */
	let {
		gruppe,
		stichtag,
		fokusNachLeer
	}: { gruppe: Verwaltungsgruppe; stichtag: string; fokusNachLeer?: () => void } = $props();

	const uid = $props.id();
	const eingehend = $derived(eingehendeWechselAnsicht(gruppe.id, stichtag));
	// Ohne Recht „Gruppenwechsel“ (Paket 5b Task 6): nur ansehen.
	const gesperrt = $derived(glRechtFehlt('wechsel'));
	const ausgehend = $derived(
		ausgehendeWechselAus(gruppe.id).map((w) => {
			const kind = kindPerId(w.kindId);
			return {
				id: w.id,
				name: kind ? `${kind.vorname} ${kind.nachname.slice(0, 1)}.` : 'Kind',
				ziel: gruppePerId(w.nachGruppe)?.name ?? w.nachGruppe,
				datum: w.datum
			};
		})
	);

	let abzulehnen = $state<EingehenderWechsel>();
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

	async function annehmen(w: EingehenderWechsel) {
		if (wechselAnnehmen(w.id)) {
			melden(`${w.vorname} ist jetzt in der Gruppe.`);
			await nachAenderung();
		} else melden('Diesen Wechsel gibt es nicht mehr.');
	}

	function ablehnenFragen(w: EingehenderWechsel) {
		abzulehnen = w;
		rueckfrage = true;
	}

	async function ablehnen() {
		if (abzulehnen && wechselAblehnen(abzulehnen.id)) {
			melden('Wechsel abgelehnt.');
			await nachAenderung();
		}
	}

	function zurueckziehen(id: string) {
		if (wechselZurueckziehen(id)) melden('Wechsel zurückgezogen.');
	}
</script>

{#if eingehend.length}
	<section aria-labelledby="ein-{uid}">
		<h2 class="abschnitt" id="ein-{uid}" tabindex="-1" bind:this={ueberschrift}>
			Möchte zu euch wechseln
		</h2>
		<ul class="liste">
			{#each eingehend as w (w.id)}
				<li class="eintrag ein">
					<div class="text">
						<strong
							>{w.vorname}
							{w.nachnameInitial}.{#if w.alter !== undefined}<span class="alter"
									>, {w.alter} Jahre</span
								>{/if}</strong
						>
						<span class="meta"
							>von Gruppe {w.vonGruppeName}, vorgeschlagen von {w.vonName} am {datumText(
								w.datum
							)}</span
						>
						{#if w.ueberfaellig}<span class="marke">seit über 2 Wochen offen</span>{/if}
					</div>
					{#if !gesperrt}
						<div class="knoepfe">
							<ErfolgKnopf
								art="aufnehmen"
								variante="haupt"
								ansage="Angenommen"
								onlaeuft={laeuftIn(w.id)}
								onaktion={() => annehmen(w)}
								>Annehmen<span class="unsichtbar">
									{w.vorname} {w.nachnameInitial}.</span
								></ErfolgKnopf
							>
							<Knopf
								aria-disabled={laeuft === w.id || undefined}
								onclick={() => {
									if (laeuft !== w.id) ablehnenFragen(w);
								}}>Ablehnen<span class="unsichtbar"> {w.vorname} {w.nachnameInitial}.</span></Knopf
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if ausgehend.length}
	<section aria-labelledby="aus-{uid}">
		<h2 class="abschnitt" id="aus-{uid}">Wechsel vorgeschlagen</h2>
		<ul class="liste">
			{#each ausgehend as w (w.id)}
				<li class="eintrag">
					<div class="text">
						<strong
							>{w.name}
							<Icon name="chevron-right" groesse="1em" /><span class="unsichtbar">zu</span>
							{w.ziel}</strong
						>
						<span class="meta"
							>vorgeschlagen am {datumText(w.datum)}, wartet auf die Leitung der Gruppe {w.ziel}</span
						>
					</div>
					{#if !gesperrt}
						<div class="knoepfe">
							<ErfolgKnopf
								art="zuruecknehmen"
								ansage="Zurückgezogen"
								onaktion={() => zurueckziehen(w.id)}>Zurückziehen</ErfolgKnopf
							>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if gesperrt && (eingehend.length || ausgehend.length)}<NichtFreigeschaltet />{/if}

<Bestaetigung
	bind:offen={rueckfrage}
	rueckmeldung="zuruecknehmen"
	titel="Wechsel von {abzulehnen?.vorname ?? ''} ablehnen?"
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={ablehnen}
>
	{abzulehnen?.vorname ?? 'Das Kind'} bleibt dann in der Gruppe {abzulehnen?.vonGruppeName ?? ''}.
</Bestaetigung>

<style>
	section {
		min-width: 0;
	}
	.abschnitt {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.abschnitt:focus {
		outline: none;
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
	}
	.eintrag.ein {
		box-shadow: inset 4px 0 0 var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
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
	.marke {
		margin-top: var(--abstand-1);
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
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
