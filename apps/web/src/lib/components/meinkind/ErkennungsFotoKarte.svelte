<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { fotoVerkleinern, verkleinernFehlerText } from '#lib/fotoVerkleinern.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Karte „Foto zum Erkennen“ für die Familie (D5, Prüfliste F5), für Testversion
	 * und echtes Konto: eigene Einwilligung mit Schalter (aus als Standard), erst
	 * danach ein Foto wählen. Das Foto wird im Browser verkleinert, ohne Metadaten.
	 * Ausschalten ist ein Widerruf mit Rückfrage und löscht das Foto sofort.
	 */
	let {
		vorname,
		istSelbst,
		beide,
		eingeschaltet,
		andereAn,
		wirksam,
		foto,
		onschalten,
		onfoto,
		onloeschen
	}: {
		vorname: string;
		istSelbst: boolean;
		/** Bei 14 bis 17 gilt es nur, wenn beide Seiten eingeschaltet haben. */
		beide: boolean;
		eingeschaltet: boolean;
		andereAn: boolean;
		wirksam: boolean;
		/** Adresse des Fotos. */
		foto: string | undefined;
		/** Diese drei liefern einen Fehlertext, wenn es nicht geht. */
		onschalten: (an: boolean) => Promise<string | undefined> | string | undefined;
		onfoto: (bild: string) => Promise<string | undefined> | string | undefined;
		onloeschen: () => Promise<string | undefined> | string | undefined;
	} = $props();

	const uid = $props.id();
	const andere = $derived(istSelbst ? 'deine Eltern' : vorname);
	let widerrufOffen = $state(false);
	let arbeitet = $state(false);

	async function umschalten(event: Event & { currentTarget: HTMLInputElement }) {
		const feld = event.currentTarget;
		const an = feld.checked;
		// Der Schalter zeigt immer den gespeicherten Stand.
		feld.checked = eingeschaltet;
		if (!an) {
			widerrufOffen = true;
			return;
		}
		if (arbeitet) return;
		arbeitet = true;
		const fehler = await onschalten(true);
		arbeitet = false;
		melden(
			fehler ??
				(wirksam
					? 'Eingeschaltet. Jetzt kannst du ein Foto wählen.'
					: `Eingeschaltet. Es gilt, sobald auch ${andere} einschaltet.`)
		);
	}

	async function zurueckziehen() {
		const hatteFoto = !!foto;
		const fehler = await onschalten(false);
		if (fehler) return fehler;
		melden(
			hatteFoto
				? 'Einwilligung zurückgezogen, das Foto ist gelöscht.'
				: 'Einwilligung zurückgezogen.'
		);
	}

	async function gewaehlt(event: Event & { currentTarget: HTMLInputElement }) {
		const feld = event.currentTarget;
		const datei = feld.files?.[0];
		if (!datei) return;
		arbeitet = true;
		try {
			const ergebnis = await fotoVerkleinern(datei);
			melden(
				'fehler' in ergebnis
					? verkleinernFehlerText(ergebnis.fehler)
					: ((await onfoto(ergebnis.bild)) ?? 'Foto gespeichert.')
			);
		} finally {
			arbeitet = false;
			// Dieselbe Datei soll sich erneut wählen lassen; das Original bleibt nicht im Feld.
			feld.value = '';
		}
	}

	async function loeschen() {
		melden((await onloeschen()) ?? 'Foto gelöscht.');
	}
</script>

<p class="leise">
	Ein Foto, damit die Gruppenleitung {istSelbst ? 'dich' : vorname} beim Abhaken erkennt. Nur sie sieht
	es, und du kannst es jederzeit löschen.
</p>

<div class="schalter-zeile">
	<label for="erkennung-{uid}" class="text">
		<strong>Foto zum Erkennen erlauben</strong>
		{#if beide}
			<span>
				Es gilt nur, wenn {istSelbst ? 'du und deine Eltern' : `${vorname} und du`} beide einschalten.
				{#if andereAn}{istSelbst ? 'Deine Eltern haben' : `${vorname} hat`} schon eingeschaltet.{:else}{istSelbst
						? 'Deine Eltern haben'
						: `${vorname} hat`} noch nicht eingeschaltet.{/if}
			</span>
		{/if}
	</label>
	<input
		id="erkennung-{uid}"
		type="checkbox"
		role="switch"
		checked={eingeschaltet}
		onchange={umschalten}
	/>
</div>

{#if wirksam}
	<div class="foto">
		{#if foto}
			<img src={foto} alt="Foto von {vorname}" width="96" height="96" />
		{:else}
			<span class="platz" aria-hidden="true"><Icon name="person" groesse={36} /></span>
		{/if}
		<div class="knoepfe">
			<input
				id="erkennung-datei-{uid}"
				class="datei"
				type="file"
				accept="image/*"
				disabled={arbeitet}
				onchange={gewaehlt}
			/>
			<label for="erkennung-datei-{uid}" class="waehlen" class:gesperrt={arbeitet}>
				{arbeitet ? 'Foto wird vorbereitet …' : foto ? 'Foto ändern' : 'Foto wählen'}
			</label>
			{#if foto}
				<Knopf variante="leise" onclick={loeschen}>Foto löschen</Knopf>
			{/if}
		</div>
	</div>
	{#if !foto}
		<p class="leise klein">Am besten mit gut sichtbarem Gesicht.</p>
	{/if}
{/if}

<Bestaetigung
	bind:offen={widerrufOffen}
	titel="Einwilligung zurückziehen?"
	bestaetigenText="Zurückziehen"
	gefaehrlich
	absenden={zurueckziehen}
>
	{#if foto}
		Das Foto wird gelöscht.
	{:else}
		Danach lässt sich kein Foto mehr wählen.
	{/if}
</Bestaetigung>

<style>
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.schalter-zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--abstand-4);
		padding: var(--abstand-2) 0;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		cursor: pointer;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Wie `Schalter`, aber der Knopf rückt über `left` statt `transform`. */
	input[role='switch'] {
		appearance: none;
		flex-shrink: 0;
		width: 52px;
		height: 30px;
		margin: 0;
		border-radius: var(--radius-pille);
		background: var(--farbe-linie);
		position: relative;
		cursor: pointer;
		transition: background 0.15s ease;
	}
	input[role='switch']::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--flaeche);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
		transition: left 0.15s ease;
	}
	input[role='switch']:checked {
		background: var(--akzent);
	}
	input[role='switch']:checked::after {
		left: 25px;
	}
	input[role='switch']:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.foto {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
	}
	img,
	.platz {
		width: 96px;
		height: 96px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
	}
	img {
		object-fit: cover;
		display: block;
	}
	.platz {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/* Das Datei-Feld bleibt fokussierbar, sichtbar ist das Label als Knopf. */
	.datei {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		overflow: hidden;
	}
	.waehlen {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font-weight: 700;
		cursor: pointer;
	}
	.waehlen.gesperrt {
		opacity: 0.6;
		cursor: progress;
	}
	.datei:focus-visible + .waehlen {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
