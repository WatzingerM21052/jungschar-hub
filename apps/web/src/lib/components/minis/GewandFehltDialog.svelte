<script lang="ts">
	import Auswahlfeld from '#lib/components/Auswahlfeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		GEWAND_MAX_ZEICHEN,
		GEWAND_MESSHINWEIS,
		GEWAND_VORSCHLAEGE,
		gewandNormal,
		gewandText
	} from '#lib/minis/gewand.ts';

	/*
	 * „Gewandgröße fehlt“ aus „Fällt auf“ (P9f2c, Issue #145): alle Minis ohne
	 * Größe, je Zeile direkt eintragen. Die Liste ist beim Öffnen festgehalten
	 * (`minis`), damit eine Zeile nach dem Speichern stehen bleibt und „Eingetragen:
	 * M“ zeigt. Rückgängig geht in der Zeile („Ändern“), denn eine Meldung mit
	 * Rückgängig wäre hinter dem offenen Dialog nicht erreichbar (Fix-Runde W4).
	 */
	let {
		offen = $bindable(false),
		minis,
		gewand,
		onspeichern
	}: {
		offen?: boolean;
		minis: readonly { id: string; name: string }[];
		/** Die eingetragene Größe jetzt (lebendig). */
		gewand: (id: string) => string | undefined;
		/** Speichert; gibt eine Fehlermeldung zurück oder `null`, wenn es geklappt hat. */
		onspeichern: (id: string, eingabe: string) => string | null;
	} = $props();

	const uid = $props.id();
	let werte = $state<Record<string, string>>({});
	let fehler = $state<Record<string, string>>({});
	let bearbeiten = $state<Record<string, boolean>>({});

	function speichern(id: string) {
		const f = onspeichern(id, werte[id] ?? '');
		fehler[id] = f ?? '';
		if (!f) bearbeiten[id] = false;
	}
	function aendern(id: string) {
		werte[id] = gewand(id) ?? '';
		fehler[id] = '';
		bearbeiten[id] = true;
	}
</script>

<Bestaetigung
	bind:offen
	titel="Gewandgröße fehlt"
	groesse="mittel"
	icon="shirt"
	erklaerung={GEWAND_MESSHINWEIS}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<ul class="zeilen">
		{#each minis as m (m.id)}
			{@const jetzt = gewand(m.id)}
			{@const fid = `gewand-${uid}-${m.id}`}
			<li>
				{#if jetzt && !bearbeiten[m.id]}
					<span class="name">{m.name}</span>
					<span class="erledigt" role="status">
						<Icon name="check" groesse={16} /> Eingetragen: {gewandText(jetzt)}
					</span>
					<Knopf
						variante="leise"
						aria-label="Gewandgröße von {m.name} ändern"
						onclick={() => aendern(m.id)}>Ändern</Knopf
					>
				{:else}
					<label class="name" for={fid}>{m.name}</label>
					<div class="feld">
						<Auswahlfeld
							id={fid}
							vorschlaege={GEWAND_VORSCHLAEGE}
							listeName="Gewandgrößen"
							maxlength={GEWAND_MAX_ZEICHEN}
							placeholder="z. B. 140 oder M"
							bind:wert={() => werte[m.id] ?? '', (v) => (werte[m.id] = v)}
							oneingabe={() => (fehler[m.id] = '')}
						/>
					</div>
					<ErfolgKnopf
						art="gewand"
						aria-label="Gewandgröße von {m.name} speichern"
						ansage="Gespeichert"
						pruefen={() => {
							// Nur eine gültige Eingabe bekommt den Haken, sonst sofort der Fehler.
							const roh = gewandNormal(werte[m.id] ?? '');
							return !!roh && roh.length <= GEWAND_MAX_ZEICHEN;
						}}
						onaktion={() => speichern(m.id)}>Speichern</ErfolgKnopf
					>
					{#if fehler[m.id]}<p class="fehler" role="alert">{fehler[m.id]}</p>{/if}
				{/if}
			</li>
		{/each}
	</ul>
</Bestaetigung>

<style>
	.zeilen {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.zeilen li {
		display: grid;
		grid-template-columns: minmax(5.5em, auto) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen li:first-child {
		border-top: none;
	}
	.name {
		font-weight: 700;
	}
	.erledigt {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		color: var(--erfolg);
	}
	.fehler {
		grid-column: 1 / -1;
		margin: 0;
		color: var(--warnung);
		font-weight: 600;
		font-size: var(--text-klein);
	}
	/* Schmal: Name über dem Feld, Knopf daneben. */
	@media (max-width: 479.98px) {
		.zeilen li {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.name {
			grid-column: 1 / -1;
		}
	}
</style>
