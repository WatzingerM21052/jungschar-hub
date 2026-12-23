<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import type { AbzeichenArt } from '#lib/demo/gruppen.ts';
	import { seitFuer } from '#lib/demo/familie.svelte.ts';
	import {
		abzeichenEntfernbar,
		abzeichenEntfernen,
		demo,
		demoJetzt
	} from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Abenteuer-Pass im Stammblatt: oben der Kopf im Papier-Stil des neuen
	 * Jungschar-Ausweises auf „Meine Kinder“ (User 6.12.: soll dazu passen) mit
	 * Alter, Jungschar seit, Minis seit und Zahl der Abzeichen, darunter die
	 * Abzeichen als Aufnäher mit Datum und Anlass. Entfernen sieht die Familie im
	 * Abenteuer-Pass, darum mit Rückfrage (Spez. §4.2). Die Familie sieht die
	 * Karte ohne Entfernen-Menü (`entfernbar = false`, Paket 4).
	 */
	let {
		kind,
		gruppe,
		alter,
		entfernbar = true
	}: { kind: Kind; gruppe: string; alter: number | undefined; entfernbar?: boolean } = $props();

	const ohneTrennung = (titel: string) => titel.replace('­', '');

	const abzeichen = $derived(
		(demo.abzeichen[kind.id] ?? [])
			.map((v) => ({ ...v, art: demo.abzeichenKatalog.find((a) => a.id === v.id) }))
			.filter((v): v is { id: string; datum: string; art: AbzeichenArt } => !!v.art)
			.sort((a, b) => b.datum.localeCompare(a.datum))
	);

	/*
	 * Jede Größe passt (User 12.12.): erst die neuesten sechs, „Mehr zeigen“
	 * holt jeweils 24 dazu; alles auf einmal gibt es im Abenteuer-Pass.
	 */
	const ZUERST = 6;
	let zeigen = $state(ZUERST);
	const sichtbar = $derived(abzeichen.slice(0, zeigen));

	const seit = $derived(
		seitFuer(
			kind.id,
			abzeichen.map((a) => a.datum),
			tagSchluessel(demoJetzt())
		)
	);
	const MONATE = [
		'Jän.',
		'Feb.',
		'März',
		'Apr.',
		'Mai',
		'Juni',
		'Juli',
		'Aug.',
		'Sep.',
		'Okt.',
		'Nov.',
		'Dez.'
	];
	const monat = (iso: string) => `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

	let entfernen = $state<{ art: AbzeichenArt; datum: string } | null>(null);
	let entfernenOffen = $state(false);
</script>

<div class="ausweis hell-bleiben">
	<div class="karte">
		<p class="kennung">
			<span class="eti">Jungschar-Ausweis</span><span class="gruppe">{gruppe}</span>
		</p>
		<dl class="felder">
			{#if alter !== undefined}
				<div>
					<dt class="eti">Alter</dt>
					<dd>{alter} Jahre</dd>
				</div>
			{/if}
			{#if seit.jungschar}
				<div>
					<dt class="eti">Jungschar seit</dt>
					<dd>{monat(seit.jungschar)}</dd>
				</div>
			{/if}
			{#if seit.minis}
				<div>
					<dt class="eti">Minis seit</dt>
					<dd>{monat(seit.minis)}</dd>
				</div>
			{/if}
			<div>
				<dt class="eti">Abzeichen</dt>
				<dd>{abzeichen.length.toLocaleString('de-AT')} im Pass</dd>
			</div>
		</dl>
	</div>

	{#if abzeichen.length === 0}
		<p class="leer">Noch keine Abzeichen.</p>
	{:else}
		<ul class="liste">
			<!-- Dasselbe Abzeichen kann öfter vergeben sein: Schlüssel ist die Stelle. -->
			{#each sichtbar as a, i (i)}
				<li>
					<img
						class="aufnaeher"
						src={asset(abzeichenBild(a.art.motiv ?? a.art.id))}
						alt=""
						width="40"
						height="40"
					/>
					<div class="text">
						<span class="zeile">
							<strong>{ohneTrennung(a.art.titel)}</strong>
							<time datetime={a.datum}>{datumText(a.datum)}</time>
						</span>
						<span class="anlass">{a.art.wofuer}</span>
					</div>
					{#if entfernbar && abzeichenEntfernbar(kind.id, a.art.id, a.datum)}
						<MehrMenue
							bezeichnung={ohneTrennung(a.art.titel)}
							eintraege={[
								{
									text: 'Abzeichen entfernen',
									gefahr: true,
									aktion: () => {
										entfernen = { art: a.art, datum: a.datum };
										entfernenOffen = true;
									}
								}
							]}
						/>
					{/if}
				</li>
			{/each}
		</ul>
		{#if abzeichen.length > zeigen}
			<p class="weiter">
				<button type="button" class="mehr" onclick={() => (zeigen += 24)}>Mehr zeigen</button>
				{#if !entfernbar}<a href={resolve('/mehr/pass')}>Alle im Abenteuer-Pass</a>{/if}
			</p>
		{/if}
	{/if}
</div>

{#if entfernen}
	<Bestaetigung
		bind:offen={entfernenOffen}
		rueckmeldung="loeschen"
		titel="Abzeichen entfernen?"
		bestaetigenText="Ja, entfernen"
		gefaehrlich
		onbestaetigen={() => {
			if (!entfernen) return;
			abzeichenEntfernen(kind.id, entfernen.art.id, entfernen.datum);
			melden(`„${ohneTrennung(entfernen.art.titel)}“ ist bei ${kind.vorname} entfernt.`);
		}}
	>
		<strong>{ohneTrennung(entfernen.art.titel)}</strong> vom {datumText(entfernen.datum)} verschwindet
		aus dem Abenteuer-Pass von {kind.vorname}. Die Familie sieht es danach nicht mehr.
	</Bestaetigung>
{/if}

<style>
	/* Papier wie der Jungschar-Ausweis auf „Meine Kinder“ (KindAusweis). */
	.ausweis {
		border: 1px solid var(--papier-rand);
		border-radius: var(--radius-mittel);
		background: var(--papier);
		overflow: hidden;
	}
	.karte {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		border-bottom: 1px dashed var(--papier-rand);
	}
	.eti {
		margin: 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.kennung {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0;
		padding-bottom: var(--abstand-2);
		border-bottom: 1.5px solid var(--text);
	}
	.gruppe {
		font-family: var(--schrift-anzeige);
		font-size: 18px;
		line-height: 1.2;
	}
	.felder {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(6.5em, 1fr));
		gap: var(--abstand-3);
		margin: 0;
	}
	.felder div {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.felder dd {
		margin: 0;
		font-weight: 700;
	}
	.weiter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3);
		margin: var(--abstand-2) 0 0;
	}
	.mehr {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-stark);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.mehr:hover {
		background: var(--flaeche-zart);
	}
	.mehr:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.weiter a {
		font-weight: 700;
		color: var(--text-stark);
	}
	.leer {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		color: var(--text-leise);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1) var(--abstand-1) var(--abstand-1) var(--abstand-3);
	}
	.liste li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 60px;
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--abstand-2);
	}
	time {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
	.anlass {
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.aufnaeher {
		width: 40px;
		height: 40px;
		flex-shrink: 0;
	}
</style>
