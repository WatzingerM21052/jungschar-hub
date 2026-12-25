<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import KindZuordnenDialog from '#lib/components/gruppe/KindZuordnenDialog.svelte';
	import { sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import {
		kinderLangeOhneGruppe,
		trennenEinladen,
		volljaehrigeOhneKonto
	} from '#lib/demo/hinweisAktionen.svelte.ts';
	import { kindLoeschen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { istGueltig } from '#lib/verwaltung/gruppen.ts';
	import { achtzehnterGeburtstag } from '#lib/verwaltung/hinweise.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Abschnitt „Hinweise“ im Teil „Anfragen“ (Paket 5b Task 7, Spez. §1, §5):
	 * Kinder seit 3 Monaten ohne Gruppe und Volljährige ohne eigenes Konto.
	 * Nur Fragen an die Verwaltung, es wird nichts automatisch gelöscht. Zählt
	 * nicht bei „Anfragen ({n})“. Ohne Hinweise erscheint der Abschnitt nicht.
	 * „Trennen“ erzeugt einen Einladungs-Link für ein eigenes Konto; die
	 * Eltern-Konten werden erst beim Einlösen getrennt (Entscheidung 23.10.).
	 */
	let { stichtag }: { stichtag: string } = $props();

	const uid = $props.id();
	// Beide Selektoren geben für alle außer der Verwaltung eine leere Liste.
	const ohneGruppe = $derived(kinderLangeOhneGruppe(stichtag));
	const volljaehrig = $derived(volljaehrigeOhneKonto(stichtag));

	const name = (k: Kind) => `${k.vorname} ${k.nachname}`;

	// „Einer Gruppe zuordnen…“ (vorhandener Dialog wie in „Nicht zugeordnet“).
	let zuordnenKind = $state<Kind>();
	let zuordnenOffen = $state(false);

	// „Löschen…“ wie in Paket 5a: Rückfrage, danach im Papierkorb.
	let loeschenKind = $state<Kind>();
	let loeschenOffen = $state(false);
	function loeschen() {
		const k = loeschenKind;
		if (!k) return;
		if (kindLoeschen(k.id, stichtag)) melden(`${k.vorname} ist im Papierkorb.`);
		else melden('Das war nicht möglich.');
	}
	const loeschenEintrag = (k: Kind) => ({
		text: 'Löschen…',
		gefahr: true,
		aktion: () => {
			loeschenKind = k;
			loeschenOffen = true;
		}
	});

	// „Trennen…“: Link erstellen, danach bleibt der Dialog offen und zeigt ihn.
	let trennenKind = $state<Kind>();
	let trennenOffen = $state(false);
	const trennenEinladung = $derived(
		trennenKind
			? demo.einladungen.find(
					(e) =>
						e.kindId === trennenKind!.id &&
						e.art === 'selbst' &&
						!e.eingeloest &&
						istGueltig(e.erstellt, stichtag)
				)
			: undefined
	);
	function linkErzeugen() {
		const k = trennenKind;
		if (!k) return;
		const ersetzt = trennenEinladung !== undefined;
		if (trennenEinladen(k.id, stichtag) === null) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(ersetzt ? 'Neuer Link erstellt. Der alte gilt nicht mehr.' : 'Link erstellt.');
		trennenOffen = true;
	}
</script>

{#if ohneGruppe.length || volljaehrig.length}
	<section class="hinweise" aria-labelledby="hinweise-{uid}">
		<h2 id="hinweise-{uid}">Hinweise</h2>
		<p class="leise">Nur Hinweise, es wird nichts automatisch gelöscht.</p>

		{#if ohneGruppe.length}
			<div class="titelzeile">
				<h3>Seit 3 Monaten ohne Gruppe</h3>
				<Erklaerung begriff="gruppeZuordnen" />
			</div>
			<ul class="liste">
				{#each ohneGruppe as k (k.id)}
					<li class="zeile">
						<p class="satz">
							{name(k)} ist seit {datumText(k.ohneGruppeSeit ?? stichtag)} ohne Gruppe.
						</p>
						<div class="knoepfe">
							<Knopf
								aria-label="{name(k)} einer Gruppe zuordnen…"
								onclick={() => {
									zuordnenKind = k;
									zuordnenOffen = true;
								}}>Einer Gruppe zuordnen…</Knopf
							>
							<MehrMenue bezeichnung={name(k)} eintraege={[loeschenEintrag(k)]} />
						</div>
					</li>
				{/each}
			</ul>
		{/if}

		{#if volljaehrig.length}
			<div class="titelzeile">
				<h3>Volljährig ohne eigenes Konto</h3>
				<Erklaerung begriff="trennen" />
			</div>
			<ul class="liste">
				{#each volljaehrig as k (k.id)}
					<li class="zeile">
						<p class="satz">
							{name(k)} ist seit {datumText(achtzehnterGeburtstag(k.geburtsdatum ?? stichtag))} volljährig
							und hat kein eigenes Konto.
						</p>
						<div class="knoepfe">
							<Knopf
								aria-label="{name(k)} trennen…"
								onclick={() => {
									trennenKind = k;
									trennenOffen = true;
								}}>Trennen…</Knopf
							>
							<MehrMenue bezeichnung={name(k)} eintraege={[loeschenEintrag(k)]} />
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

{#if zuordnenKind}
	{#key zuordnenKind.id}
		<KindZuordnenDialog
			kind={zuordnenKind}
			gruppen={sichtbareGruppen()}
			{stichtag}
			bind:offen={zuordnenOffen}
		/>
	{/key}
{/if}

{#if loeschenKind}
	<Bestaetigung
		bind:offen={loeschenOffen}
		rueckmeldung="loeschen"
		titel="{loeschenKind.vorname} löschen?"
		bestaetigenText="Löschen"
		gefaehrlich
		onbestaetigen={loeschen}
	>
		{loeschenKind.vorname} wird gelöscht. Der Admin kann das 30 Tage lang wiederherstellen.
	</Bestaetigung>
{/if}

{#if trennenKind}
	<Bestaetigung
		bind:offen={trennenOffen}
		rueckmeldung="erzeugen"
		titel="{trennenKind.vorname} trennen"
		bestaetigenText={trennenEinladung ? 'Neuen Link erstellen' : 'Link erstellen'}
		abbrechenText="Schließen"
		onbestaetigen={linkErzeugen}
	>
		<div class="inhalt">
			<p>
				{trennenKind.vorname} bekommt einen Einladungs-Link für ein eigenes Konto mit allen Daten. Erst
				wenn {trennenKind.vorname} ihn einlöst, werden die Eltern-Konten getrennt.
			</p>
			{#if trennenEinladung}
				<EinladungsLink
					code={trennenEinladung.code}
					erstellt={trennenEinladung.erstellt}
					label="Einladungs-Link für {trennenKind.vorname}"
				/>
			{/if}
		</div>
	</Bestaetigung>
{/if}

<style>
	.hinweise {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		max-width: 760px;
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-top: var(--abstand-2);
	}
	.leise {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.satz {
		flex: 1 1 240px;
		min-width: 0;
		margin: 0;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1);
		margin-left: auto;
	}
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	.inhalt p {
		margin: 0;
	}
</style>
