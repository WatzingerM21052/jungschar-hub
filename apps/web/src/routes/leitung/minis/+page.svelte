<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { minisDerGruppe, type Gottesdienst } from '#lib/demo/minis.ts';
	import {
		demo,
		dienstEinteilen,
		tauschBestaetigen,
		uebernahmeAblehnen,
		type Tausch
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { wartendeTausche } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	type Bereich = 'tausch' | 'plan';
	let bereich = $state<Bereich>('tausch');

	const wartend = $derived(wartendeTausche(demo.tausch));
	const ohneMeldung = $derived(demo.tausch.filter((t) => !t.uebernimmt));
	const gd = (id: string) => demo.dienstplan.find((g) => g.id === id)!;
	const wann = (g: Gottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;

	// Ein Dialog für „Tausch bestätigen“ und „Ablehnen“.
	type Frage = {
		titel: string;
		text: string;
		knopf: string;
		gefaehrlich?: boolean;
		aktion: () => void;
	};
	let frage = $state<Frage | null>(null);
	let frageOffen = $state(false);
	function fragen(f: Frage) {
		frage = f;
		frageOffen = true;
	}

	function bestaetigenFragen(t: Tausch) {
		const g = gd(t.gottesdienstId);
		fragen({
			titel: 'Tausch bestätigen?',
			text: `${t.uebernimmt} übernimmt ${t.rolle} am ${formatTag(g.start)} für ${t.von}. Beide bekommen eine Benachrichtigung, der Dienstplan wird angepasst.`,
			knopf: 'Tausch bestätigen',
			aktion: () => {
				const wer = t.uebernimmt;
				tauschBestaetigen(t.id);
				melden(`Bestätigt: ${wer} übernimmt ${t.rolle}.`);
			}
		});
	}

	function ablehnenFragen(t: Tausch) {
		fragen({
			titel: 'Meldung ablehnen?',
			text: `${t.von} bleibt eingeteilt, die Anfrage ist wieder für alle offen. ${t.uebernimmt} bekommt eine kurze Nachricht.`,
			knopf: 'Ablehnen',
			gefaehrlich: true,
			aktion: () => {
				uebernahmeAblehnen(t.id);
				melden('Meldung abgelehnt, die Anfrage ist wieder offen.');
			}
		});
	}

	// Eigener Dialog zum Einteilen, mit Auswahlfeld.
	let einteilen = $state<{ gottesdienst: Gottesdienst; index: number } | null>(null);
	let einteilenOffen = $state(false);
	let auswahl = $state('');
	const schonEingeteilt = $derived(
		einteilen
			? einteilen.gottesdienst.dienste.filter((_, i) => i !== einteilen?.index).map((d) => d.mini)
			: []
	);

	function einteilenFragen(g: Gottesdienst, index: number) {
		einteilen = { gottesdienst: g, index };
		auswahl = g.dienste[index].mini ?? '';
		einteilenOffen = true;
	}

	function einteilenSpeichern() {
		if (!einteilen) return;
		const { gottesdienst: g, index } = einteilen;
		const rolle = g.dienste[index].rolle;
		const neu = auswahl || null;
		if (neu === g.dienste[index].mini) return;
		const umkehr = dienstEinteilen(g.id, index, neu);
		if (umkehr)
			melden(neu ? `${neu} ist für ${rolle} eingeteilt.` : `${rolle} ist jetzt frei.`, {
				rueckgaengig: umkehr
			});
	}
</script>

<svelte:head><title>Dienstplan · Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsraum"
	titel="Dienstplan"
	untertitel="Minis einteilen und Tausche bestätigen."
/>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Bereich"
		optionen={[
			{ id: 'tausch', label: `Tausche (${wartend.length})` },
			{ id: 'plan', label: 'Dienstplan bearbeiten' }
		]}
		bind:wert={bereich}
	/>
</div>

{#if bereich === 'tausch'}
	<InfoBox>
		Ein Tausch gilt erst, wenn ihr ihn bestätigt. So ist immer klar, wer eingeteilt ist.
	</InfoBox>

	<h2 class="abschnitt">Warten auf Bestätigung</h2>
	{#if wartend.length === 0}
		<Leer
			titel="Nichts zu bestätigen"
			text="Sobald sich jemand für einen Tausch meldet, steht er hier."
		/>
	{:else}
		<ul class="liste">
			{#each wartend as t (t.id)}
				{@const g = gd(t.gottesdienstId)}
				<li class="karte">
					<div class="kopf">
						<span class="datum">{wann(g)}</span>
						<span class="rolle">{t.rolle}</span>
					</div>
					<h3>{t.uebernimmt} übernimmt für {t.von}</h3>
					<p class="leise">{g.titel}{t.grund ? ` · Grund: ${t.grund}` : ''}</p>
					<div class="knoepfe">
						<button type="button" class="haupt" onclick={() => bestaetigenFragen(t)}
							>Tausch bestätigen</button
						>
						<button type="button" class="zweit" onclick={() => ablehnenFragen(t)}>Ablehnen</button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	{#if ohneMeldung.length > 0}
		<h2 class="abschnitt">Noch ohne Vertretung</h2>
		<ul class="liste">
			{#each ohneMeldung as t (t.id)}
				{@const g = gd(t.gottesdienstId)}
				<li class="karte leise-karte">
					<div class="kopf">
						<span class="datum">{wann(g)}</span>
						<span class="rolle">{t.rolle}</span>
					</div>
					<h3>{t.von} sucht eine Vertretung</h3>
					<p class="leise">
						Noch niemand hat sich gemeldet. Die Anfrage ging an alle Minis der Gruppe.
					</p>
				</li>
			{/each}
		</ul>
	{/if}
{:else}
	<div class="plan">
		{#each demo.dienstplan as g (g.id)}
			<section class="karte" aria-labelledby="plan-{g.id}">
				<span class="datum">{wann(g)}</span>
				<h3 id="plan-{g.id}">{g.titel}</h3>
				<ul class="dienste">
					{#each g.dienste as d, i (i)}
						<li class:frei={!d.mini}>
							<span class="dienst-rolle">{d.rolle}</span>
							<strong>{d.mini ?? 'noch frei'}</strong>
							<button
								type="button"
								class="klein"
								aria-label="{d.rolle} am {formatTag(g.start)} {d.mini ? 'ändern' : 'einteilen'}"
								onclick={() => einteilenFragen(g, i)}>{d.mini ? 'Ändern' : 'Einteilen'}</button
							>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}

{#if frage}
	<Bestaetigung
		bind:offen={frageOffen}
		titel={frage.titel}
		bestaetigenText={frage.knopf}
		gefaehrlich={frage.gefaehrlich}
		onbestaetigen={frage.aktion}
	>
		{frage.text}
	</Bestaetigung>
{/if}

{#if einteilen}
	<Bestaetigung
		bind:offen={einteilenOffen}
		titel="{einteilen.gottesdienst.dienste[einteilen.index].rolle} am {formatTag(
			einteilen.gottesdienst.start
		)}"
		bestaetigenText="Speichern"
		onbestaetigen={einteilenSpeichern}
	>
		<label class="feld">
			<span>Wer übernimmt den Dienst?</span>
			<select bind:value={auswahl}>
				<option value="">noch frei</option>
				{#each minisDerGruppe as mini (mini)}
					<option value={mini} disabled={schonEingeteilt.includes(mini)}
						>{mini}{schonEingeteilt.includes(mini) ? ' (schon eingeteilt)' : ''}</option
					>
				{/each}
			</select>
		</label>
		<p class="dialog-hinweis">Wer neu eingeteilt ist, bekommt eine Benachrichtigung.</p>
	</Bestaetigung>
{/if}

<style>
	.werkzeug {
		padding-bottom: 18px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.abschnitt {
		margin: 22px 0 10px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.plan {
		display: grid;
		gap: 12px;
	}
	@media (min-width: 760px) {
		.liste,
		.plan {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: 16px;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.leise-karte {
		background: transparent;
		border: 1.5px dashed var(--farbe-linie);
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
	}
	.datum {
		font-size: 13px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.rolle {
		font-size: 12px;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
		line-height: 1.15;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.haupt,
	.zweit {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
	}
	.haupt {
		border: none;
		background: var(--akzent);
		color: #ffffff;
	}
	.zweit {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.dienste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.dienste li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 8px;
		padding: 0 0 0 10px;
		border-radius: 12px;
		font-size: 15px;
	}
	.dienste li.frei {
		background: var(--zweit-flaeche);
	}
	.dienste li.frei strong {
		color: var(--zweit-text);
		font-style: italic;
	}
	.dienst-rolle {
		color: var(--text-leise);
	}
	.klein {
		min-height: 44px;
		min-width: 44px;
		padding: 0 12px;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.frei .klein {
		color: var(--zweit-text);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: var(--text);
		font-weight: 700;
	}
	select {
		font: inherit;
		font-weight: 400;
		min-height: 46px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 14px;
		background: var(--flaeche);
		color: var(--text);
	}
	.dialog-hinweis {
		margin: 8px 0 0;
		font-size: 14px;
	}
</style>
