<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { abzeichenKatalog, type AbzeichenArt } from '#lib/demo/gruppen.ts';
	import { abzeichenEntfernen, demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Abenteuer-Pass als Jungschar-Ausweis (Entwurf E): oben die Karte, darunter
	 * die Abzeichen mit Datum und Anlass. Entfernen sieht die Familie im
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

	// Rufname und Alter können beide fehlen; leer bleibt die Zeile ganz weg.
	const zusatzText = $derived(
		[kind.rufname ? `„${kind.rufname}“` : null, alter !== undefined ? `${alter} Jahre` : null]
			.filter((t): t is string => !!t)
			.join(' · ')
	);

	const abzeichen = $derived(
		(demo.abzeichen[kind.id] ?? [])
			.map((v) => ({ ...v, art: abzeichenKatalog.find((a) => a.id === v.id) }))
			.filter((v): v is { id: string; datum: string; art: AbzeichenArt } => !!v.art)
			.sort((a, b) => b.datum.localeCompare(a.datum))
	);

	let entfernen = $state<AbzeichenArt | null>(null);
	let entfernenOffen = $state(false);
</script>

<div class="ausweis">
	<div class="karte">
		<p class="kennung">Jungschar-Ausweis · {gruppe}</p>
		<div class="person">
			<span class="initiale" aria-hidden="true">{kind.vorname.charAt(0)}</span>
			<div>
				<p class="name">{kind.vorname} {kind.nachname}</p>
				{#if zusatzText}<p class="zusatz">{zusatzText}</p>{/if}
			</div>
		</div>
	</div>

	{#if abzeichen.length === 0}
		<p class="leer">Noch keine Abzeichen.</p>
	{:else}
		<ul class="liste">
			{#each abzeichen as a (a.id)}
				<li>
					<span class="sticker {a.art.farbe}" aria-hidden="true"></span>
					<div class="text">
						<span class="zeile">
							<strong>{ohneTrennung(a.art.titel)}</strong>
							<time datetime={a.datum}>{datumText(a.datum)}</time>
						</span>
						<span class="anlass">{a.art.wofuer}</span>
					</div>
					{#if entfernbar}
						<MehrMenue
							bezeichnung={ohneTrennung(a.art.titel)}
							eintraege={[
								{
									text: 'Abzeichen entfernen',
									gefahr: true,
									aktion: () => {
										entfernen = a.art;
										entfernenOffen = true;
									}
								}
							]}
						/>
					{/if}
				</li>
			{/each}
		</ul>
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
			abzeichenEntfernen(kind.id, entfernen.id);
			melden(`„${ohneTrennung(entfernen.titel)}“ ist bei ${kind.vorname} entfernt.`);
		}}
	>
		<strong>{ohneTrennung(entfernen.titel)}</strong> verschwindet aus dem Abenteuer-Pass von {kind.vorname}.
		Die Familie sieht es danach nicht mehr.
	</Bestaetigung>
{/if}

<style>
	.ausweis {
		border-radius: var(--radius-mittel);
		border: 1.5px solid var(--akzent-hell);
		background: var(--flaeche);
	}
	.karte {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		border-radius: var(--radius-mittel) var(--radius-mittel) 0 0;
		color: var(--akzent-text);
		background: linear-gradient(135deg, var(--farbe-petrol-700), var(--farbe-petrol-500));
		position: relative;
		overflow: hidden;
	}
	/*
	 * Laminat-Glanz (User 28.11.): Ein heller Streifen fährt beim Erscheinen
	 * einmal über den Ausweis, beim Darüberfahren noch einmal. Nur Licht,
	 * die Karte bewegt sich nicht.
	 */
	.karte::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
				110deg,
				transparent 42%,
				rgb(255 255 255 / 0.22) 50%,
				transparent 58%
			)
			no-repeat;
		background-size: 300% 100%;
		background-position: 100% 0;
		animation: glanz 1.2s ease-in-out 0.3s both;
	}
	.karte:hover::after {
		animation: glanz-wieder 1.2s ease-in-out both;
	}
	@keyframes glanz {
		from {
			background-position: 100% 0;
		}
		to {
			background-position: 0% 0;
		}
	}
	@keyframes glanz-wieder {
		from {
			background-position: 100% 0;
		}
		to {
			background-position: 0% 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karte::after {
			display: none;
		}
	}
	.kennung {
		margin: 0 0 var(--abstand-3);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.person {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.person > div {
		min-width: 0;
	}
	.initiale {
		width: 56px;
		height: 56px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		border: 3px solid #ffffff;
		background: var(--farbe-petrol-900);
		font-family: var(--schrift-anzeige);
		font-size: 26px;
		line-height: 1;
	}
	.name {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-size: 26px;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.zusatz {
		margin: 2px 0 0;
		font-size: 14px;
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
		font-size: 14px;
		color: var(--text-leise);
	}
	.sticker {
		width: 26px;
		height: 26px;
		flex-shrink: 0;
		border-radius: 50%;
		box-shadow:
			0 0 0 2px var(--flaeche),
			0 0 0 3.5px var(--rand);
	}
	.petrol {
		background: var(--akzent);
		--rand: var(--akzent);
	}
	.gelb {
		background: var(--hinweis);
		--rand: var(--zweit-akzent);
	}
	.rot {
		background: var(--farbe-wappen-rot);
		--rand: var(--farbe-wappen-rot);
	}
</style>
