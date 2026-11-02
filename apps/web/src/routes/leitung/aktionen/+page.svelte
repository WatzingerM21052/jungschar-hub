<script lang="ts">
	import { resolve } from '$app/paths';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { allergene } from '#lib/allergene.ts';
	import { aktionen, anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { anmeldungen } from '#lib/demo/anmeldungen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { kuecheNamenAnsehen } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { allergenUebersicht, ernaehrungUebersicht, ohneAllergene } from '#lib/kueche.ts';
	import { anzeigeNamen } from '#lib/namen.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	let aktionId = $state(aktionen[0].id);
	const aktion = $derived(aktionen.find((a) => a.id === aktionId)!);
	const liste = $derived(anmeldungen[aktionId] ?? []);
	// Gleiche Vornamen bekommen das Nachnamen-Initial (Spez. §2).
	const namen = $derived(anzeigeNamen(liste));
	// Namen in der Küchenübersicht ebenso eindeutig wie in der Liste.
	const allergieZeilen = $derived(
		allergenUebersicht(liste.map((k) => ({ ...k, vorname: namen.get(k.id) ?? k.vorname })))
	);
	const ernaehrung = $derived(ernaehrungUebersicht(liste));
	const ohne = $derived(ohneAllergene(liste));

	// Namen zu den Allergien nur auf Nachfrage, der Blick wird protokolliert.
	// Beim Wechsel der Aktion sind die Namen wieder verborgen.
	let namenSichtbar = $derived.by(() => {
		void aktionId;
		return false;
	});
	function namenZeigen() {
		kuecheNamenAnsehen(aktionId);
		namenSichtbar = true;
	}

	const gruppenMarke = (gruppe: string) => (gruppe === 'Minis' ? 'Minis' : `Gruppe ${gruppe}`);
</script>

<svelte:head><title>{wortschatz.aktionen.name} · Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={wortschatz.aktionen.name}
	untertitel="Wer kommt mit, und was muss die Küche wissen?"
/>

<div class="auswahl">
	<Feld id="a-aktion" label="Aktion" pflicht>
		{#snippet children(a)}
			<select {...a} bind:value={aktionId}>
				{#each aktionen as x (x.id)}
					<option value={x.id}>{x.titel} · {x.zeitraum}</option>
				{/each}
			</select>
		{/snippet}
	</Feld>
</div>

<section class="karte kopf" aria-labelledby="aktion-titel">
	<div class="kopfzeile">
		<h2 id="aktion-titel">{aktion.titel}</h2>
		<StatusChip status={anmeldeStatus(aktion, heute)} />
	</div>
	<p class="leise">
		{aktion.angemeldet} von {aktion.plaetze} Plätzen · Anmeldeschluss {aktion.anmeldeschlussText} ·
		<a href={resolve('/aktionen/[id]', { id: aktion.id })}>Seite für Familien ansehen</a>
	</p>
	<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
</section>

<div class="spalten">
	<section aria-labelledby="liste-titel">
		<h2 class="abschnitt" id="liste-titel">Anmeldeliste ({liste.length})</h2>
		<ol class="liste">
			{#each liste as k, i (k.id)}
				<li>
					<span class="nr">{i + 1}</span>
					<span class="name">{namen.get(k.id)}</span>
					<span class="marke">{gruppenMarke(k.gruppe)}</span>
				</li>
			{/each}
		</ol>
		<button type="button" class="zweit" disabled>Als PDF exportieren</button>
		<p class="leise klein">Der PDF-Export kommt mit dem Echtbetrieb.</p>
	</section>

	<section aria-labelledby="kueche-titel">
		<h2 class="abschnitt" id="kueche-titel">Küchenübersicht</h2>
		<div class="karte">
			<h3>Ernährung</h3>
			<ul class="zahlen">
				<li><strong>{ernaehrung.alles}</strong> isst alles</li>
				<li><strong>{ernaehrung.vegetarisch}</strong> vegetarisch</li>
				<li><strong>{ernaehrung.vegan}</strong> vegan</li>
			</ul>

			<div class="titelzeile">
				<h3>Allergien und Unverträglichkeiten</h3>
				<!-- Design-Runde B2 (L-35): statt Infokasten am Ende, ohne „LMIV“. -->
				<Erklaerung begriff="allergenCodes" label="Allergen-Codes">
					<dl class="codes">
						{#each allergene as a (a.id)}
							<div>
								<dt>{a.id}</dt>
								<dd>{a.name}</dd>
							</div>
						{/each}
					</dl>
				</Erklaerung>
			</div>
			{#if allergieZeilen.length === 0}
				<p class="leise">Keine Allergien angegeben.</p>
			{:else}
				<table>
					<caption class="unsichtbar">Allergene mit Anzahl der Kinder</caption>
					<thead>
						<tr>
							<th scope="col">Allergen</th>
							<th scope="col" class="zahl">Kinder</th>
							{#if namenSichtbar}<th scope="col">Namen</th>{/if}
						</tr>
					</thead>
					<tbody>
						{#each allergieZeilen as z (z.id)}
							<tr>
								<td><span class="code">{z.id}</span> {z.name}</td>
								<td class="zahl">{z.anzahl}</td>
								{#if namenSichtbar}<td>{z.kinder.join(', ')}</td>{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
			<p class="leise">{ohne} Kinder ohne Allergien.</p>

			{#if !namenSichtbar && allergieZeilen.length > 0}
				<button type="button" class="zweit" onclick={namenZeigen}>Namen für die Küche zeigen</button
				>
				<p class="leise klein">Nur bei Bedarf, z. B. beim Ausgeben des Essens.</p>
			{/if}
		</div>
	</section>
</div>

<style>
	.auswahl {
		max-width: 520px;
		padding-bottom: var(--abstand-4);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	h3 {
		margin: var(--abstand-1) 0 0;
		font-size: var(--text-h3);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.klein {
		font-size: var(--text-klein);
		margin-top: var(--abstand-1);
	}
	.spalten {
		display: grid;
		gap: var(--abstand-2);
	}
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: var(--abstand-6);
			align-items: start;
		}
	}
	.abschnitt {
		margin: var(--abstand-5) 0 var(--abstand-2);
	}
	.liste {
		list-style: none;
		margin: 0 0 var(--abstand-3);
		padding: var(--abstand-1) 0;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
	}
	.liste li {
		display: grid;
		grid-template-columns: 32px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	.nr {
		font-size: var(--text-klein);
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
	.name {
		font-weight: 700;
	}
	.marke {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		color: var(--text-leise);
	}
	.zahlen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.zahlen li {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
	}
	.zahlen strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 22px; /* Kennzahl, keine Überschrift */
		margin-right: var(--abstand-1);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
	}
	th {
		text-align: left;
		font-size: 12px;
		color: var(--text-leise);
		padding: 0 0 var(--abstand-1);
	}
	td {
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
		vertical-align: top;
	}
	td + td,
	th + th {
		padding-left: var(--abstand-3);
	}
	.zahl {
		text-align: right;
		font-variant-numeric: tabular-nums;
		font-weight: 700;
	}
	.code {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: var(--radius-klein);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		margin-right: var(--abstand-1);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.zweit {
		align-self: flex-start;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.zweit:disabled {
		cursor: not-allowed;
		opacity: 0.55;
	}
	.titelzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-2);
	}
	.codes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0;
	}
	.codes div {
		display: flex;
		gap: var(--abstand-2);
	}
	.codes dt {
		min-width: 1.2em;
		font-weight: 700;
		color: var(--text);
	}
	.codes dd {
		margin: 0;
	}
</style>
