<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { MeineFerienAbfrage } from '#lib/demo/minisFerien.svelte.ts';
	import { ferienWocheText, tagPunkt } from '#lib/minis/ferien.ts';

	/*
	 * Familie: „Seid ihr in den Ferien weg?“ aus „Bitte antworten“ (Rework
	 * P9f2b, Spez. §2.2), Dialog mittel. Je Kind Häkchen je Ferienwoche und
	 * „Speichern“ (ErfolgKnopf), unten „Wir sind nirgends weg“. Gespeichert
	 * wird sofort; darum gibt es kein „Abbrechen“ (Muster GewandDialog, Review
	 * S5), sondern „Fertig“ und das Kreuz.
	 *
	 * Review W4: „Fertig“, Kreuz, Escape und Klick daneben speichern alle noch
	 * offene Häkchen mit (`onfertig` mit den Änderungen, eine Meldung mit
	 * Rückgängig). „Fertig“ ganz ohne Häkchen ist keine Antwort; das sagt ein
	 * Hinweis, solange ein Kind noch nicht geantwortet hat.
	 */
	let {
		offen = $bindable(false),
		abfrage,
		name,
		fuerKind,
		darf,
		darfNirgends,
		onspeichern,
		onnirgends,
		onfertig
	}: {
		offen?: boolean;
		abfrage: MeineFerienAbfrage;
		name: (id: string) => string;
		/** Eltern bzw. mehrere Minis: ihr-Form mit Namen je Kind; sonst du-Form. */
		fuerKind: boolean;
		darf: (miniId: string) => boolean;
		darfNirgends: boolean;
		onspeichern: (miniId: string, wochen: string[]) => void;
		onnirgends: () => void;
		/** Beim Zugehen (auf jedem Weg): die noch nicht gespeicherten Häkchen je Kind, ggf. leer. */
		onfertig: (aenderungen: { miniId: string; wochen: string[] }[]) => void;
	} = $props();

	const uid = $props.id();
	const gleich = (a: readonly string[], b: readonly string[]) =>
		[...a].sort().join() === [...b].sort().join();

	// Auswahl je Kind; folgt dem Gespeicherten, wenn es sich ändert, und beim Öffnen.
	let auswahl = $state<Record<string, string[]>>({});
	let gespeichert: Record<string, string> = {};
	let warOffen = false;
	$effect.pre(() => {
		const neuGeoeffnet = offen && !warOffen;
		warOffen = offen;
		for (const k of abfrage.kinder) {
			const j = JSON.stringify(k.wochen);
			if (neuGeoeffnet || gespeichert[k.miniId] !== j) {
				gespeichert[k.miniId] = j;
				auswahl[k.miniId] = [...k.wochen];
			}
		}
	});
	const geantwortet = (miniId: string) =>
		abfrage.kinder.some((k) => k.miniId === miniId && k.geantwortet);
	const nochOffen = $derived(abfrage.kinder.some((k) => !k.geantwortet));
	const umschalten = (miniId: string, beginn: string, an: boolean) => {
		const jetzt = auswahl[miniId] ?? [];
		auswahl[miniId] = an ? [...jetzt, beginn] : jetzt.filter((b) => b !== beginn);
	};
	function fertig() {
		const aenderungen = abfrage.kinder
			.map((k) => ({ k, a: auswahl[k.miniId] ?? [] }))
			.filter(({ k, a }) => !gleich(a, k.wochen) && darf(k.miniId))
			.map(({ k, a }) => ({ miniId: k.miniId, wochen: [...a].sort() }));
		onfertig(aenderungen);
	}
</script>

<Bestaetigung
	bind:offen
	titel={fuerKind ? 'Seid ihr in den Ferien weg?' : 'Bist du in den Ferien weg?'}
	groesse="mittel"
	icon="calendar-days"
	erklaerung="Bitte bis {tagPunkt(
		abfrage.abfrage.frist
	)} ankreuzen. Wer weg ist, wird in diesen Wochen nicht eingeteilt."
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={fertig}
	onschliessen={fertig}
>
	{#if nochOffen && !abfrage.nirgends}
		<p class="hinweis">
			{fuerKind
				? 'Niemand weg? Dann „Wir sind nirgends weg“ tippen.'
				: 'Nicht weg? Dann „Ich bin nirgends weg“ tippen.'} „Fertig“ ohne Häkchen zählt nicht als Antwort.
		</p>
	{/if}
	<div class="kinder">
		{#each abfrage.kinder as k (k.miniId)}
			<fieldset class="kind">
				<legend class:unsichtbar={!fuerKind}>{fuerKind ? name(k.miniId) : 'Ferienwochen'}</legend>
				{#each abfrage.wochen as w (w.beginn)}
					<label class="wahl">
						<input
							type="checkbox"
							name="ferien-{uid}-{k.miniId}"
							checked={(auswahl[k.miniId] ?? []).includes(w.beginn)}
							onchange={(e) => umschalten(k.miniId, w.beginn, e.currentTarget.checked)}
						/>
						<span>{ferienWocheText(w)}</span>
					</label>
				{/each}
				<div class="zeile">
					<ErfolgKnopf
						variante="haupt"
						ansage="Gespeichert"
						aria-label={fuerKind ? `Speichern für ${name(k.miniId)}` : undefined}
						pruefen={() => darf(k.miniId)}
						onaktion={() => onspeichern(k.miniId, [...(auswahl[k.miniId] ?? [])].sort())}
						>Speichern</ErfolgKnopf
					>
					{#if geantwortet(k.miniId) && gleich(auswahl[k.miniId] ?? [], k.wochen)}
						<MinisStatus ton="gut" text="Gespeichert" />
					{/if}
				</div>
			</fieldset>
		{/each}
	</div>
	<div class="nirgends">
		{#if abfrage.nirgends}
			<MinisStatus
				ton="gut"
				text={fuerKind ? 'Danke! Ihr seid nirgends weg.' : 'Danke! Du bist nirgends weg.'}
			/>
		{:else}
			<ErfolgKnopf
				variante="leise"
				ansage="Danke"
				pruefen={() => darfNirgends}
				onaktion={onnirgends}
				>{fuerKind ? 'Wir sind nirgends weg' : 'Ich bin nirgends weg'}</ErfolgKnopf
			>
		{/if}
	</div>
</Bestaetigung>

<style>
	.hinweis {
		margin: 0 0 var(--abstand-3);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.kinder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.kind {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	legend {
		padding: 0 var(--abstand-1);
		font-weight: 700;
	}
	legend.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		border: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
	}
	.wahl input {
		flex: none;
		width: 20px;
		height: 20px;
		accent-color: var(--navigation);
	}
	.wahl span {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		margin-top: var(--abstand-1);
	}
	.nirgends {
		display: flex;
		margin-top: var(--abstand-3);
	}
</style>
