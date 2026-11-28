<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		gewandAnlegen,
		gewandAusmustern,
		gewandBearbeiten,
		gewandZuordnen,
		gewandZurueckholen,
		sakristeiJetzt
	} from '#lib/demo/minisSakristei.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { GEWAND_MAX_ZEICHEN, GEWAND_VORSCHLAEGE, gewandFehler } from '#lib/minis/gewand.ts';
	import {
		bestandNachGroesse,
		GEWAND_ZUSTAENDE,
		imBestand,
		naechsteNummer,
		nummerFehler,
		type Gewand,
		type GewandZustand
	} from '#lib/minis/sakristei.ts';

	/*
	 * Sakristei-Bestand (Entscheidung 28.11., Issue #146): oben je Größe, wie
	 * viele es gibt und wie viele frei sind; darunter jedes Gewand mit Nummer,
	 * Größe, Zustand und wer es trägt. Bearbeitet wird in der Zeile, wie bei
	 * „Gewandgröße fehlt“: Eine Meldung mit Rückgängig wäre hinter dem Dialog
	 * nicht erreichbar (Fix-Runde W4). Ausmustern statt Löschen: Ausgemusterte
	 * stehen aufklappbar unten und lassen sich zurückholen.
	 */
	let {
		offen = $bindable(false),
		minis
	}: {
		offen?: boolean;
		/** Aktive Minis zum Zuordnen, nach Name. */
		minis: readonly { id: string; name: string }[];
	} = $props();

	const uid = $props.id();
	const alle = $derived(sakristeiJetzt());
	const bestand = $derived(imBestand(alle));
	const ausgemustert = $derived(
		alle.filter((g) => g.ausgemustert).sort((a, b) => a.nummer - b.nummer)
	);
	const ueberblick = $derived(bestandNachGroesse(alle));
	const nameVon = (id: string | undefined) =>
		id === undefined ? undefined : (minis.find((m) => m.id === id)?.name ?? 'Ehemalige:r');
	const zustandText = (z: GewandZustand) => GEWAND_ZUSTAENDE.find((x) => x.wert === z)!.text;

	/** In Bearbeitung: Gewand-ID oder „neu“. */
	let bearbeitet = $state<string | null>(null);
	let nummer = $state('');
	let groesse = $state('');
	let zustand = $state<GewandZustand>('gut');
	let traeger = $state('');
	let fehler = $state('');
	/** Zuletzt geänderte Zeile, für die leise Bestätigung „Gespeichert“. */
	let gespeichert = $state<string | null>(null);

	function oeffnen(g: Gewand | null) {
		bearbeitet = g?.id ?? 'neu';
		nummer = String(g?.nummer ?? naechsteNummer(alle));
		groesse = g?.groesse ?? '';
		zustand = g?.zustand ?? 'gut';
		traeger = g?.miniId ?? '';
		fehler = '';
	}

	function speichern() {
		const nr = Number(nummer);
		const ausser = bearbeitet === 'neu' ? undefined : (bearbeitet ?? undefined);
		fehler = nummerFehler(alle, nr, ausser) ?? gewandFehler(groesse) ?? '';
		if (fehler) return;
		const eingabe = { nummer: nr, groesse, zustand };
		let id = bearbeitet;
		if (bearbeitet === 'neu') {
			const neu = gewandAnlegen(eingabe);
			if (!neu) return void (fehler = 'Das war nicht möglich.');
			id = neu.id;
		} else if (bearbeitet) {
			gewandBearbeiten(bearbeitet, eingabe);
		}
		if (id) {
			const vorher = alle.find((g) => g.id === id)?.miniId ?? '';
			if (vorher !== traeger) gewandZuordnen(id, traeger || null);
		}
		gespeichert = id;
		bearbeitet = null;
	}

	function ausmustern(id: string) {
		gewandAusmustern(id);
		bearbeitet = null;
		gespeichert = null;
	}
</script>

{#snippet formular(g: Gewand | null)}
	{@const fid = `sk-${uid}-${g?.id ?? 'neu'}`}
	<li class="bearbeiten">
		<div class="felder">
			<Feld id="{fid}-nr" label="Nummer" pflicht>
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						inputmode="numeric"
						min="1"
						max="999"
						bind:value={nummer}
						oninput={() => (fehler = '')}
					/>
				{/snippet}
			</Feld>
			<Feld id="{fid}-gr" label="Größe" pflicht>
				{#snippet children(a)}
					<Auswahlfeld
						{...a}
						vorschlaege={GEWAND_VORSCHLAEGE}
						listeName="Gewandgrößen"
						maxlength={GEWAND_MAX_ZEICHEN}
						placeholder="z. B. 140"
						bind:wert={groesse}
						oneingabe={() => (fehler = '')}
					/>
				{/snippet}
			</Feld>
			<Feld id="{fid}-zu" label="Zustand" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={zustand}>
						{#each GEWAND_ZUSTAENDE as z (z.wert)}<option value={z.wert}>{z.text}</option>{/each}
					</select>
				{/snippet}
			</Feld>
			<Feld id="{fid}-mi" label="Trägt" pflicht>
				{#snippet children(a)}
					<select {...a} bind:value={traeger}>
						<option value="">niemand (frei)</option>
						{#each minis as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
					</select>
				{/snippet}
			</Feld>
		</div>
		{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
		<div class="knoepfe">
			<Knopf variante="haupt" onclick={speichern}>Speichern</Knopf>
			<Knopf variante="leise" onclick={() => (bearbeitet = null)}>Abbrechen</Knopf>
			{#if g}
				<Knopf
					variante="leise"
					aria-label="Nr. {g.nummer} ausmustern"
					onclick={() => ausmustern(g.id)}>Ausmustern</Knopf
				>
			{/if}
		</div>
	</li>
{/snippet}

<Bestaetigung
	bind:offen
	titel="Sakristei"
	groesse="gross"
	icon="shirt"
	erklaerung="Alle Gewänder mit Nummer, Größe und Zustand, und wer welches gerade trägt."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
	onschliessen={() => (bearbeitet = null)}
>
	<ul class="ueberblick" aria-label="Bestand je Größe">
		{#each ueberblick as z (z.groesse)}
			<li class:leer={z.frei === 0}>
				<b>{z.groesse}</b>
				<span class="frei">{z.frei === 0 ? 'keins' : z.frei} von {z.gesamt} frei</span>
			</li>
		{/each}
	</ul>

	<ul class="liste" aria-label="Gewänder">
		{#each bestand as g (g.id)}
			{#if bearbeitet === g.id}
				{@render formular(g)}
			{:else}
				{@const wer = nameVon(g.miniId)}
				<li>
					<b class="nr">Nr. {g.nummer}</b>
					<span class="gr">{g.groesse}</span>
					<span class="zustand zustand-{g.zustand}">{zustandText(g.zustand)}</span>
					<span class="wer" class:frei={!wer && g.zustand !== 'reparieren'}
						>{wer ??
							(g.zustand === 'reparieren' ? 'nicht ausgeben' : 'frei')}{#if gespeichert === g.id}
							<span class="ok" role="status"><Icon name="check" groesse={14} /> gespeichert</span
							>{/if}</span
					>
					<Knopf
						variante="leise"
						aria-label="Nr. {g.nummer} bearbeiten"
						disabled={bearbeitet !== null}
						onclick={() => oeffnen(g)}><Icon name="pencil" groesse={16} /> Ändern</Knopf
					>
				</li>
			{/if}
		{/each}
		{#if bearbeitet === 'neu'}{@render formular(null)}{/if}
	</ul>
	{#if bearbeitet === null}
		<Knopf onclick={() => oeffnen(null)}><Icon name="plus" groesse={16} /> Neues Gewand</Knopf>
	{/if}

	{#if ausgemustert.length}
		<details class="archiv">
			<summary>Ausgemustert ({ausgemustert.length})</summary>
			<ul class="liste">
				{#each ausgemustert as g (g.id)}
					<li>
						<b class="nr">Nr. {g.nummer}</b>
						<span class="gr">{g.groesse}</span>
						<span class="wer">seit {formatTag(g.ausgemustert!)}</span>
						<Knopf
							variante="leise"
							aria-label="Nr. {g.nummer} zurückholen"
							onclick={() => gewandZurueckholen(g.id)}>Zurückholen</Knopf
						>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</Bestaetigung>

<style>
	.ueberblick {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
		padding: 0;
		list-style: none;
	}
	.ueberblick li {
		display: inline-flex;
		align-items: baseline;
		gap: var(--abstand-1);
		padding: var(--abstand-1) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: 999px;
		font-size: var(--text-klein);
	}
	.ueberblick .frei {
		color: var(--erfolg);
		font-weight: 600;
	}
	.ueberblick li.leer .frei {
		color: var(--text-leise);
		font-weight: 400;
	}
	.liste {
		display: grid;
		margin: 0 0 var(--abstand-3);
		padding: 0;
		list-style: none;
	}
	.liste li {
		display: grid;
		grid-template-columns: 4.5em 4em minmax(0, 1fr) minmax(0, 1.2fr) auto;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li:first-child {
		border-top: none;
	}
	.ok {
		display: inline-flex;
		margin-left: var(--abstand-2);
		font-weight: 400;
		align-items: center;
		gap: var(--abstand-1);
		color: var(--erfolg);
		font-size: var(--text-klein);
	}
	.wer.frei {
		color: var(--erfolg);
		font-weight: 600;
	}
	.zustand {
		font-size: var(--text-klein);
	}
	.zustand-abgenutzt {
		color: var(--text-leise);
	}
	.zustand-reparieren {
		color: var(--warnung);
		font-weight: 600;
	}
	.liste li.bearbeiten {
		display: block;
		padding: var(--abstand-3) 0;
	}
	.felder {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-3);
	}
	@media (max-width: 479.98px) {
		.felder {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	.fehler {
		margin: var(--abstand-2) 0 0;
		color: var(--warnung);
		font-weight: 600;
		font-size: var(--text-klein);
	}
	.archiv summary {
		min-height: 44px;
		display: flex;
		align-items: center;
		cursor: pointer;
		font-weight: 600;
	}
	@media (max-width: 559.98px) {
		.liste li {
			grid-template-columns: auto auto minmax(0, 1fr) auto;
		}
		.liste .wer {
			grid-column: 1 / 4;
			grid-row: 2;
		}
		.liste .zustand {
			grid-column: 3;
		}
	}
</style>
