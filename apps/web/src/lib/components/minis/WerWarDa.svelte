<script lang="ts">
	import { miniName } from '#lib/minis/namen.ts';
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KlappPfeil from '#lib/components/KlappPfeil.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import { formatTag } from '#lib/format.ts';

	/*
	 * Dialog „Wer war da?“ (Rework P9f1, Spez. §1): je Mini eine Kachel als
	 * Schalter (`aria-pressed`), „da“ grün mit Haken und Wort, „nicht da“
	 * neutral mit Wort (Farbe + Icon + Wort). Am Anfang ist niemand gewählt,
	 * außer eine bestehende Erfassung wird geladen. Kein `transform`, Kacheln
	 * mindestens 44 px. Gestaltet wie das Auswahlraster im Designbild §5.4.
	 *
	 * „Jemand anderer war auch da“ gibt es nur, wenn `weitere` gesetzt ist
	 * (Leitung). Der Obermini sieht nur die Minis seines Gottesdienstes.
	 * Leere Auswahl fragt einmal nach („Wirklich niemand da?“). Der Zähler
	 * steht in der Fußzeile, ohne Live-Region.
	 *
	 * Der Aufrufer legt die Komponente je Öffnen neu an (`{#key}`); die
	 * Startwerte kommen nur beim Anlegen aus den Props.
	 */
	let {
		offen = $bindable(false),
		start,
		untertitel,
		eingeteilt,
		weitere = [],
		bestehend,
		namen,
		absenden,
		onspeichern
	}: {
		offen?: boolean;
		/** Beginn des Gottesdienstes (für den Titel). */
		start: string;
		/** z. B. „9:30 · Pfarrgottesdienst“ */
		untertitel?: string;
		/** Die Kacheln: wer laut Plan dient. */
		eingeteilt: readonly string[];
		/** Nur Leitung: alle übrigen Minis für „Jemand anderer war auch da“. */
		weitere?: readonly string[];
		/** Eine bestehende Erfassung (nur Leitung, zum Korrigieren). */
		bestehend?: readonly string[];
		namen: ReadonlyMap<string, string>;
		/** Im echten Konto wartet der Dialog damit auf den Server. */
		absenden?: (da: string[]) => Promise<string | undefined>;
		/** `da` in Kachel-Reihenfolge, `gesamt` = Zahl der Kacheln. */
		onspeichern: (da: string[], gesamt: number) => void;
	} = $props();

	const uid = $props.id();
	const name = (id: string) => miniName(namen, id);

	const anfang = untrack(() => ({
		gewaehlt: [...(bestehend ?? [])],
		zusatz: (bestehend ?? []).filter((id) => !eingeteilt.includes(id))
	}));
	let gewaehlt = $state<string[]>(anfang.gewaehlt);
	let zusatz = $state<string[]>(anfang.zusatz);
	let andereAuf = $state(false);
	let suche = $state('');
	let nachfrage = $state(false);

	const kacheln = $derived([...eingeteilt, ...zusatz.filter((id) => !eingeteilt.includes(id))]);
	const anzahlDa = $derived(kacheln.filter((id) => gewaehlt.includes(id)).length);
	const uebrige = $derived(
		[...weitere]
			.filter((id) => !kacheln.includes(id))
			.sort((a, b) => name(a).localeCompare(name(b), 'de'))
	);
	const SUCHE_AB = 12;
	const treffer = $derived(
		uebrige.length >= SUCHE_AB && suche.trim()
			? uebrige.filter((id) => name(id).toLowerCase().includes(suche.trim().toLowerCase()))
			: uebrige
	);

	function umschalten(id: string) {
		gewaehlt = gewaehlt.includes(id) ? gewaehlt.filter((x) => x !== id) : [...gewaehlt, id];
		nachfrage = false;
	}
	function alleDa() {
		gewaehlt = [...new Set([...gewaehlt, ...eingeteilt])];
		nachfrage = false;
	}
	function dazu(id: string) {
		zusatz = [...zusatz, id];
		gewaehlt = [...gewaehlt, id];
		nachfrage = false;
	}

	// Leere Auswahl: erst nachfragen, beim zweiten Mal speichern.
	function pruefen(): boolean {
		if (anzahlDa === 0 && !nachfrage) {
			nachfrage = true;
			return false;
		}
		return true;
	}
	const auswahl = () => kacheln.filter((id) => gewaehlt.includes(id));
	// Svelte kürzt Leerraum am Rand von Elementen: Texte mit Leerzeichen als Ausdruck.
	const ZAEHLER_TRENNER = ' von ';
	const KOMMA = ', ';
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="anwesenheit"
	titel="Wer war da? · {formatTag(start)}"
	groesse="mittel"
	icon="list-checks"
	bestaetigenText={nachfrage ? 'Ja, niemand da' : 'Speichern'}
	{pruefen}
	absenden={absenden && (() => absenden(auswahl()))}
	onbestaetigen={() => onspeichern(auswahl(), kacheln.length)}
>
	<div class="werwarda">
		{#if untertitel}<p class="leise">{untertitel}</p>{/if}
		{#if kacheln.length}
			<div class="schnell">
				<Knopf onclick={alleDa}>Alle da</Knopf>
			</div>
			<ul class="kacheln" aria-label="Minis">
				{#each kacheln as id (id)}
					{@const da = gewaehlt.includes(id)}
					<li>
						<button
							type="button"
							class="kachel"
							class:da
							aria-pressed={da}
							aria-label="{name(id)}{KOMMA}{da ? 'da' : 'nicht da'}"
							onclick={() => umschalten(id)}
						>
							<MarkenKreis
								zeichen={(Array.from(name(id).trim())[0] ?? '').toUpperCase()}
								farbe={da ? 'var(--erfolg)' : 'var(--text-leise)'}
								groesse={32}
								aria-hidden="true"
							/>
							<span class="name">{name(id)}</span>
							<span class="wort"
								>{#if da}<Icon name="check" groesse={14} />{/if}{da ? 'da' : 'nicht da'}</span
							>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leise">Für diesen Gottesdienst ist niemand eingeteilt.</p>
		{/if}

		{#if weitere.length}
			<div class="andere">
				<button
					type="button"
					class="aufklapper"
					aria-expanded={andereAuf}
					aria-controls="andere-{uid}"
					onclick={() => (andereAuf = !andereAuf)}
				>
					Jemand anderer war auch da
					<KlappPfeil offen={andereAuf} groesse={18} />
				</button>
				{#if andereAuf}
					<div id="andere-{uid}" class="andere-liste">
						{#if uebrige.length >= SUCHE_AB}
							<label class="suche">
								<span>Mini suchen</span>
								<input type="search" bind:value={suche} autocomplete="off" />
							</label>
						{/if}
						<ul>
							{#each treffer as id (id)}
								<li>
									<button
										type="button"
										class="dazu"
										aria-label="{name(id)} war auch da"
										onclick={() => dazu(id)}><Icon name="user" groesse={16} />{name(id)}</button
									>
								</li>
							{:else}
								<li class="leise">Niemand gefunden.</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
		{/if}

		{#if nachfrage}
			<InfoBox art="fehlt" titel="Wirklich niemand da?"
				>Dann zählt dieser Gottesdienst für niemanden. Zum Speichern noch einmal tippen.</InfoBox
			>
		{/if}
	</div>

	{#snippet fuss()}
		<p class="zaehler">
			<strong>{anzahlDa}</strong>{ZAEHLER_TRENNER}{kacheln.length} da
		</p>
	{/snippet}
</Bestaetigung>

<style>
	.werwarda {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/* Drei Spalten am Handy, mehr, wenn Platz ist (Designbild §5.4). */
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		gap: var(--abstand-2);
	}
	@media (max-width: 599px) {
		.kacheln {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.kachel {
		width: 100%;
		min-height: 88px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		padding: var(--abstand-2) var(--abstand-1);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.kachel:hover {
		border-color: var(--akzent);
	}
	.kachel.da {
		background: var(--erfolg-flaeche);
		border-color: var(--erfolg);
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
		text-align: center;
		line-height: 1.25;
	}
	.wort {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	.da .wort {
		color: var(--erfolg);
	}
	.aufklapper {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0;
		border: none;
		background: none;
		color: var(--akzent-dunkel);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.andere-liste {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.andere-liste ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.dazu {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.dazu:hover {
		border-color: var(--akzent);
	}
	.suche {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
	}
	.suche input {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.zaehler {
		margin: 0;
		color: var(--text);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
</style>
