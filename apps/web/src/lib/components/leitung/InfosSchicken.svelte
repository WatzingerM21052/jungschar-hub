<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { gruppePerId, leitungNamen, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import type { GruppenInfo } from '#lib/demo/infos.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { neueKennung } from '#lib/kennung.ts';
	import { infoStand } from '#lib/post/meine.svelte.ts';
	import {
		empfaengerVon,
		infosDerGruppe,
		infoSchicken,
		infoZurueck,
		type Empfaenger
	} from '#lib/post/schicken.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { grenzen, hatFehler, pruefeInfo, type Fehler, type InfoEingabe } from '#lib/eingaben.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	// User 30.11.: Im Dialog des Leitungsraums steht der Grundsatz in der Dialog-Erklärung.
	let {
		imDialog = false,
		gruppen
	}: {
		imDialog?: boolean;
		/** Nur an diese Gruppen, z. B. auf der Seite einer Gruppe. Sonst an alle, die man sieht. */
		gruppen?: readonly { id: string; name: string }[];
	} = $props();

	// Infos gehen immer an alle Eltern einer Gruppe, es gibt keine Auswahl einzelner Personen.
	const meineGruppen = $derived(gruppen ?? sichtbareGruppen());
	// Ohne Recht „Termine und Infos“ (Paket 5b Task 6): nur ansehen.
	const gesperrt = $derived(geraet.echt ? rechtFehlt('planen') : glRechtFehlt('planen'));
	let gruppeId = $state('');
	const gruppe = $derived(meineGruppen.find((g) => g.id === gruppeId) ?? meineGruppen[0]);

	let empfaenger = $state.raw<Empfaenger | null>(null);
	$effect(() => {
		const id = gruppe?.id;
		empfaenger = null;
		if (!id) return;
		void empfaengerVon([id]).then((e) => {
			if (id === gruppe?.id) empfaenger = e;
		});
	});
	/** Alle Namen der Leitung kennt nur der Demo-Speicher, ein echtes Konto höchstens sich selbst. */
	const namen = $derived.by(() => {
		const g = !geraet.echt && gruppe && gruppePerId(gruppe.id);
		return g ? leitungNamen(g) : [];
	});
	const anWen = $derived(
		empfaenger ? mehrzahl(empfaenger.familien, 'Familie', 'Familien') : 'Eltern der Gruppe'
	);

	let eingabe = $state<InfoEingabe>({ betreff: '', nachricht: '' });
	let gesendet = $state(false);
	const fehler: Fehler<InfoEingabe> = $derived(gesendet ? pruefeInfo(eingabe) : {});
	let fragen = $state(false);

	// Archiv (28.11.): Ältere als 90 Tage und zurückgezogene stehen darunter im Archiv.
	const verlauf = $derived(gruppe ? infosDerGruppe(gruppe.id) : []);
	const zeit = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		hour: 'numeric',
		minute: '2-digit'
	});

	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		gesendet = true;
		if (hatFehler(pruefeInfo(eingabe))) {
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		fragen = true;
	}

	// Zurückziehen betrifft die Familien: mit Rückfrage (Spez. §4.2).
	let zurueck = $state<GruppenInfo | null>(null);
	let zurueckOffen = $state(false);

	let kennung = neueKennung('i');
	let laeuft = $state(false);
	async function senden() {
		if (laeuft || !gruppe) return;
		const { id, name } = gruppe;
		laeuft = true;
		const e = await infoSchicken(kennung, $state.snapshot(eingabe), id);
		laeuft = false;
		// Der Text bleibt stehen, bis er sicher angekommen ist.
		if (e === 'fehler') return;
		kennung = neueKennung('i');
		if (e === 'schon-da') return;
		melden(`Info an alle Eltern der Gruppe ${name} geschickt.`);
		eingabe = { betreff: '', nachricht: '' };
		gesendet = false;
	}
	async function zurueckziehen() {
		if (!zurueck) return;
		const { id, betreff } = zurueck;
		if (await infoZurueck(id)) melden(`„${betreff}“ ist zurückgezogen.`);
	}
</script>

{#if !imDialog}
	<InfoBox titel="Immer an die ganze Gruppe">
		Infos gehen an alle Eltern der Gruppe, nie an einzelne Kinder. Alle Leiter*innen der Gruppe
		sehen jede Info. So bleibt Kommunikation offen und nachvollziehbar.
	</InfoBox>
{/if}

{#if !gruppe}
	<Leer
		titel="Noch keine Gruppe"
		text="Infos gehen an die Eltern einer Gruppe. Sobald es eine gibt, kannst du hier schreiben."
	/>
{:else}
	<div class="spalten">
		<section aria-labelledby="neu-titel">
			<h2 class="abschnitt" id="neu-titel">Neue Info</h2>
			{#if gesperrt}
				<NichtFreigeschaltet />
			{:else}
				<form class="karte" novalidate onsubmit={absenden}>
					<Feld id="i-gruppe" label="An" pflicht>
						{#snippet children(a)}
							<Klappwahl
								{...a}
								art="feld"
								wert={gruppe.id}
								optionen={meineGruppen.map((g) => ({
									wert: g.id,
									text: `Alle Eltern der Gruppe ${g.name}`
								}))}
								onwahl={(w) => (gruppeId = w)}
							/>
						{/snippet}
					</Feld>
					<p class="empfaenger">
						{anWen} · sichtbar für die Leitung {namen.length ? namen.join(' und ') : 'der Gruppe'}
					</p>
					{#if empfaenger?.ohneKonto}
						<p class="empfaenger">
							{mehrzahl(empfaenger.ohneKonto, 'Kind hat', 'Kinder haben')} noch kein Elternkonto. Diesen
							Familien bitte persönlich Bescheid geben.
						</p>
					{/if}
					<p class="empfaenger" role="status">
						{laeuft ? 'Wird geschickt …' : ''}
					</p>
					<Feld id="i-betreff" label="Betreff" pflicht fehler={fehler.betreff}>
						{#snippet children(a)}
							<input
								{...a}
								type="text"
								maxlength={grenzen.betreff}
								autocomplete="off"
								bind:value={eingabe.betreff}
							/>
						{/snippet}
					</Feld>
					<Feld
						id="i-nachricht"
						label="Nachricht"
						pflicht
						fehler={fehler.nachricht}
						zaehler={{ laenge: eingabe.nachricht.length, max: grenzen.nachricht }}
						hilfe="{eingabe.nachricht
							.length} von {grenzen.nachricht} Zeichen. Bitte keine Gesundheitsdaten oder Infos über einzelne Kinder."
					>
						{#snippet children(a)}
							<textarea {...a} maxlength={grenzen.nachricht} bind:value={eingabe.nachricht}
							></textarea>
						{/snippet}
					</Feld>
					{#if gesendet && hatFehler(fehler)}
						<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
					{/if}
					<Knopf type="submit" variante="haupt" disabled={laeuft}>Info schicken</Knopf>
				</form>
			{/if}
		</section>

		<section aria-labelledby="verlauf-titel">
			<h2 class="abschnitt" id="verlauf-titel">Bisherige Infos</h2>
			{#if verlauf.length === 0}
				<Leer
					titel="Noch keine Infos"
					text="Gesendete Infos stehen hier für alle aus der Leitung."
				/>
			{:else}
				<ul class="verlauf">
					{#each verlauf as info (info.id)}
						{@const stand = infoStand(info)}
						<li class="karte info">
							<div class="info-kopf">
								<span class="meta"
									>{zeit.format(new Date(info.zeit))} · von {info.von}{stand?.gesamt
										? ` · ${stand.gelesen} von ${stand.gesamt} gelesen`
										: ''}</span
								>
								{#if !gesperrt}
									<MehrMenue
										bezeichnung={info.betreff}
										eintraege={[
											{
												text: 'Info zurückziehen',
												gefahr: true,
												aktion: () => {
													zurueck = info;
													zurueckOffen = true;
												}
											}
										]}
									/>
								{/if}
							</div>
							<h3>{info.betreff}</h3>
							<p>{info.text}</p>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>

	<Bestaetigung
		bind:offen={fragen}
		rueckmeldung="verteilen"
		titel="Info schicken?"
		bestaetigenText="Jetzt schicken"
		onbestaetigen={() => void senden()}
	>
		„{eingabe.betreff.trim()}“ geht an alle Eltern der Gruppe {gruppe.name} ({anWen}). Verschickt
		ist verschickt: Bitte noch einmal kurz durchlesen.
	</Bestaetigung>

	{#if zurueck}
		<Bestaetigung
			bind:offen={zurueckOffen}
			rueckmeldung="zurueckziehen"
			titel="Info zurückziehen?"
			bestaetigenText="Ja, zurückziehen"
			gefaehrlich
			onbestaetigen={() => void zurueckziehen()}
		>
			<strong>{zurueck.betreff}</strong> verschwindet bei allen Familien der Gruppe. Wer sie schon gelesen
			hat, sieht sie danach auch nicht mehr.
		</Bestaetigung>
	{/if}
{/if}

<style>
	.info-kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.spalten {
		display: grid;
		gap: var(--abstand-2);
		margin-top: var(--abstand-2);
	}
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			gap: var(--abstand-6);
			align-items: start;
		}
	}
	.abschnitt {
		margin: var(--abstand-4) 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.empfaenger {
		margin: -8px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
	/* Hauptknopf über `Knopf.svelte` (B1 §5), links statt gestreckt. */
	.karte > :global(.knopf) {
		align-self: flex-start;
	}
	.verlauf {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.info {
		gap: var(--abstand-1);
	}
	.meta {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.info p {
		margin: 0;
		line-height: 1.55;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
</style>
