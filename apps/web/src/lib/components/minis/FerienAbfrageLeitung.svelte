<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KlappPfeil from '#lib/components/KlappPfeil.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { AbfrageStand } from '#lib/demo/minisFerien.svelte.ts';
	import { tagPlus } from '#lib/minis/dienstwochen.ts';
	import { und } from '#lib/minis/dran.ts';
	import {
		abfrageStandText,
		ferienWocheText,
		fristFehler,
		fristVorschlag,
		tagPunkt,
		type FerienAbfrage,
		type FerienWoche
	} from '#lib/minis/ferien.ts';

	/*
	 * Ferien-Abfrage der Leitung im Reiter „Neuer Plan“ (Rework P9f2b, Spez.
	 * §2.2). Ohne laufende Abfrage: wie viele Ferienwochen im nächsten Plan
	 * liegen und „Familien nach Ferien fragen“ (Dialog groß: links die Wochen,
	 * rechts die Frist). Läuft eine: Frist, Stand je Familie, wer noch offen
	 * ist, „Erinnern“ (ErfolgKnopf, einmal am Tag) und „Abfrage beenden“ mit
	 * Rückfrage. Ohne Wochen und ohne Abfrage: nichts.
	 */
	let {
		wochen,
		erster,
		heute,
		abfrage,
		stand,
		darfErinnern,
		onstarten,
		onbeenden,
		onerinnern
	}: {
		wochen: readonly FerienWoche[];
		/** Der erste Sonntag des Plans; die Frist liegt davor. */
		erster: string;
		heute: string;
		abfrage: FerienAbfrage | undefined;
		stand: AbfrageStand | undefined;
		darfErinnern: boolean;
		/** Gibt zurück, ob die Abfrage gestartet ist (sonst bleibt der Dialog offen). */
		onstarten: (frist: string) => boolean;
		onbeenden: () => void;
		onerinnern: () => void;
	} = $props();

	const uid = $props.id();
	// Fix-Runde: Teilwochen (Ostersonntag/-montag) zählen mit, darum „Wochen mit Ferien“.
	const anzahlText = $derived(
		wochen.length === 1
			? 'Im nächsten Plan liegt 1 Woche mit Ferien.'
			: `Im nächsten Plan liegen ${wochen.length} Wochen mit Ferien.`
	);
	/** Review K2: bis 6 Familien mit Namen, darüber die Zahl und „Namen zeigen“. */
	const NAMEN_MAX = 6;
	let namenZeigen = $state(false);
	const offenNamen = $derived(stand?.offen.map((f) => und(f.namen)).join('; ') ?? '');
	const offenKurz = $derived((stand?.offen.length ?? 0) <= NAMEN_MAX);

	let fragenOffen = $state(false);
	let frist = $state('');
	let fehler = $state('');
	function oeffnen() {
		frist = fristVorschlag(heute, erster) ?? '';
		fehler = '';
		fragenOffen = true;
	}
	function starten(): boolean {
		fehler = fristFehler(frist, heute, erster) ?? '';
		if (fehler) return false;
		const ok = onstarten(frist);
		if (!ok) fehler = 'Das hat nicht geklappt. Bitte die Frist prüfen.';
		return ok;
	}
	let beendenOffen = $state(false);
</script>

{#if abfrage}
	<div class="karte abfrage" aria-labelledby="abfrage-{uid}" role="group">
		<div class="kopf">
			<h3 id="abfrage-{uid}">Ferien-Abfrage</h3>
			<MinisStatus ton="wartet" text="Läuft bis {tagPunkt(abfrage.frist)}" />
		</div>
		{#if stand}
			<p class="stand">{abfrageStandText(stand.geantwortet, stand.gesamt)}</p>
			{#if stand.offen.length && offenKurz}
				<p class="leise">Noch offen: {offenNamen}</p>
			{:else if stand.offen.length}
				<p class="leise">Noch offen: {stand.offen.length} Familien</p>
				<button
					type="button"
					class="aufklappen"
					aria-expanded={namenZeigen}
					aria-controls="offen-{uid}"
					onclick={() => (namenZeigen = !namenZeigen)}
					>{namenZeigen ? 'Namen ausblenden' : 'Namen zeigen'}<KlappPfeil
						offen={namenZeigen}
						groesse={16}
					/></button
				>
				<p class="leise" id="offen-{uid}" hidden={!namenZeigen}>{offenNamen}</p>
			{/if}
		{/if}
		<div class="knoepfe">
			{#if darfErinnern}
				<ErfolgKnopf
					art="erinnern"
					ansage="Erinnert"
					pruefen={() => darfErinnern}
					onaktion={onerinnern}><Icon name="bell" groesse={16} />Erinnern</ErfolgKnopf
				>
			{:else}
				<span class="leise" role="status"
					>{stand && !stand.offen.length
						? 'Alle haben geantwortet.'
						: geraet.echt
							? 'Erinnere die Familien bitte selbst.'
							: 'Heute schon erinnert.'}</span
				>
			{/if}
			<Knopf variante="leise" onclick={() => (beendenOffen = true)}>Abfrage beenden</Knopf>
		</div>
	</div>
{:else if wochen.length}
	<div class="karte abfrage">
		<p class="stand">{anzahlText}</p>
		<p class="leise">
			Fragt die Familien, in welchen Ferienwochen ihre Minis weg sind. Die Antworten werden zu „kann
			nicht“.
		</p>
		<div class="knoepfe">
			<Knopf onclick={oeffnen}><Icon name="mail" groesse={16} />Familien nach Ferien fragen</Knopf>
		</div>
	</div>
{/if}

<Bestaetigung
	bind:offen={fragenOffen}
	rueckmeldung="verteilen"
	titel="Familien nach Ferien fragen"
	groesse="gross"
	icon="calendar-days"
	erklaerung="Die Familien bekommen eine Benachrichtigung und kreuzen je Kind an, wann sie weg sind."
	bestaetigenText="Fragen"
	pruefen={starten}
	onbestaetigen={() => {}}
>
	<div class="dialog-spalten">
		<div class="spalte">
			<h3 class="klein">Wochen mit Ferien im Plan</h3>
			<ul class="wochen">
				{#each wochen as w (w.beginn)}
					<li>
						<Icon name="calendar-days" groesse={16} /><span>{ferienWocheText(w)}</span>
					</li>
				{/each}
			</ul>
		</div>
		<div class="spalte">
			<label class="feld">
				<span>Antwort bis</span>
				<input
					type="date"
					bind:value={frist}
					min={tagPlus(heute, 1)}
					max={tagPlus(erster, -1)}
					aria-describedby="frist-hilfe-{uid}"
				/>
			</label>
			<p class="leise" id="frist-hilfe-{uid}">
				Spätestens am Tag vor dem ersten Plan-Sonntag. Wer weg ist, wird in diesen Wochen nicht
				eingeteilt.
			</p>
			{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
		</div>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={beendenOffen}
	rueckmeldung="abschliessen"
	titel="Abfrage beenden?"
	bestaetigenText="Beenden"
	onbestaetigen={onbeenden}
>
	<p class="dialog-text">
		Die Familien können dann nicht mehr antworten. Ihre Antworten bleiben als Zeiträume stehen.
	</p>
</Bestaetigung>

<style>
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
	}
	.abfrage {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	h3 {
		margin: 0;
		font-size: 1rem;
	}
	.stand {
		margin: 0;
		font-weight: 700;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.aufklappen {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		align-self: flex-start;
		min-height: 44px;
		padding: 0 var(--abstand-1);
		border: none;
		background: none;
		color: var(--text-stark);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.aufklappen:hover {
		text-decoration: underline;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.klein {
		font-size: var(--text-klein);
		color: var(--text-leise);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.wochen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.wochen li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 32px;
		color: var(--text-stark);
	}
	.wochen li span {
		color: var(--text);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.feld span {
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.feld input {
		box-sizing: border-box;
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.dialog-text {
		margin: 0;
	}
</style>
