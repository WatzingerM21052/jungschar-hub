<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		gewandAnlegen,
		gewandAusmustern,
		gewandBearbeiten,
		gewandLoeschen,
		gewandZuordnen,
		gewandZurueckholen,
		sakristeiJetzt
	} from '#lib/demo/minisSakristei.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import {
		GEWAND_MAX_ZEICHEN,
		GEWAND_VORSCHLAEGE,
		gewandFehler,
		gewandNormal
	} from '#lib/minis/gewand.ts';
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
	 * Größe, Zustand und wer es trägt. Ändern und Neu öffnen einen eigenen
	 * Dialog darüber (Wunsch 28.11.: in der Liste war es unübersichtlich). Dort
	 * auch „Ausmustern“ (alt/kaputt, steht unten und lässt sich zurückholen)
	 * und „Löschen“ für versehentlich Angelegtes. Die Rückmeldung steht über
	 * der Liste, mit Rückgängig – eine Meldung wäre hinter dem Dialog nicht
	 * erreichbar (Fix-Runde W4).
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

	/* Bearbeiten-Dialog */
	let formOffen = $state(false);
	/** Gewand in Bearbeitung, `null` = neues. */
	let bearbeitet = $state<Gewand | null>(null);
	let nummer = $state('');
	let groesse = $state('');
	let zustand = $state<GewandZustand>('gut');
	let traeger = $state('');
	let fehler = $state('');
	let loeschenFragen = $state(false);

	/**
	 * Rückmeldung über der Liste. Speichern: kurzer Haken; Ausmustern/Löschen:
	 * ruhig, ohne Haken, mit Rückgängig (Entscheidung 28.11. Nr. 8).
	 */
	type Hinweis = { text: string; art: 'gespeichert' | 'weg'; umkehr?: () => void };
	let hinweis = $state<Hinweis | null>(null);
	/** Zuletzt gespeicherte Zeile, kurz hervorgehoben. */
	let zuletzt = $state<string | null>(null);

	function oeffnen(g: Gewand | null) {
		bearbeitet = g;
		nummer = String(g?.nummer ?? naechsteNummer(alle));
		groesse = g?.groesse ?? '';
		zustand = g?.zustand ?? 'gut';
		traeger = g?.miniId ?? '';
		fehler = '';
		loeschenFragen = false;
		formOffen = true;
	}

	function pruefen(): boolean {
		fehler = nummerFehler(alle, Number(nummer), bearbeitet?.id) ?? gewandFehler(groesse) ?? '';
		return !fehler;
	}

	function speichern() {
		const eingabe = { nummer: Number(nummer), groesse, zustand };
		let id = bearbeitet?.id;
		if (!bearbeitet) {
			const neu = gewandAnlegen(eingabe);
			if (!neu) return;
			id = neu.id;
		} else {
			gewandBearbeiten(bearbeitet.id, eingabe);
		}
		if (id) {
			const vorher = alle.find((g) => g.id === id)?.miniId ?? '';
			if (vorher !== traeger) gewandZuordnen(id, traeger || null);
		}
		zuletzt = id ?? null;
		// Wunsch 30.11.: Die Gewandgröße des Trägers folgt dem Gewand (im Zustand).
		const wer = traeger ? minis.find((m) => m.id === traeger)?.name : undefined;
		const basis = bearbeitet
			? `Nr. ${eingabe.nummer} gespeichert.`
			: `Nr. ${eingabe.nummer} angelegt.`;
		hinweis = {
			text: wer ? `${basis} Gewandgröße von ${wer} ist jetzt ${gewandNormal(groesse)}.` : basis,
			art: 'gespeichert'
		};
	}

	function ausmustern(g: Gewand) {
		const umkehr = gewandAusmustern(g.id);
		formOffen = false;
		zuletzt = null;
		if (umkehr) hinweis = { text: `Nr. ${g.nummer} ist ausgemustert.`, art: 'weg', umkehr };
	}

	function loeschen(g: Gewand) {
		const r = gewandLoeschen(g.id);
		formOffen = false;
		zuletzt = null;
		if (r) hinweis = { text: `Nr. ${g.nummer} gelöscht.`, art: 'weg', umkehr: r.umkehr };
	}

	function zurueckholen(g: Gewand) {
		const umkehr = gewandZurueckholen(g.id);
		if (umkehr)
			hinweis = { text: `Nr. ${g.nummer} ist wieder im Bestand.`, art: 'gespeichert', umkehr };
	}

	function rueckgaengig() {
		hinweis?.umkehr?.();
		hinweis = null;
		zuletzt = null;
	}
</script>

<Bestaetigung
	bind:offen
	titel="Sakristei"
	groesse="gross"
	icon="shirt"
	erklaerung="Alle Gewänder mit Nummer, Größe und Zustand, und wer welches gerade trägt."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => (hinweis = null)}
	onschliessen={() => (hinweis = null)}
>
	<ul class="ueberblick" aria-label="Bestand je Größe">
		{#each ueberblick as z (z.groesse)}
			<li class:leer={z.frei === 0}>
				<b>{z.groesse}</b>
				<span class="frei">{z.frei === 0 ? 'keins' : z.frei} von {z.gesamt} frei</span>
			</li>
		{/each}
	</ul>

	<div class="kopfzeile">
		<Knopf id="sk-{uid}-neu" onclick={() => oeffnen(null)}
			><Icon name="plus" groesse={16} /> Neues Gewand</Knopf
		>
		<p class="hinweis" role="status">
			{#if hinweis}
				{#key hinweis}
					<span class="hinweis-text hinweis-{hinweis.art}">
						{#if hinweis.art === 'gespeichert'}<span class="haken" aria-hidden="true"
								><Icon name="check" groesse={16} /></span
							>{/if}{hinweis.text}
					</span>
				{/key}
				{#if hinweis.umkehr}
					<button type="button" class="rueck" onclick={rueckgaengig}>Rückgängig</button>
				{/if}
			{/if}
		</p>
	</div>

	<ul class="liste" aria-label="Gewänder">
		{#each bestand as g (g.id)}
			{@const wer = nameVon(g.miniId)}
			<li class:zuletzt={zuletzt === g.id}>
				<b class="nr">Nr. {g.nummer}</b>
				<span class="gr">{g.groesse}</span>
				<span class="zustand zustand-{g.zustand}">{zustandText(g.zustand)}</span>
				<span class="wer" class:frei={!wer && g.zustand !== 'reparieren'}
					>{wer ?? (g.zustand === 'reparieren' ? 'nicht ausgeben' : 'frei')}</span
				>
				<Knopf variante="leise" aria-label="Nr. {g.nummer} bearbeiten" onclick={() => oeffnen(g)}
					><Icon name="pencil" groesse={16} /> Ändern</Knopf
				>
			</li>
		{/each}
	</ul>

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
							onclick={() => zurueckholen(g)}>Zurückholen</Knopf
						>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={formOffen}
	titel={bearbeitet ? `Nr. ${bearbeitet.nummer} ändern` : 'Neues Gewand'}
	groesse="mittel"
	icon="shirt"
	bestaetigenText={bearbeitet ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
	fokusZiel={() => document.getElementById(`sk-${uid}-neu`)}
>
	<div class="felder">
		<Feld id="sk-{uid}-nr" label="Nummer" pflicht>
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
		<Feld id="sk-{uid}-gr" label="Größe" pflicht>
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
		<Feld id="sk-{uid}-zu" label="Zustand" pflicht>
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={zustand}
					optionen={GEWAND_ZUSTAENDE.map((z) => ({ wert: z.wert, text: z.text }))}
					onwahl={(w) => (zustand = w as typeof zustand)}
				/>
			{/snippet}
		</Feld>
		<Feld id="sk-{uid}-mi" label="Trägt" pflicht>
			{#snippet children(a)}
				<Klappwahl
					{...a}
					art="feld"
					wert={traeger}
					optionen={[
						{ wert: '', text: 'niemand (frei)' },
						...minis.map((m) => ({ wert: m.id, text: m.name }))
					]}
					onwahl={(w) => (traeger = w)}
				/>
			{/snippet}
		</Feld>
	</div>
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}

	{#if bearbeitet}
		{@const g = bearbeitet}
		<div class="weg">
			{#if loeschenFragen}
				<p class="frage">
					Nr. {g.nummer} ganz löschen? Das ist für aus Versehen angelegte Gewänder gedacht.
				</p>
				<div class="weg-knoepfe">
					<Knopf variante="gefahr" onclick={() => loeschen(g)}>Ja, löschen</Knopf>
					<Knopf variante="leise" onclick={() => (loeschenFragen = false)}>Nein</Knopf>
				</div>
			{:else}
				<p class="weg-titel">Gewand nicht mehr gebraucht?</p>
				<div class="weg-knoepfe">
					<Knopf variante="neben" onclick={() => ausmustern(g)}>Ausmustern</Knopf>
					<Knopf variante="leise" onclick={() => (loeschenFragen = true)}>Löschen …</Knopf>
				</div>
				<p class="weg-hilfe">
					Ausmustern: alt oder kaputt, bleibt unten aufgehoben. Löschen: aus Versehen angelegt.
				</p>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	.kopfzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-4);
		margin-bottom: var(--abstand-2);
	}
	.hinweis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-height: 44px;
		margin: 0;
		font-size: var(--text-klein);
	}
	.hinweis-text {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	/* Speichern: kurzer Haken, der sich zeichnet. */
	.hinweis-gespeichert {
		color: var(--erfolg);
		font-weight: 600;
	}
	.haken {
		display: inline-flex;
		animation: haken-ein 0.35s ease-out;
	}
	@keyframes haken-ein {
		from {
			opacity: 0;
			clip-path: inset(0 100% 0 0);
		}
		to {
			opacity: 1;
			clip-path: inset(0 0 0 0);
		}
	}
	/* Ausmustern/Löschen: ruhig einblenden, ohne Haken. */
	.hinweis-weg {
		color: var(--text-leise);
		animation: ruhig-ein 0.4s ease-out;
	}
	@keyframes ruhig-ein {
		from {
			opacity: 0;
		}
	}
	.rueck {
		min-height: 44px;
		padding: 0 var(--abstand-1);
		border: 0;
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	.liste li.zuletzt {
		background: color-mix(in srgb, var(--erfolg) 8%, transparent);
		animation: zeile-aus 2.5s ease-out forwards;
	}
	@keyframes zeile-aus {
		70% {
			background: color-mix(in srgb, var(--erfolg) 8%, transparent);
		}
		to {
			background: transparent;
		}
	}
	.weg {
		margin-top: var(--abstand-5);
		padding-top: var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
	}
	.weg-titel,
	.frage {
		margin: 0 0 var(--abstand-2);
		font-weight: 600;
	}
	.weg-knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.weg-hilfe {
		margin: var(--abstand-2) 0 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	@media (prefers-reduced-motion: reduce) {
		.haken,
		.hinweis-weg,
		.liste li.zuletzt {
			animation: none;
		}
	}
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
