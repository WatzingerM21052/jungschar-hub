<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Notfallkarte from '#lib/components/leitung/Notfallkarte.svelte';
	import { abzeichenKatalog } from '#lib/demo/gruppen.ts';
	import { darfIchSehen, gruppePerId, kindPerId } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { abzeichenEntfernen, demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Kind-Detail (Spez. §2, §4.3): Nur hier steht der volle Nachname, nur für
	 * die Leitung der eigenen Gruppe. Abzeichen lassen sich hier entfernen.
	 */
	let { data }: PageProps = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const gefunden = $derived(kindPerId(data.kindId));
	const sichtbar = $derived(gefunden && darfIchSehen(gefunden, heute) ? gefunden : undefined);
	const kind = $derived(sichtbar!);
	const gruppe = $derived(sichtbar ? gruppePerId(sichtbar.gruppen[0])! : undefined!);

	const abzeichen = $derived(
		abzeichenKatalog.filter((a) => demo.abzeichen[kind.id]?.some((x) => x.id === a.id))
	);
	const stunden = $derived(
		demo.termine.filter(
			(t) => t.gruppe === gruppe.id && t.start.slice(0, 10) <= heute && t.id in demo.anwesenheit
		)
	);
	const dabei = $derived(stunden.filter((t) => demo.anwesenheit[t.id].includes(kind.id)).length);

	// Entfernen sieht die Familie im Abenteuer-Pass: mit Rückfrage (Spez. §4.2).
	let entfernen = $state<(typeof abzeichenKatalog)[number] | null>(null);
	let entfernenOffen = $state(false);
	const ohneTrennung = (titel: string) => titel.replace('­', '');
</script>

<svelte:head>
	<title>{sichtbar ? `${kind.vorname} · Gruppe ${gruppe.name}` : 'Kind'} · Jungschar-Hub</title>
</svelte:head>

{#if sichtbar}
	<SeitenKopf
		ueber="Gruppe {gruppe.name}"
		titel="{kind.vorname} {kind.nachname}"
		untertitel={stunden.length
			? `War bei ${dabei} von ${stunden.length} eingetragenen Gruppenstunden.`
			: 'Noch keine Anwesenheit eingetragen.'}
	/>

	<div class="spalten">
		<section aria-labelledby="abzeichen-titel">
			<h2 class="abschnitt" id="abzeichen-titel">Abzeichen ({abzeichen.length})</h2>
			{#if abzeichen.length === 0}
				<Leer titel="Noch keine Abzeichen" text="Abzeichen vergibst du unter Gruppe → Abzeichen." />
			{:else}
				<ul class="abzeichen">
					{#each abzeichen as a (a.id)}
						<li>
							<span class="sticker {a.farbe}" aria-hidden="true"></span>
							<span class="titel">{ohneTrennung(a.titel)}</span>
							<MehrMenue
								bezeichnung={ohneTrennung(a.titel)}
								eintraege={[
									{
										text: 'Abzeichen entfernen',
										gefahr: true,
										aktion: () => {
											entfernen = a;
											entfernenOffen = true;
										}
									}
								]}
							/>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section aria-labelledby="notfall-titel">
			<h2 class="abschnitt" id="notfall-titel">Für den Notfall</h2>
			<Notfallkarte {kind} />
		</section>
	</div>

	{#if entfernen}
		<Bestaetigung
			bind:offen={entfernenOffen}
			titel="Abzeichen entfernen?"
			bestaetigenText="Ja, entfernen"
			gefaehrlich
			onbestaetigen={() => {
				if (!entfernen) return;
				abzeichenEntfernen(kind.id, entfernen.id);
				melden(`„${ohneTrennung(entfernen.titel)}“ ist bei ${kind.vorname} entfernt.`);
			}}
		>
			<strong>{ohneTrennung(entfernen.titel)}</strong> verschwindet aus dem Abenteuer-Pass von {kind.vorname}.
			Die Familie sieht es danach nicht mehr.
		</Bestaetigung>
	{/if}
{:else}
	<SeitenKopf ueber="Leitungsraum" titel="Kind nicht sichtbar" />
	<Leer
		titel={gefunden ? 'Dieses Kind gehört nicht zu deiner Gruppe.' : 'Dieses Kind gibt es nicht.'}
		text="Kinder anderer Gruppen siehst du nur, wenn du für einen gemeinsamen Termin eingeteilt bist."
	/>
{/if}

<style>
	.spalten {
		display: grid;
		gap: 8px;
	}
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 28px;
			align-items: start;
		}
	}
	.abschnitt {
		margin: 6px 0 12px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.abzeichen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.abzeichen li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		padding: 4px 6px 4px 14px;
		background: var(--flaeche);
		border-radius: 18px;
	}
	.titel {
		flex: 1;
		font-weight: 700;
	}
	.sticker {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		flex-shrink: 0;
		background: var(--farbe-petrol-700);
	}
	.sticker.gelb {
		background: var(--farbe-gelb);
	}
	.sticker.rot {
		background: var(--farbe-wappen-rot);
	}
</style>
