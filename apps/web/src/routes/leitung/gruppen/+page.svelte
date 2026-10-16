<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import { allergenName } from '#lib/allergene.ts';
	import { gruppen, ichLeitung, type JungscharGruppe } from '#lib/demo/gruppen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { anwesenheitSpeichern, demo, notfallkarteOeffnen } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	let gruppeId = $state<JungscharGruppe['id']>(ichLeitung.gruppen[0]);
	const gruppe = $derived(gruppen.find((g) => g.id === gruppeId)!);
	// Gleiche Vornamen bekommen das Nachnamen-Initial (Spez. §2).
	const namen = $derived(anzeigeNamen(gruppe.kinder));
	const eigene = $derived(ichLeitung.gruppen.includes(gruppeId));

	// Gruppenstunden bis heute, die jüngste zuerst.
	const stunden = $derived(
		demo.termine
			.filter((t) => t.gruppe === gruppeId && t.start.slice(0, 10) <= heute)
			.sort((a, b) => b.start.localeCompare(a.start))
	);
	// Vorauswahl: jüngste Stunde ohne Eintrag, sonst die jüngste. Wählbar über das Auswahlfeld.
	// Nur beim Gruppenwechsel neu berechnen, nicht nach dem Speichern (sonst springt die Ansicht weg).
	let terminId = $derived.by(() => {
		void gruppeId;
		return untrack(
			() => (stunden.find((t) => !(t.id in demo.anwesenheit)) ?? stunden[0])?.id ?? ''
		);
	});
	const termin = $derived(stunden.find((t) => t.id === terminId));
	const eingetragen = $derived(terminId in demo.anwesenheit);
	// Entwurf: wird beim Speichern übernommen, Abbrechen lässt den Stand unverändert.
	let anwesend = $derived([...(demo.anwesenheit[terminId] ?? [])]);

	let speichernOffen = $state(false);

	function speichern() {
		if (!termin) return;
		anwesenheitSpeichern(terminId, anwesend);
		melden(`Anwesenheit für ${formatTag(termin.start)} gespeichert.`);
	}

	// Geöffnete Notfallkarten (jeder Blick wird protokolliert).
	let offeneKarten = $state<string[]>([]);
	function karteUmschalten(kindId: string) {
		if (offeneKarten.includes(kindId)) {
			offeneKarten = offeneKarten.filter((k) => k !== kindId);
			return;
		}
		notfallkarteOeffnen(kindId);
		offeneKarten = [...offeneKarten, kindId];
	}
</script>

<svelte:head><title>Gruppen · Leitung · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	ueber="Leitungsraum"
	titel="Gruppen"
	untertitel="Teilnehmende, Anwesenheit und Notfallkarten."
/>

<div class="werkzeug">
	<Umschalter
		bezeichnung="Gruppe"
		optionen={gruppen.map((g) => ({ id: g.id, label: `Gruppe ${g.name}` }))}
		bind:wert={gruppeId}
	/>
</div>

<section class="karte steckbrief" aria-labelledby="steckbrief-titel">
	<div class="kopfzeile">
		<h2 id="steckbrief-titel">Gruppe {gruppe.name}</h2>
		{#if eigene}<span class="marke">Deine Gruppe</span>{/if}
	</div>
	<dl>
		<div>
			<dt>Alter</dt>
			<dd>{gruppe.alter}</dd>
		</div>
		<div>
			<dt>Treffen</dt>
			<dd>{gruppe.treffen}</dd>
		</div>
		<div>
			<dt>Leitung</dt>
			<dd>{gruppe.leitung.join(', ')}</dd>
		</div>
		<div>
			<dt>Kinder</dt>
			<dd>{gruppe.kinder.length}</dd>
		</div>
	</dl>
</section>

{#if !eigene}
	<div class="abstand">
		<InfoBox titel="Nur für die Leitung dieser Gruppe">
			Teilnehmerliste, Anwesenheit und Notfallkarten der Gruppe {gruppe.name} sehen nur
			{gruppe.leitung.join(' und ')}. So sieht jede*r nur, was für die eigene Gruppe nötig ist.
		</InfoBox>
	</div>
{:else}
	<div class="spalten">
		<section aria-labelledby="anwesenheit-titel">
			<h2 class="abschnitt" id="anwesenheit-titel">Anwesenheit</h2>
			{#if stunden.length === 0}
				<Leer
					titel="Noch keine Gruppenstunde"
					text="Nach der ersten Stunde kannst du hier abhaken."
				/>
			{:else}
				<div class="karte">
					<label class="feld">
						<span>Gruppenstunde</span>
						<select bind:value={terminId}>
							{#each stunden as t (t.id)}
								<option value={t.id}
									>{formatTag(t.start)}, {formatUhrzeit(t.start)} · {t.titel}{t.id in
									demo.anwesenheit
										? ''
										: ' (offen)'}</option
								>
							{/each}
						</select>
					</label>

					<fieldset>
						<legend>
							Wer war da?
							<span class="zaehler">{anwesend.length} von {gruppe.kinder.length}</span>
						</legend>
						<div class="kinder">
							{#each gruppe.kinder as kind (kind.id)}
								<label class="kind" class:da={anwesend.includes(kind.id)}>
									<input type="checkbox" value={kind.id} bind:group={anwesend} />
									{namen.get(kind.id)}
								</label>
							{/each}
						</div>
					</fieldset>

					<div class="knoepfe">
						<button
							type="button"
							class="zweit"
							onclick={() => (anwesend = gruppe.kinder.map((k) => k.id))}>Alle da</button
						>
						<button type="button" class="haupt" onclick={() => (speichernOffen = true)}
							>{eingetragen ? 'Änderung speichern' : 'Anwesenheit speichern'}</button
						>
					</div>
					<p class="leise" role="status">
						{eingetragen
							? 'Für diese Stunde ist die Anwesenheit eingetragen.'
							: 'Noch nicht eingetragen.'}
					</p>
				</div>
			{/if}
		</section>

		<section aria-labelledby="notfall-titel">
			<h2 class="abschnitt" id="notfall-titel">Notfallkarten</h2>
			<InfoBox art="achtung">
				Nur für Notfälle und die Planung von Jause und Ausflügen. Jeder Blick auf eine Karte wird
				protokolliert. In der Testversion sind alle Angaben erfunden.
			</InfoBox>
			<ul class="karten">
				{#each gruppe.kinder as kind (kind.id)}
					{@const offen = offeneKarten.includes(kind.id)}
					<li class="notfall" class:offen>
						<button
							type="button"
							class="notfall-knopf"
							aria-expanded={offen}
							aria-controls="karte-{kind.id}"
							onclick={() => karteUmschalten(kind.id)}
						>
							<span>{namen.get(kind.id)}</span>
							<span class="aktion">{offen ? 'Schließen' : 'Notfallkarte'}</span>
						</button>
						{#if offen}
							<dl class="notfall-inhalt" id="karte-{kind.id}">
								<div>
									<dt>Notfallkontakt</dt>
									<dd>{kind.notfall.kontakt}</dd>
								</div>
								<div>
									<dt>Telefon</dt>
									<dd>{kind.notfall.telefon} <span class="leise">(Testnummer)</span></dd>
								</div>
								<div>
									<dt>Allergien</dt>
									<dd>
										{kind.notfall.allergene.length
											? kind.notfall.allergene.map(allergenName).join(', ')
											: 'keine angegeben'}
									</dd>
								</div>
								{#if kind.notfall.hinweis}
									<div>
										<dt>Hinweis</dt>
										<dd>{kind.notfall.hinweis}</dd>
									</div>
								{/if}
							</dl>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	</div>
{/if}

{#if termin}
	<Bestaetigung
		bind:offen={speichernOffen}
		titel="Anwesenheit speichern?"
		bestaetigenText="Speichern"
		onbestaetigen={speichern}
	>
		{termin.titel} am {formatTag(termin.start)}: {anwesend.length} von {gruppe.kinder.length} Kindern
		waren da.
	</Bestaetigung>
{/if}

<style>
	.werkzeug {
		padding-bottom: 18px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.kopfzeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.marke {
		font-size: 12px;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.steckbrief dl {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: 12px;
	}
	dt {
		font-size: 12px;
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 2px 0 0;
	}
	.abstand {
		margin-top: 16px;
	}
	.spalten {
		display: grid;
		gap: 8px;
	}
	/* Grid-Kinder dürfen schmaler werden als ihr Inhalt (lange Auswahlfelder). */
	.spalten > section {
		min-width: 0;
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 24px;
			align-items: start;
		}
	}
	.abschnitt {
		margin: 22px 0 10px;
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-weight: 700;
		font-size: 14px;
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
		width: 100%;
		min-width: 0;
		text-overflow: ellipsis;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
	}
	legend {
		display: flex;
		gap: 8px;
		align-items: baseline;
		font-weight: 700;
		font-size: 14px;
		padding: 0 0 8px;
	}
	.zaehler {
		font-weight: 400;
		color: var(--text-leise);
	}
	.kinder {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.kind {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 16px 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		font-weight: 700;
		cursor: pointer;
	}
	.kind.da {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.kind input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.kind:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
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
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.karten {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.notfall {
		background: var(--flaeche);
		border-radius: 18px;
		overflow: hidden;
	}
	.notfall.offen {
		box-shadow: inset 0 0 0 2px var(--farbe-warnung);
	}
	.notfall-knopf {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 52px;
		padding: 0 16px;
		border: none;
		background: none;
		color: var(--text);
		text-align: left;
	}
	.aktion {
		font-size: 14px;
		color: var(--farbe-warnung);
	}
	.notfall-inhalt {
		margin: 0;
		padding: 0 16px 16px;
		display: grid;
		gap: 10px;
	}
</style>
