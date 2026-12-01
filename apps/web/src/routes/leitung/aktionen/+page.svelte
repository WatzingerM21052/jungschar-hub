<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PersonenDetails from '#lib/components/leitung/PersonenDetails.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { allergene } from '#lib/allergene.ts';
	import { aktionen, anmeldeStatus } from '#lib/demo/aktionen.ts';
	import { anmeldungen, platzText } from '#lib/demo/anmeldungen.ts';
	import { darfIchSehen, kindPerId } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { kuecheNamenAnsehen } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { allergenUebersicht, ernaehrungUebersicht, ohneAllergene } from '#lib/kueche.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';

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

	/*
	 * Rework P10 (Brief §9.3): kompakte Liste mit Name, Gruppe und Platz. Die
	 * Suche erscheint erst ab 15 Anmeldungen und sucht in Name und Gruppe.
	 */
	const SUCHE_AB = 15;
	let suche = $derived.by(() => {
		void aktionId;
		return '';
	});
	const klein = (t: string) => t.trim().toLocaleLowerCase('de-AT');
	const treffer = $derived.by(() => {
		const q = klein(suche);
		if (!q) return liste;
		return liste.filter((k) =>
			[k.vorname, k.nachname, `${k.vorname} ${k.nachname}`, gruppenMarke(k.gruppe)].some((t) =>
				klein(t).includes(q)
			)
		);
	});

	/*
	 * Die Liste wächst nicht endlos (Feinschliff 13.11.): zuerst zwölf Zeilen,
	 * der Knopf darunter zeigt alle. Eine Suche zeigt immer alle Treffer.
	 */
	const ZEILEN_ZUERST = 12;
	let alleZeigen = $derived.by(() => {
		void aktionId;
		return false;
	});
	const zeilen = $derived(alleZeigen || suche.trim() ? treffer : treffer.slice(0, ZEILEN_ZUERST));

	// Personendetails: höchstens eine Anmeldung offen, beim Wechsel der Aktion zu.
	let offenId = $derived.by<string | null>(() => {
		void aktionId;
		return null;
	});
	const person = $derived(liste.find((k) => k.id === offenId));
	// Die Ernährungsform stammt bei bekannten Kindern aus der Notfallkarte. Gezeigt
	// wird sie nur, solange die Einwilligung in Gesundheitsdaten heute gilt (Stand
	// der Gruppendaten, nicht der Zeitpunkt der Anmeldung); sonst „Keine Angabe“.
	const ernaehrungDerPerson = $derived.by(() => {
		if (!person) return undefined;
		if (!person.kindId) return person.ernaehrung;
		const kind = kindPerId(person.kindId);
		return kind && gesundheitGueltig(kind.einwilligung, heute) ? person.ernaehrung : undefined;
	});
	// Nur die Marke „Allergie hinterlegt“, nie welche: bei bekannten Kindern aus
	// der Notfallkarte und nur mit heute gültiger Einwilligung (wie die Ernährung).
	const allergieDerPerson = $derived.by(() => {
		if (!person) return false;
		if (!person.kindId) return person.allergene.length > 0;
		const kind = kindPerId(person.kindId);
		return (
			!!kind && gesundheitGueltig(kind.einwilligung, heute) && kind.notfall.allergene.length > 0
		);
	});
	// Ins Stammblatt führt der Link nur, wenn man das Kind dort ohnehin sehen darf.
	const stammblattKind = $derived.by(() => {
		const kind = person?.kindId ? kindPerId(person.kindId) : undefined;
		return kind && darfIchSehen(kind, heute) ? kind.id : undefined;
	});
	async function detailsSchliessen() {
		const id = offenId;
		offenId = null;
		await tick();
		if (id) document.getElementById(`anmeldung-${id}`)?.focus();
	}
</script>

<svelte:head
	><title>{wortschatz.anmeldungenKueche.name} · Leitung · Jungschar-Hub</title></svelte:head
>

<SeitenKopf
	titel={wortschatz.anmeldungenKueche.name}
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
		<AktionsBild id={aktion.id} form="klein" />
		<div class="kopftext">
			<h2 id="aktion-titel">{aktion.titel}</h2>
			<p class="leise">{aktion.zeitraum} · Anmeldeschluss {aktion.anmeldeschlussText}</p>
			<StatusChip status={anmeldeStatus(aktion, heute)} />
		</div>
	</div>
	<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
	<a class="familien" href={resolve('/aktionen/[id]', { id: aktion.id })}
		>Seite für Familien ansehen <Icon name="chevron-right" groesse="1em" /></a
	>
</section>

<div class="spalten">
	<section aria-labelledby="liste-titel">
		<h2 class="abschnitt" id="liste-titel">Anmeldeliste ({liste.length})</h2>
		{#if liste.length >= SUCHE_AB}
			<div class="suche">
				<label class="unsichtbar" for="a-suche">Anmeldeliste durchsuchen</label>
				<Icon name="search" groesse={18} />
				<input
					id="a-suche"
					type="search"
					placeholder="Name oder Gruppe"
					autocomplete="off"
					bind:value={suche}
				/>
			</div>
			<p class="unsichtbar" aria-live="polite">
				{#if suche.trim()}{treffer.length} von {liste.length} Anmeldungen{/if}
			</p>
		{/if}
		{#if treffer.length === 0}
			<p class="leise keine">Niemand passt zu „{suche.trim()}“.</p>
		{:else}
			<ul class="liste">
				{#each zeilen as k (k.id)}
					<li>
						<button
							type="button"
							class="zeile"
							id="anmeldung-{k.id}"
							aria-haspopup="dialog"
							onclick={() => (offenId = k.id)}
						>
							<span class={['platz', k.status]} title={platzText[k.status]}>
								<Icon name={k.status === 'angemeldet' ? 'circle-check' : 'clock'} groesse={18} />
							</span>
							<span class="name">{namen.get(k.id)}</span>
							<span class="marke">{gruppenMarke(k.gruppe)}</span>
							<span class="unsichtbar">, {platzText[k.status]}, Details öffnen</span>
							<span class="pfeil" aria-hidden="true"
								><Icon name="chevron-right" groesse={18} /></span
							>
						</button>
					</li>
				{/each}
			</ul>
			{#if zeilen.length < treffer.length}
				<button type="button" class="zweit alle" onclick={() => (alleZeigen = true)}>
					Alle {treffer.length} anzeigen
				</button>
			{/if}
		{/if}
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

<PersonenDetails
	{person}
	aktion={aktion.titel}
	ernaehrung={ernaehrungDerPerson}
	allergie={allergieDerPerson}
	{stammblattKind}
	onschliessen={detailsSchliessen}
/>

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
		align-items: center;
		gap: var(--abstand-3);
	}
	.kopftext {
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-1);
	}
	.familien {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-bottom: var(--abstand-2);
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.keine {
		padding: var(--abstand-3) 0;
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
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	/* Eine Zeile je Anmeldung, ganz anklickbar (44 px). */
	.zeile {
		display: grid;
		grid-template-columns: 22px minmax(0, 1fr) auto 18px;
		align-items: center;
		gap: var(--abstand-2);
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-1) var(--abstand-4);
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.zeile:hover {
		background: var(--hintergrund);
	}
	.platz {
		display: inline-flex;
	}
	.platz.angemeldet {
		color: var(--erfolg);
	}
	.platz.warteliste {
		color: var(--warnung);
	}
	.pfeil {
		display: inline-flex;
		color: var(--text-leise);
	}
	.name {
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.alle {
		display: block;
		margin-bottom: var(--abstand-3);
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
