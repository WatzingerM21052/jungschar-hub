<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import { abzeichenKatalog } from '#lib/demo/gruppen.ts';
	import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { abzeichenVergeben, demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';

	// Die Gruppe kommt von außen (Spez.: ein Gruppen-Umschalter pro Seite, nicht mehrere).
	// Paket 5c (Fix M-4): mit `aktion` statt `gruppe` für die Kinder einer
	// Einteilung; was jemand vergeben darf, prüft `abzeichenVergeben` selbst.
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();
	const uid = $props.id();
	// Ohne Recht „Abzeichen“ (Paket 5b Task 6): kein Vergeben, die Pässe bleiben im Stammblatt sichtbar.
	const gesperrt = $derived(glRechtFehlt('abzeichen'));
	const kinder = $derived(aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	const titel = $derived(aktion ? aktion.termin.titel : `Gruppe ${gruppe!.name}`);
	const kinderLegende = $derived(
		aktion ? `Kinder von ${aktion.termin.titel}` : `Kinder der Gruppe ${gruppe!.name}`
	);
	// Gleiche Vornamen bekommen das Nachnamen-Initial (Spez. §2).
	const namen = $derived(anzeigeNamen(kinder));
	const heute = demoStichtag(tagSchluessel(new Date()));

	let abzeichenId = $state(abzeichenKatalog[3].id);
	const abzeichen = $derived(abzeichenKatalog.find((a) => a.id === abzeichenId)!);
	const hatSchon = (kindId: string) =>
		demo.abzeichen[kindId]?.some((a) => a.id === abzeichenId) ?? false;

	// Auswahl der Kinder; wechselt das Abzeichen oder die Gruppe, beginnt sie neu.
	let auswahl = $derived.by(() => {
		void abzeichenId;
		void (aktion ? aktion.termin.id : gruppe!.id);
		return [] as string[];
	});
	const ohne = $derived(kinder.filter((k) => !hatSchon(k.id)));

	// Eingetragene Gruppenstunden dieser Gruppe, um die Anwesenden zu übernehmen.
	const stunden = $derived(
		aktion
			? aktion.termin.id in demo.anwesenheit
				? [aktion.termin]
				: []
			: demo.termine
					.filter((t) => t.gruppe === gruppe!.id && t.id in demo.anwesenheit)
					.sort((a, b) => b.start.localeCompare(a.start))
	);
	function ausStunde(terminId: string) {
		auswahl = (demo.anwesenheit[terminId] ?? []).filter((id) => !hatSchon(id));
	}

	let fragen = $state(false);
	function vergeben() {
		const neu = abzeichenVergeben(abzeichenId, auswahl, heute);
		const titel = abzeichen.titel.replace('­', '');
		melden(`„${titel}“ an ${neu} ${neu === 1 ? 'Kind' : 'Kinder'} vergeben.`);
		auswahl = [];
	}
</script>

<InfoBox>
	Abzeichen gibt es für Erlebnisse, nicht für Leistung. Gib sie allen, die dabei waren. Die Familien
	sehen sie im Abenteuer-Pass.
</InfoBox>

{#if gesperrt}
	<div class="gesperrt"><NichtFreigeschaltet /></div>
{:else}
	<section aria-labelledby="schritt-1-{uid}">
		<h2 class="abschnitt" id="schritt-1-{uid}"><span class="nr">1</span> Welches Abzeichen?</h2>
		<div class="katalog" role="radiogroup" aria-labelledby="schritt-1-{uid}">
			{#each abzeichenKatalog as a (a.id)}
				<label class="abzeichen" class:gewaehlt={abzeichenId === a.id}>
					<input type="radio" name="abzeichen-{uid}" value={a.id} bind:group={abzeichenId} />
					<span class="sticker {a.farbe}" aria-hidden="true">{a.titel}</span>
					<span class="wofuer">
						<strong>{a.titel.replace('­', '')}</strong>
						<span>{a.wofuer}</span>
					</span>
				</label>
			{/each}
		</div>
	</section>

	<section aria-labelledby="schritt-2-{uid}">
		<h2 class="abschnitt" id="schritt-2-{uid}"><span class="nr">2</span> Wer bekommt es?</h2>
		<div class="karte">
			<p class="gruppe-titel">{titel}</p>
			<div class="schnell">
				<span class="leise">Schnell auswählen:</span>
				{#each stunden as t (t.id)}
					<button type="button" class="zweit klein" onclick={() => ausStunde(t.id)}
						>Alle von {formatTag(t.start)}</button
					>
				{/each}
				<button
					type="button"
					class="zweit klein"
					disabled={ohne.length === 0}
					onclick={() => (auswahl = ohne.map((k) => k.id))}
					>{aktion ? 'Alle Kinder' : 'Ganze Gruppe'}</button
				>
			</div>
			<fieldset>
				<legend class="unsichtbar">{kinderLegende}</legend>
				<div class="kinder">
					{#each kinder as kind (kind.id)}
						{@const schon = hatSchon(kind.id)}
						<label class="kind" class:da={auswahl.includes(kind.id)} class:schon>
							<input type="checkbox" value={kind.id} bind:group={auswahl} disabled={schon} />
							{namen.get(kind.id)}{#if schon}<span class="hat"> · hat es schon</span>{/if}
						</label>
					{/each}
				</div>
			</fieldset>
			<button
				type="button"
				class="haupt"
				disabled={auswahl.length === 0}
				onclick={() => (fragen = true)}
			>
				{auswahl.length === 0
					? 'Erst Kinder auswählen'
					: `An ${auswahl.length} ${auswahl.length === 1 ? 'Kind' : 'Kinder'} vergeben`}
			</button>
		</div>
	</section>
{/if}

<Bestaetigung
	bind:offen={fragen}
	titel="Abzeichen vergeben?"
	bestaetigenText="Ja, vergeben"
	onbestaetigen={vergeben}
>
	„{abzeichen.titel.replace('­', '')}“ für {auswahl.length}
	{auswahl.length === 1 ? 'Kind' : 'Kinder'}:
	{kinder
		.filter((k) => auswahl.includes(k.id))
		.map((k) => namen.get(k.id))
		.join(', ')}. Die Familien sehen es danach im Abenteuer-Pass.
</Bestaetigung>

<style>
	.gesperrt {
		margin-top: 16px;
	}
	.abschnitt {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 24px 0 12px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.nr {
		width: 30px;
		height: 30px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--navigation);
		color: #ffffff;
		font-family: var(--schrift-text);
		font-size: 15px;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.katalog {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr));
		gap: 10px;
	}
	.abzeichen {
		position: relative;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 14px 10px 10px;
		background: var(--flaeche);
		border: 2px solid transparent;
		border-radius: 20px;
		cursor: pointer;
	}
	.abzeichen.gewaehlt {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.abzeichen input {
		position: absolute;
		opacity: 0;
		inset: 0;
		margin: 0;
		cursor: pointer;
	}
	.abzeichen:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.sticker {
		width: 62px;
		height: 62px;
		flex-shrink: 0;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		font-size: 11px;
		font-weight: 700;
		line-height: 1.1;
		padding: 6px;
		hyphens: manual;
	}
	.sticker.petrol {
		background: var(--akzent);
		color: #ffffff;
	}
	.sticker.gelb {
		background: var(--farbe-gelb);
		color: var(--text);
	}
	.sticker.rot {
		background: var(--farbe-wappen-rot);
		color: #ffffff;
	}
	.wofuer {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.wofuer span {
		font-size: 14px;
		color: var(--text-leise);
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 18px;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.gruppe-titel {
		margin: 0;
		font-weight: 700;
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.leise {
		font-size: 14px;
		color: var(--text-leise);
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.kinder {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.kind {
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
	.kind.schon {
		cursor: default;
		color: var(--text-leise);
		border-style: dashed;
	}
	.hat {
		font-weight: 400;
		font-size: 13px;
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
	button {
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	button:disabled {
		cursor: not-allowed;
		opacity: 0.55;
	}
	.haupt,
	.zweit {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
	}
	.haupt {
		align-self: flex-start;
		border: none;
		background: var(--akzent);
		color: #ffffff;
	}
	.zweit {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.klein {
		min-height: 44px;
		padding: 0 14px;
		font-size: 14px;
	}
</style>
