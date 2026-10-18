<script lang="ts">
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import AusweisKarte from '#lib/components/stammblatt/AusweisKarte.svelte';
	import ErlaubnisRaster from '#lib/components/stammblatt/ErlaubnisRaster.svelte';
	import VorschlagMarke from '#lib/components/stammblatt/VorschlagMarke.svelte';
	import { allergenName, type AllergenId } from '#lib/allergene.ts';
	import { darfIchSehen, gruppePerId, kindPerId } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { abholungAnsehen, demo, notfallkarteOeffnen } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import {
		alterAm,
		datumText,
		erlaubnisStand,
		geburtstagText,
		vorschlagFuer
	} from '#lib/verwaltung/stammblatt.ts';
	import type { PageProps } from './$types';

	/*
	 * Stammblatt eines Kindes (Spez. §3, Entwurf A): Kopf mit Marken, darunter
	 * Abschnitte zum Aufklappen. Nur hier steht der volle Nachname, nur für die
	 * Leitung der eigenen Gruppe. Notfallkarte und Abholung werden beim
	 * Aufklappen protokolliert, einmal pro Seitenbesuch und Kind.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const gefunden = $derived(kindPerId(data.kindId));
	const sichtbar = $derived(gefunden && darfIchSehen(gefunden, heute) ? gefunden : undefined);
	const kind = $derived(sichtbar!);
	const gruppe = $derived(sichtbar ? gruppePerId(sichtbar.gruppen[0])! : undefined!);
	const gruppenNamen = $derived(
		sichtbar ? kind.gruppen.map((id) => gruppePerId(id)?.name ?? id).join(', ') : ''
	);
	const alter = $derived(sichtbar ? alterAm(kind.geburtsdatum, heute) : 0);

	const stunden = $derived(
		sichtbar
			? demo.termine.filter(
					(t) => t.gruppe === gruppe.id && t.start.slice(0, 10) <= heute && t.id in demo.anwesenheit
				)
			: []
	);
	const dabei = $derived(stunden.filter((t) => demo.anwesenheit[t.id].includes(kind.id)).length);

	const stand = $derived(
		sichtbar ? erlaubnisStand(kind.erlaubnisse) : { ja: 0, nein: 0, offen: 0 }
	);
	const vorschlaege = $derived(sichtbar ? kind.vorschlaege.length : 0);
	const abzeichenAnzahl = $derived(sichtbar ? (demo.abzeichen[kind.id]?.length ?? 0) : 0);

	// Kurzname für die Zusammenfassung: „Milch (inkl. Laktose)“ → „Milch“.
	const kurzAllergen = (id: AllergenId) => allergenName(id).replace(/\s*\(.*\)$/, '');
	// Vorschläge zum Entfernen einer Allergie: das Allergen steht nicht mehr in der Liste.
	const entfernteAllergene = $derived(
		sichtbar
			? [
					...new Set(
						kind.vorschlaege.flatMap((v) =>
							v.aenderung.bereich === 'allergie' &&
							!v.aenderung.hinzufuegen &&
							!kind.notfall.allergene.includes(v.aenderung.allergen)
								? [v.aenderung.allergen]
								: []
						)
					)
				]
			: []
	);

	function ersteWoerter(text: string, anzahl = 5): string {
		const woerter = text.trim().split(/\s+/);
		return woerter.length > anzahl ? `${woerter.slice(0, anzahl).join(' ')} …` : text;
	}

	// Einmal pro Seitenbesuch und Kind protokollieren (Spez. §6). Bewusst nicht reaktiv.
	const protokolliert: Record<string, true> = {};
	function einmal(schluessel: string, aktion: () => void) {
		if (protokolliert[schluessel]) return;
		protokolliert[schluessel] = true;
		aktion();
	}
</script>

<svelte:head>
	<title>{sichtbar ? `${kind.vorname} · Gruppe ${gruppe.name}` : 'Kind'} · Jungschar-Hub</title>
</svelte:head>

{#if sichtbar}
	<SeitenKopf
		ueber="Gruppe {gruppe.name}"
		titel="{kind.vorname} {kind.nachname}"
		untertitel="{alter} Jahre · Geburtstag {geburtstagText(kind.geburtsdatum)} · {gruppenNamen}"
	/>

	{#key kind.id}
		<div class="stammblatt">
			{#if kind.notfall.allergene.length || kind.erlaubnisse.fotos === false || kind.erlaubnisse.alleinHeim === true || vorschlaege}
				<ul class="marken" aria-label="Auf einen Blick">
					{#if kind.notfall.allergene.length}
						<li class="marke warnung"><span aria-hidden="true">⚠</span> Allergie</li>
					{/if}
					{#if kind.erlaubnisse.fotos === false}
						<li class="marke">Fotos: nein</li>
					{/if}
					{#if kind.erlaubnisse.alleinHeim === true}
						<li class="marke">Allein heim: ja</li>
					{/if}
					{#if vorschlaege}
						<li class="marke vorschlag">
							{vorschlaege}
							{vorschlaege === 1 ? 'Vorschlag offen' : 'Vorschläge offen'}
						</li>
					{/if}
				</ul>
			{/if}

			<div class="abschnitte">
				<Abschnitt
					id="stammdaten"
					symbol="🪪"
					titel="Stammdaten"
					zusammenfassung="Rufname, Größe …"
					offen
				>
					<dl class="zeilen">
						<div>
							<dt>Rufname</dt>
							<dd>{kind.rufname ?? '—'}</dd>
						</div>
						<div>
							<dt>Geboren</dt>
							<dd>{datumText(kind.geburtsdatum)}</dd>
						</div>
						<div>
							<dt>T-Shirt</dt>
							<dd>{kind.tshirt ?? '—'}</dd>
						</div>
						<div>
							<dt>Gruppen</dt>
							<dd>{gruppenNamen}</dd>
						</div>
						<div>
							<dt>Anwesenheit</dt>
							<dd>
								{stunden.length
									? `War bei ${dabei} von ${stunden.length} eingetragenen Gruppenstunden`
									: 'Noch keine Anwesenheit eingetragen'}
							</dd>
						</div>
					</dl>
				</Abschnitt>

				<Abschnitt
					id="erlaubnisse"
					symbol="🚸"
					titel="Erlaubnisse"
					zusammenfassung="{stand.ja} ja · {stand.nein} nein{stand.offen
						? ` · ${stand.offen} offen`
						: ''}"
				>
					<ErlaubnisRaster {kind} />
				</Abschnitt>

				<Abschnitt
					id="abholung"
					symbol="👨‍👧"
					titel="Abholung"
					zusammenfassung="{kind.abholung.length} {kind.abholung.length === 1
						? 'Person'
						: 'Personen'}"
					ontoggle={(offen) =>
						offen && einmal(`${kind.id}:abholung`, () => abholungAnsehen(kind.id))}
				>
					{#if kind.abholung.length}
						<dl class="zeilen">
							{#each kind.abholung as p, i (i)}
								<div>
									<dt class="person">{p.name} ({p.beziehung})</dt>
									<dd class="nummer">{p.telefon}</dd>
								</div>
							{/each}
						</dl>
					{:else}
						<p class="leise">Niemand eingetragen.</p>
					{/if}
				</Abschnitt>

				<Abschnitt
					id="notfall"
					symbol="🩹"
					titel="Notfallkarte"
					ton="notfall"
					zusammenfassung={kind.notfall.allergene.length
						? kind.notfall.allergene.map(kurzAllergen).join(', ')
						: 'keine Allergien'}
					ontoggle={(offen) =>
						offen && einmal(`${kind.id}:notfall`, () => notfallkarteOeffnen(kind.id))}
				>
					<dl class="zeilen">
						{#each kind.notfall.kontakte as k, i (i)}
							<div class="gestapelt">
								<dt>Kontakt {i + 1}</dt>
								<dd>
									<span class="person">{k.name} ({k.beziehung})</span>
									<span class="nummer">{k.telefon}</span>
								</dd>
							</div>
						{/each}
						<div class="gestapelt">
							<dt>Allergien</dt>
							<dd>
								{#if kind.notfall.allergene.length || entfernteAllergene.length}
									<ul class="allergien">
										{#each kind.notfall.allergene as a (a)}
											{@const v = vorschlagFuer(kind, { bereich: 'allergie', allergen: a })}
											<li>
												<strong>{allergenName(a)}</strong>
												{#if v}<VorschlagMarke vonName={v.vonName} />{/if}
											</li>
										{/each}
										{#each entfernteAllergene as a (a)}
											{@const v = vorschlagFuer(kind, { bereich: 'allergie', allergen: a })}
											<li>
												<s>{allergenName(a)}</s>
												<span class="leise">entfernt</span>
												{#if v}<VorschlagMarke vonName={v.vonName} />{/if}
											</li>
										{/each}
									</ul>
								{:else}
									keine angegeben
								{/if}
							</dd>
						</div>
						{#if kind.notfall.medikamente}
							<div class="gestapelt">
								<dt>Medikamente</dt>
								<dd>{kind.notfall.medikamente}</dd>
							</div>
						{/if}
						{#if kind.notfall.ernaehrung}
							<div>
								<dt>Ernährung</dt>
								<dd>{kind.notfall.ernaehrung}</dd>
							</div>
						{/if}
						{#if kind.notfall.hinweis}
							<div class="gestapelt">
								<dt>Hinweis</dt>
								<dd>{kind.notfall.hinweis}</dd>
							</div>
						{/if}
					</dl>
				</Abschnitt>

				<Abschnitt
					id="hinweis"
					symbol="💬"
					titel="Hinweis für die Leitung"
					zusammenfassung={kind.hinweisLeitung ? ersteWoerter(kind.hinweisLeitung) : '—'}
				>
					{#if kind.hinweisLeitung}
						<p class="hinweis">{kind.hinweisLeitung}</p>
					{:else}
						<p class="leise">Kein Hinweis.</p>
					{/if}
				</Abschnitt>

				<Abschnitt
					id="pass"
					symbol="⭐"
					titel="Abenteuer-Pass"
					ton="pass"
					zusammenfassung="{abzeichenAnzahl} Abzeichen"
				>
					<AusweisKarte {kind} gruppe={gruppe.name} {alter} />
				</Abschnitt>
			</div>
		</div>
	{/key}
{:else}
	<SeitenKopf ueber="Leitungsraum" titel="Kind nicht sichtbar" />
	<Leer
		titel={gefunden ? 'Dieses Kind gehört nicht zu deiner Gruppe.' : 'Dieses Kind gibt es nicht.'}
		text="Kinder anderer Gruppen siehst du nur, wenn du für einen gemeinsamen Termin eingeteilt bist."
	/>
{/if}

<style>
	.stammblatt {
		max-width: 720px;
		display: grid;
		gap: 14px;
	}
	.marken {
		list-style: none;
		margin: -6px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 11px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: 13px;
		font-weight: 700;
	}
	.marke.warnung {
		background: #fdecea;
		color: var(--farbe-warnung);
	}
	.marke.vorschlag {
		background: #fff4d6;
		color: #6e4a00;
		border: 1.5px dashed #c99a1a;
		padding: 2.5px 9.5px;
	}
	.abschnitte {
		display: grid;
		gap: 8px;
	}
	.zeilen {
		margin: 0;
		display: grid;
	}
	.zeilen > div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 2px 16px;
		padding: 10px 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen > div:first-child {
		border-top: none;
		padding-top: 4px;
	}
	dt {
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		font-weight: 700;
		text-align: right;
		min-width: 0;
	}
	.zeilen > div.gestapelt {
		flex-direction: column;
		align-items: stretch;
	}
	.gestapelt dt {
		font-size: 13px;
		font-weight: 700;
	}
	.gestapelt dd {
		text-align: left;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 2px 16px;
	}
	dt.person {
		color: var(--text);
	}
	.nummer {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.allergien {
		list-style: none;
		margin: 2px 0 0;
		padding: 0;
		display: grid;
		gap: 6px;
		width: 100%;
	}
	.allergien li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
	}
	.hinweis {
		margin: 4px 0 0;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 4px 0 0;
		color: var(--text-leise);
		font-weight: 400;
	}
	.allergien .leise {
		margin: 0;
	}
</style>
