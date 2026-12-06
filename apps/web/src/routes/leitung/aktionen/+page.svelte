<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PersonenDetails from '#lib/components/leitung/PersonenDetails.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { allergene } from '#lib/allergene.ts';
	import {
		aktionen,
		anmeldeStatus,
		statusText,
		type AktionDetail,
		type AnmeldeStatus
	} from '#lib/demo/aktionen.ts';
	import { aktionBeginn, aktionVorbei } from '#lib/demo/archiv.svelte.ts';
	import { anmeldungen, platzText, type PlatzStatus } from '#lib/demo/anmeldungen.ts';
	import { darfIchSehen, kindPerId } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { kuecheNamenAnsehen } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { allergenUebersicht, ernaehrungUebersicht, ohneAllergene } from '#lib/kueche.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));
	const klein = (t: string) =>
		t
			.trim()
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLocaleLowerCase('de-AT');

	/*
	 * Variante A „Leitstand“ (User 5.12., Entwurf PdeJQporpQHPJ8SFdx6784):
	 * links alle Aktionen, kommend und Archiv getrennt, mit Suche und Blättern
	 * (jede Größe passt); rechts die gewählte mit den Reitern Anmeldeliste und
	 * Küche. B „Aktionsbühne“ und C „Tagesblatt“ später in „Designs selbst
	 * gestalten“.
	 */
	const nachBeginn = (a: AktionDetail) => aktionBeginn(a.id) ?? a.anmeldeschluss;
	const kommende = $derived(
		aktionen
			.filter((a) => !aktionVorbei(a))
			.sort((a, b) => nachBeginn(a).localeCompare(nachBeginn(b)))
	);
	const archiv = $derived(
		aktionen.filter(aktionVorbei).sort((a, b) => nachBeginn(b).localeCompare(nachBeginn(a)))
	);
	let bereich = $state<'kommend' | 'archiv'>(
		aktionen.some((a) => !aktionVorbei(a)) ? 'kommend' : 'archiv'
	);
	let aktionId = $state((aktionen.find((a) => !aktionVorbei(a)) ?? aktionen[0]).id);
	let aktionSuche = $state('');
	let aktionSeite = $state(0);
	const AKTIONEN_PRO_SEITE = 30;
	const aktionTreffer = $derived.by(() => {
		const w = klein(aktionSuche).split(/\s+/).filter(Boolean);
		return (bereich === 'kommend' ? kommende : archiv).filter((a) =>
			w.every((x) => klein(`${a.titel} ${a.zeitraum} ${a.ort}`).includes(x))
		);
	});
	const aktionSichtbar = $derived(
		aktionTreffer.slice(aktionSeite * AKTIONEN_PRO_SEITE, (aktionSeite + 1) * AKTIONEN_PRO_SEITE)
	);
	// Am Handy klappt die Liste der Aktionen auf und nach der Wahl wieder zu.
	let auswahlOffen = $state(false);
	function aktionWaehlen(id: string) {
		aktionId = id;
		auswahlOffen = false;
	}
	const STATUS_ICON: Record<AnmeldeStatus, 'circle-check' | 'triangle-alert' | 'clock' | 'lock'> = {
		offen: 'circle-check',
		'fast-voll': 'triangle-alert',
		warteliste: 'clock',
		geschlossen: 'lock'
	};
	let reiter = $state<'liste' | 'kueche'>('liste');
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
	/*
	 * Namen für die Küche (User 5.12.): nicht mehr als Spalte in der Tabelle,
	 * sondern in einem Dialog mit Suche, Allergen-Filter und Blättern, damit
	 * es auch bei 100 Kindern übersichtlich bleibt. Das Öffnen wird wie
	 * bisher festgehalten.
	 */
	let namenDialog = $state(false);
	let namenSuche = $state('');
	let namenAllergen = $state('');
	let namenSeite = $state(0);
	const NAMEN_JE_SEITE = 60;
	function namenZeigen() {
		kuecheNamenAnsehen(aktionId);
		namenSuche = '';
		namenAllergen = '';
		namenSeite = 0;
		namenDialog = true;
	}
	const namenPaare = $derived(
		allergieZeilen
			.filter((z) => !namenAllergen || z.id === namenAllergen)
			.flatMap((z) => z.kinder.map((n) => ({ z, n })))
			.filter(({ n }) => klein(n).includes(klein(namenSuche)))
	);
	const namenGruppen = $derived.by(() => {
		const seite = namenPaare.slice(namenSeite * NAMEN_JE_SEITE, (namenSeite + 1) * NAMEN_JE_SEITE);
		const gruppen: { z: (typeof allergieZeilen)[number]; namen: string[] }[] = [];
		for (const { z, n } of seite) {
			const g = gruppen.at(-1);
			if (g && g.z.id === z.id) g.namen.push(n);
			else gruppen.push({ z, namen: [n] });
		}
		return gruppen;
	});

	const gruppenMarke = (gruppe: string) => (gruppe === 'Minis' ? 'Minis' : `Gruppe ${gruppe}`);

	/*
	 * Rework P10 (Brief §9.3): kompakte Liste mit Name, Gruppe und Platz. Die
	 * Suche ist immer da (User 5.12.) und sucht in Name und Gruppe.
	 */
	let suche = $derived.by(() => {
		void aktionId;
		return '';
	});
	let platzFilter = $derived.by<'alle' | PlatzStatus>(() => {
		void aktionId;
		return 'alle';
	});
	let gruppeFilter = $derived.by(() => {
		void aktionId;
		return '';
	});
	const gruppen = $derived([...new Set(liste.map((k) => k.gruppe))].sort());
	const zahl = (p: PlatzStatus) => liste.filter((k) => k.status === p).length;
	const gefiltert = $derived(
		liste.filter(
			(k) =>
				(platzFilter === 'alle' || k.status === platzFilter) &&
				(!gruppeFilter || k.gruppe === gruppeFilter)
		)
	);
	/*
	 * Sortieren (User 6.12.): Standard bleibt die Anmelde-Reihenfolge, weil
	 * sie zeigt, wer von der Warteliste nachrückt. Nach Gruppe bleibt innerhalb
	 * der Gruppe die Anmelde-Reihenfolge (stabile Sortierung).
	 */
	type Sortierung = 'anmeldung' | 'gruppe' | 'name';
	let sortierung = $state<Sortierung>('anmeldung');
	const sortiert = $derived.by(() => {
		if (sortierung === 'anmeldung') return gefiltert;
		const nach = (k: (typeof gefiltert)[number]) =>
			sortierung === 'gruppe' ? gruppenMarke(k.gruppe) : (namen.get(k.id) ?? '');
		return [...gefiltert].sort((a, b) => nach(a).localeCompare(nach(b), 'de'));
	});
	const treffer = $derived.by(() => {
		const q = klein(suche);
		if (!q) return sortiert;
		return sortiert.filter((k) =>
			[k.vorname, k.nachname, `${k.vorname} ${k.nachname}`, gruppenMarke(k.gruppe)].some((t) =>
				klein(t).includes(q)
			)
		);
	});

	// Seiten zu je 20 mit Zurück, Weiter und Seite eingeben (User 5.12.: kein „mehr laden“).
	const ZEILEN_JE_SEITE = 20;
	let listeSeite = $derived.by(() => {
		void aktionId;
		void suche;
		void platzFilter;
		void gruppeFilter;
		void sortierung;
		return 0;
	});
	const zeilen = $derived(
		treffer.slice(listeSeite * ZEILEN_JE_SEITE, (listeSeite + 1) * ZEILEN_JE_SEITE)
	);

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

<div class="leitstand">
	<aside class="aktionen" class:offen={auswahlOffen} aria-labelledby="aktionen-titel">
		<button
			type="button"
			class="auswahl-knopf"
			aria-expanded={auswahlOffen}
			aria-controls="aktionen-liste"
			onclick={() => (auswahlOffen = !auswahlOffen)}
		>
			<span class="auswahl-text"
				><span class="etikett">Aktion</span><strong>{aktion.titel}</strong></span
			>
			<Icon name="chevron-down" groesse={20} />
		</button>
		<div class="aktionen-inhalt" id="aktionen-liste">
			<h2 class="unsichtbar" id="aktionen-titel">Aktionen</h2>
			<div class="suche">
				<label class="unsichtbar" for="a-aktion-suche">Aktion suchen</label>
				<Icon name="search" groesse={18} />
				<input
					id="a-aktion-suche"
					type="search"
					placeholder="Aktion suchen …"
					autocomplete="off"
					bind:value={aktionSuche}
					oninput={() => (aktionSeite = 0)}
				/>
			</div>
			<Umschalter
				bezeichnung="Welche Aktionen"
				optionen={[
					{ id: 'kommend', label: `Kommend · ${kommende.length}` },
					{ id: 'archiv', label: `Archiv · ${archiv.length}` }
				]}
				bind:wert={bereich}
			/>
			{#if aktionTreffer.length === 0}
				<p class="leise keine">
					{aktionSuche.trim()
						? `Keine Aktion passt zu „${aktionSuche.trim()}“.`
						: bereich === 'kommend'
							? 'Gerade ist keine Aktion geplant.'
							: 'Noch nichts im Archiv.'}
				</p>
			{:else}
				<ul class="aktionsliste">
					{#each aktionSichtbar as a (a.id)}
						{@const st = anmeldeStatus(a, heute)}
						<li>
							<button
								type="button"
								class="aktion-wahl"
								class:gewaehlt={a.id === aktionId}
								aria-current={a.id === aktionId ? 'true' : undefined}
								onclick={() => aktionWaehlen(a.id)}
							>
								<span class="mini-bild"><AktionsBild id={a.id} form="klein" /></span>
								<span class="wahl-text">
									<strong>{a.titel}</strong>
									<span class="wahl-zeit">{a.zeitraum}</span>
									<span class={['wahl-status', st]}
										><Icon name={STATUS_ICON[st]} groesse={14} />{a.angemeldet} von {a.plaetze}
										· {statusText[st]}</span
									>
									<span class="balken" aria-hidden="true"
										><i style="width: {Math.min(100, (a.angemeldet / a.plaetze) * 100)}%"></i></span
									>
								</span>
							</button>
						</li>
					{/each}
				</ul>
				{#if aktionTreffer.length > AKTIONEN_PRO_SEITE}
					<Blaettern
						seite={aktionSeite}
						proSeite={AKTIONEN_PRO_SEITE}
						gesamt={aktionTreffer.length}
						was="Aktionen"
						onseite={(n) => (aktionSeite = n)}
					/>
				{/if}
			{/if}
		</div>
	</aside>

	<div class="gewaehlt-bereich">
		<section class="kopf" aria-labelledby="aktion-titel">
			<div class="banner">
				<AktionsBild id={aktion.id} form="karte" />
				<div class="banner-text">
					<span class={['banner-status', anmeldeStatus(aktion, heute)]}
						><Icon name={STATUS_ICON[anmeldeStatus(aktion, heute)]} groesse={15} />{statusText[
							anmeldeStatus(aktion, heute)
						]}</span
					>
					<h2 id="aktion-titel">{aktion.titel}</h2>
					<p>{aktion.zeitraum} · {aktion.ort}</p>
				</div>
			</div>
			<div class="kopf-zahlen">
				<div class="plaetze">
					<span class="gross">{aktion.angemeldet}</span><span class="leise">
						von {aktion.plaetze} Plätzen</span
					>
				</div>
				<span
					class="balken kopf-balken"
					role="img"
					aria-label="{aktion.angemeldet} von {aktion.plaetze} Plätzen vergeben"
					><i style="width: {Math.min(100, (aktion.angemeldet / aktion.plaetze) * 100)}%"></i></span
				>
				<p class="leise frist">
					<Icon name="clock" groesse={15} />{heute > aktion.anmeldeschluss
						? 'Anmeldung war bis'
						: 'Anmeldung bis'}
					{aktion.anmeldeschlussText}
				</p>
				<a class="familien" href={resolve('/aktionen/[id]', { id: aktion.id })}
					>Seite für Familien ansehen <Icon name="chevron-right" groesse="1em" /></a
				>
			</div>
		</section>

		<div class="reiter">
			<Umschalter
				bezeichnung="Ansicht"
				optionen={[
					{ id: 'liste', label: `Anmeldeliste · ${liste.length}` },
					{ id: 'kueche', label: 'Küche' }
				]}
				bind:wert={reiter}
			/>
		</div>

		{#if reiter === 'liste'}
			<section class="feld-karte" aria-labelledby="liste-titel">
				<h2 class="abschnitt" id="liste-titel">Anmeldeliste ({liste.length})</h2>
				<div class="filter">
					{#if liste.length > 0}
						<div class="suche liste-suche">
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
					{/if}
					<div class="chips" role="group" aria-label="Platz">
						{#each [{ id: 'alle', text: `Alle ${liste.length}` }, { id: 'angemeldet', text: `Fix ${zahl('angemeldet')}` }, { id: 'warteliste', text: `Warteliste ${zahl('warteliste')}` }] as c (c.id)}
							<button
								type="button"
								class="chip"
								aria-pressed={platzFilter === c.id}
								onclick={() => (platzFilter = c.id as 'alle' | PlatzStatus)}>{c.text}</button
							>
						{/each}
					</div>
					{#if gruppen.length > 1}
						<label class="gruppe-wahl">
							<span class="unsichtbar">Gruppe</span>
							<select bind:value={gruppeFilter}>
								<option value="">Alle Gruppen</option>
								{#each gruppen as g (g)}<option value={g}>{gruppenMarke(g)}</option>{/each}
							</select>
						</label>
					{/if}
					{#if liste.length > 1}
						<label class="gruppe-wahl">
							<span class="unsichtbar">Sortieren</span>
							<select bind:value={sortierung}>
								<option value="anmeldung">Nach Anmeldung</option>
								<option value="gruppe">Nach Gruppe</option>
								<option value="name">Nach Name</option>
							</select>
						</label>
					{/if}
				</div>
				<p class="unsichtbar" aria-live="polite">
					{#if suche.trim() || platzFilter !== 'alle' || gruppeFilter}{treffer.length} von {liste.length}
						Anmeldungen{/if}
				</p>
				{#if treffer.length === 0}
					<p class="leise keine">
						{suche.trim() ? `Niemand passt zu „${suche.trim()}“.` : 'Niemand passt zum Filter.'}
					</p>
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
										<Icon
											name={k.status === 'angemeldet' ? 'circle-check' : 'clock'}
											groesse={18}
										/>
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
					{#if treffer.length > ZEILEN_JE_SEITE}
						<Blaettern
							seite={listeSeite}
							proSeite={ZEILEN_JE_SEITE}
							gesamt={treffer.length}
							was="Anmeldungen"
							onseite={(n) => (listeSeite = n)}
						/>
					{/if}
				{/if}
				<div class="fuss">
					<button type="button" class="zweit" disabled>Als PDF exportieren</button>
					<p class="leise klein">Der PDF-Export kommt mit dem Echtbetrieb.</p>
				</div>
			</section>
		{:else}
			<section class="feld-karte kueche" aria-labelledby="kueche-titel">
				<h2 class="abschnitt" id="kueche-titel">Küchenübersicht</h2>
				<h3>Ernährung</h3>
				<ul class="kacheln">
					<li><strong>{ernaehrung.alles}</strong>isst alles</li>
					<li class="gruen"><strong>{ernaehrung.vegetarisch}</strong>vegetarisch</li>
					<li class="gruen"><strong>{ernaehrung.vegan}</strong>vegan</li>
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
							</tr>
						</thead>
						<tbody>
							{#each allergieZeilen as z (z.id)}
								<tr>
									<td><span class="code">{z.id}</span> {z.name}</td>
									<td class="zahl">{z.anzahl}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
				<p class="leise">{ohne} Kinder ohne Allergien.</p>

				{#if allergieZeilen.length > 0}
					<div class="fuss">
						<button type="button" class="zweit" aria-haspopup="dialog" onclick={namenZeigen}
							><Icon name="lock" groesse={16} />Namen für die Küche zeigen</button
						>
						<p class="leise klein">
							Nur bei Bedarf, z. B. beim Ausgeben des Essens. Wird festgehalten.
						</p>
					</div>
				{/if}
			</section>
		{/if}
	</div>
</div>

<Bestaetigung
	bind:offen={namenDialog}
	groesse="mittel"
	titel="Namen für die Küche"
	erklaerung="{aktion.titel} · Nur bei Bedarf. Das Ansehen wird festgehalten."
	bestaetigenText="Fertig"
	abbrechen={false}
	onbestaetigen={() => {}}
>
	<div class="namen-dialog">
		<div class="filter">
			<div class="suche liste-suche">
				<label class="unsichtbar" for="k-namen-suche">Namen durchsuchen</label>
				<Icon name="search" groesse={18} />
				<input
					id="k-namen-suche"
					type="search"
					placeholder="Name suchen"
					autocomplete="off"
					bind:value={namenSuche}
					oninput={() => (namenSeite = 0)}
				/>
			</div>
			<label class="gruppe-wahl">
				<span class="unsichtbar">Allergen</span>
				<select bind:value={namenAllergen} onchange={() => (namenSeite = 0)}>
					<option value="">Alle Allergene</option>
					{#each allergieZeilen as z (z.id)}<option value={z.id}>{z.id} · {z.name}</option>{/each}
				</select>
			</label>
		</div>
		{#if namenGruppen.length === 0}
			<p class="leise keine">Niemand passt.</p>
		{:else}
			<ul class="namen-gruppen">
				{#each namenGruppen as g (g.z.id)}
					<li>
						<h3>
							<span class="code">{g.z.id}</span>
							{g.z.name} <span class="leise">· {g.z.anzahl}</span>
						</h3>
						<p class="namen-liste">{g.namen.join(', ')}</p>
					</li>
				{/each}
			</ul>
			{#if namenPaare.length > NAMEN_JE_SEITE}
				<Blaettern
					seite={namenSeite}
					proSeite={NAMEN_JE_SEITE}
					gesamt={namenPaare.length}
					was="Namen"
					onseite={(n) => (namenSeite = n)}
				/>
			{/if}
		{/if}
	</div>
</Bestaetigung>

<PersonenDetails
	{person}
	aktion={aktion.titel}
	ernaehrung={ernaehrungDerPerson}
	allergie={allergieDerPerson}
	{stammblattKind}
	onschliessen={detailsSchliessen}
/>

<style>
	/* Leitstand (Variante A, 5.12.): links die Aktionen, rechts die gewählte. */
	.leitstand {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 960px) {
		.leitstand {
			grid-template-columns: 300px minmax(0, 1fr);
			gap: var(--abstand-5);
		}
	}
	.aktionen {
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	@media (min-width: 960px) {
		.aktionen {
			position: sticky;
			top: calc(var(--kopf-hoehe, 64px) + var(--abstand-3));
		}
	}
	.aktionen-inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
	}
	/* Am Handy: ein Knopf mit der gewählten Aktion klappt die Liste auf. */
	.auswahl-knopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-4);
		border: 0;
		border-radius: var(--radius-gross);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.auswahl-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.etikett {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.auswahl-knopf[aria-expanded='true'] :global(svg) {
		rotate: 180deg;
	}
	@media (max-width: 959px) {
		.aktionen:not(.offen) .aktionen-inhalt {
			display: none;
		}
		.aktionen.offen .aktionen-inhalt {
			border-top: 1px solid var(--farbe-linie);
		}
	}
	@media (min-width: 960px) {
		.auswahl-knopf {
			display: none;
		}
	}
	.aktionsliste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.aktion-wahl {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		padding: var(--abstand-2);
		border: 1.5px solid transparent;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.aktion-wahl:hover {
		background: var(--hintergrund);
	}
	.aktion-wahl.gewaehlt {
		background: var(--akzent-hell);
		border-color: color-mix(in srgb, var(--akzent) 45%, transparent);
	}
	.mini-bild {
		width: 64px;
		display: flex;
	}
	.mini-bild :global(img) {
		width: 64px;
		height: 48px;
		aspect-ratio: auto;
	}
	.wahl-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.wahl-text strong {
		overflow-wrap: anywhere;
	}
	.wahl-zeit {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wahl-status,
	.banner-status {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.wahl-status.offen {
		color: var(--erfolg);
	}
	.wahl-status.fast-voll {
		color: var(--hinweis-text);
	}
	.wahl-status.warteliste {
		color: var(--warnung);
	}
	.wahl-status.geschlossen {
		color: var(--text-leise);
	}
	.balken {
		height: 5px;
		border-radius: 3px;
		background: var(--hintergrund);
		overflow: hidden;
	}
	.balken i {
		display: block;
		height: 100%;
		background: var(--akzent);
	}
	.gewaehlt-bereich {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		min-width: 0;
	}
	/* Kopf mit Bild-Band: das Bild der Aktion trägt Titel und Status. */
	.kopf {
		overflow: hidden;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	.banner {
		position: relative;
		height: 168px;
	}
	.banner :global(img) {
		height: 100%;
		aspect-ratio: auto;
	}
	.banner-text {
		position: absolute;
		inset: auto 0 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: var(--abstand-6) var(--abstand-5) var(--abstand-4);
		/*
		 * Nacht-Durchsicht 6.12.: Am Handy bricht der Text auf drei Zeilen um und
		 * reicht bis in den hellen Himmel (Sternsingen im Schnee). Darum beginnt
		 * der Verlauf schon leicht dunkel, dazu ein feiner Schatten.
		 */
		background: linear-gradient(rgb(8 40 44 / 0.25), rgb(8 40 44 / 0.88) 55%);
		color: #fff;
		text-shadow: 0 1px 3px rgb(0 0 0 / 0.35);
	}
	.banner-status {
		text-shadow: none;
	}
	.banner-text h2 {
		color: #fff;
		font-size: clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem);
		line-height: 1.05;
	}
	.banner-text p {
		margin: 0;
		font-weight: 600;
		opacity: 0.95;
	}
	.banner-status {
		padding: 3px 10px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
	}
	.banner-status.offen {
		color: var(--erfolg);
	}
	.banner-status.fast-voll {
		color: var(--hinweis-text);
	}
	.banner-status.warteliste {
		color: var(--warnung);
	}
	.banner-status.geschlossen {
		color: var(--text-leise);
	}
	.kopf-zahlen {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-2) var(--abstand-5);
		padding: var(--abstand-4) var(--abstand-5);
	}
	.plaetze {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-1);
	}
	.gross {
		font-family: var(--schrift-anzeige);
		font-size: 2.4rem;
		line-height: 1;
	}
	.kopf-balken {
		height: 8px;
		border-radius: 4px;
	}
	.frist {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	@media (max-width: 559px) {
		.kopf-zahlen {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.familien {
		justify-self: end;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
	}
	@media (max-width: 559px) {
		.familien {
			justify-self: start;
		}
	}
	.feld-karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		min-width: 0;
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.liste-suche {
		flex: 1 1 240px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.chip {
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.chip:hover {
		border-color: var(--akzent);
	}
	.chip[aria-pressed='true'] {
		background: var(--navigation);
		border-color: var(--navigation);
		color: #fff;
	}
	/* Gruppe und Sortieren am Handy nebeneinander statt untereinander. */
	@media (max-width: 599px) {
		.gruppe-wahl {
			flex: 1 1 8em;
		}
		.gruppe-wahl select {
			width: 100%;
		}
	}
	.gruppe-wahl select {
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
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
	}
	.abschnitt {
		margin: 0;
	}
	.fuss {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	/* Küche: große Zahlen wie ein Küchenzettel, grün für fleischlos. */
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
	}
	.kacheln li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text-leise);
		font-size: var(--text-klein);
		font-weight: 600;
		text-align: center;
	}
	.kacheln strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 2.2rem; /* Kennzahl, keine Überschrift */
		line-height: 1;
		color: var(--text);
	}
	.kacheln .gruen {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.kacheln .gruen strong {
		color: var(--erfolg);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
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
	.namen-dialog {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.namen-gruppen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.namen-gruppen h3 {
		margin: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
	}
	.namen-liste {
		margin: var(--abstand-1) 0 0;
		line-height: 1.6;
	}
	.zweit {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
	}
</style>
