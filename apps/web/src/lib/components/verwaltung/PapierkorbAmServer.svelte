<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import {
		endgueltigLoeschen,
		fristenSetzen,
		fristSetzen,
		zurueckholen,
		type ImPapierkorb,
		type PapierkorbStand
	} from '#lib/testraum/papierkorb.ts';
	import {
		FRIST_HOECHSTENS,
		fristText,
		istFrist,
		restTage,
		tageText
	} from '#lib/verwaltung/fristen.ts';
	import FristFeld from './FristFeld.svelte';

	/*
	 * Teil „Papierkorb“ für echte Konten (Entscheidung 0034), Aufbau wie in der
	 * Testversion. Verantwortliche sehen nur, was darin liegt. Zurückholen,
	 * Fristen und sofort endgültig löschen kann der Admin.
	 */
	let { stand, laden }: { stand: PapierkorbStand; laden: () => Promise<void> } = $props();
	const uid = $props.id();
	const tag = (ms: number) => new Date(ms).toLocaleDateString('de-AT');
	const name = (e: ImPapierkorb) => `${e.vorname} ${e.nachname}`;
	const HOECHSTENS = 60;
	let mehr = $state(HOECHSTENS);

	let e = $state.raw<ImPapierkorb>();
	let zurueckOffen = $state(false);
	let fristOffen = $state(false);
	let wegOffen = $state(false);
	let tage = $state<number | null>();
	function waehle(x: ImPapierkorb, oeffnen: () => void) {
		e = x;
		tage = Math.min(restTage(x.bis, Date.now()), x.hoechstens);
		oeffnen();
	}
	async function senden(was: ReturnType<typeof zurueckholen>, text: string) {
		const r = await was;
		if (r.art !== 'ok') return absageText(r);
		melden(text);
		await laden();
	}

	let fristenOffen = $state(false);
	let leitung = $state<number | null>();
	let familie = $state<number | null>();
	function fristenOeffnen() {
		({ leitung, familie } = stand.fristen);
		fristenOffen = true;
	}
	async function fristenSenden() {
		if (
			!istFrist(leitung, 0, FRIST_HOECHSTENS.leitung) ||
			!istFrist(familie, 0, FRIST_HOECHSTENS.familie)
		)
			return 'Bitte prüfe die Zahlen.';
		return senden(fristenSetzen({ leitung, familie }), 'Fristen gespeichert.');
	}
</script>

<div class="papierkorb">
	<section class="fristen" aria-label="Fristen">
		<dl>
			<div>
				<dt>Die Leitung löscht</dt>
				<dd>{fristText(stand.fristen.leitung)}</dd>
			</div>
			<div>
				<dt>Die Familie verlangt es</dt>
				<dd>{fristText(stand.fristen.familie)}</dd>
			</div>
		</dl>
		{#if stand.admin}<Knopf onclick={fristenOeffnen}>Fristen ändern</Knopf>{/if}
	</section>

	{#if stand.eintraege.length === 0}
		<Leer titel="Der Papierkorb ist leer" />
	{:else}
		<ul class="liste">
			{#each stand.eintraege.slice(0, mehr) as x (x.id)}
				<li class="zeile">
					<div class="text">
						<strong>{name(x)}</strong>
						<span class="info"
							>gelöscht am {tag(x.am)}{x.vonName ? ` von ${x.vonName}` : ''}{x.grund === 'familie'
								? ' · auf Wunsch der Familie'
								: ''}</span
						>
						<span class="info"
							>noch {tageText(restTage(x.bis, Date.now()))}, endgültig weg am {tag(x.bis)}</span
						>
					</div>
					{#if stand.admin}
						<div class="knoepfe">
							<Knopf
								aria-label="Zurückholen: {name(x)}"
								onclick={() => waehle(x, () => (zurueckOffen = true))}>Zurückholen</Knopf
							>
							<MehrMenue
								bezeichnung={name(x)}
								eintraege={[
									...(x.hoechstens > 0
										? [
												{
													text: 'Frist ändern…',
													aktion: () => waehle(x, () => (fristOffen = true))
												}
											]
										: []),
									{
										text: 'Endgültig löschen…',
										aktion: () => waehle(x, () => (wegOffen = true)),
										gefahr: true
									}
								]}
							/>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
		{#if stand.eintraege.length > mehr}
			<Knopf onclick={() => (mehr += HOECHSTENS)}>Mehr anzeigen</Knopf>
		{/if}
		{#if !stand.admin}<p class="info">Zurückholen kann nur der Admin.</p>{/if}
	{/if}
</div>

<Bestaetigung
	bind:offen={fristenOffen}
	titel="Fristen für den Papierkorb"
	bestaetigenText="Speichern"
	erklaerung="Gilt ab dem nächsten Löschen. Was schon im Papierkorb liegt, behält seine Frist."
	pruefen={() =>
		istFrist(leitung, 0, FRIST_HOECHSTENS.leitung) &&
		istFrist(familie, 0, FRIST_HOECHSTENS.familie)}
	absenden={fristenSenden}
>
	<div class="formular">
		<FristFeld
			id="leitung-{uid}"
			label="Wenn die Leitung löscht (Tage)"
			bind:tage={leitung}
			hoechstens={FRIST_HOECHSTENS.leitung}
		/>
		<FristFeld
			id="familie-{uid}"
			label="Wenn die Familie es verlangt (Tage)"
			bind:tage={familie}
			hoechstens={FRIST_HOECHSTENS.familie}
		/>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={zurueckOffen}
	titel="{e?.vorname} zurückholen?"
	bestaetigenText="Zurückholen"
	absenden={async () => e && senden(zurueckholen(e.id), `${e.vorname} ist wieder da.`)}
>
	{#if e?.grund === 'familie'}
		<p>
			<strong>Die Familie hat die Löschung verlangt.</strong> Hol {e.vorname} nur zurück, wenn sie es
			sich anders überlegt hat. Der Antrag ist danach wieder offen.
		</p>
	{:else}
		<p>Alle Daten kommen zurück. Alte Einladungs-Links gelten nicht mehr.</p>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={fristOffen}
	titel="Frist für {e?.vorname}"
	bestaetigenText="Speichern"
	pruefen={() => istFrist(tage, 1, e?.hoechstens ?? 0)}
	absenden={async () => e && senden(fristSetzen(e.id, tage ?? 0), 'Frist gespeichert.')}
>
	<FristFeld
		id="frist-{uid}"
		label="Noch so viele Tage ab heute"
		bind:tage
		von={1}
		hoechstens={e?.hoechstens ?? 1}
		mitDatum
	/>
</Bestaetigung>

<Bestaetigung
	bind:offen={wegOffen}
	titel="{e?.vorname} endgültig löschen?"
	bestaetigenText="Endgültig löschen"
	gefaehrlich
	absenden={async () =>
		e && senden(endgueltigLoeschen(e.id), `${e.vorname} ist endgültig gelöscht.`)}
>
	<p>Alle Daten sind dann sofort weg. Niemand kann sie zurückholen.</p>
</Bestaetigung>

<style>
	.papierkorb {
		display: grid;
		gap: var(--abstand-3);
		max-width: 760px;
	}
	.fristen,
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	dl {
		flex: 1 1 260px;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-5);
		margin: 0;
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.text {
		flex: 1 1 220px;
		min-width: 0;
		display: grid;
		gap: var(--abstand-1);
		overflow-wrap: anywhere;
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-left: auto;
	}
	.formular {
		display: grid;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
	}
</style>
