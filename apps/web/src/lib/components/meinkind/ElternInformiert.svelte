<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import {
		anmerkungLoeschen,
		infoAendern,
		infoEinladen,
		infoLoesen
	} from '#lib/demo/infoElternAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { istGueltig } from '#lib/verwaltung/gruppen.ts';
	import type { InfoKopplung, Kind } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * „Eltern informiert halten“ (Paket 5d, Entscheidung des Projektinitiators
	 * vom 24.10.2026): Ein volljähriges Mitglied mit eigenem Konto koppelt seine
	 * Eltern freiwillig, nur zum Ansehen. Termine und Aktionen sind immer dabei,
	 * Abenteuer-Pass, Notfallkarte und Anmerkungen wählt das Mitglied. Die
	 * Seite zeigt den Baustein nur bei `infoKopplungErlaubt`, die Aktionen
	 * prüfen das selbst noch einmal.
	 */
	let { kind, stichtag }: { kind: Kind; stichtag: string } = $props();

	const uid = $props.id();
	let infoOffen = $state(false);

	const kopplungen = $derived(kind.infoEltern ?? []);
	const kontoName = (kontoId: string) =>
		demo.konten.find((k) => k.id === kontoId)?.name ?? 'Familie';

	// Noch offener Link für die Eltern (gültig und nicht eingelöst).
	const einladung = $derived(
		demo.einladungen.find(
			(e) =>
				e.kindId === kind.id &&
				e.art === 'info' &&
				!e.eingeloest &&
				istGueltig(e.erstellt, stichtag)
		)
	);

	/** Was die Eltern sehen, als kurze Marken. */
	function marken(sicht: { pass: boolean; notfallkarte: boolean }, anmerken: boolean): string[] {
		return [
			'Termine und Aktionen',
			...(sicht.pass ? ['Abenteuer-Pass'] : []),
			...(sicht.notfallkarte ? ['Notfallkarte'] : []),
			...(anmerken ? ['Anmerkungen erlaubt'] : [])
		];
	}

	// Ein Dialog für „Link erzeugen“ und „Ändern…“ (dann ohne Link).
	let dialogOffen = $state(false);
	let aendern = $state<InfoKopplung | undefined>();
	let pass = $state(false);
	let notfallkarte = $state(false);
	let anmerken = $state(false);

	$effect.pre(() => {
		if (!dialogOffen) return;
		const k = aendern;
		untrack(() => {
			pass = k?.sicht.pass ?? false;
			notfallkarte = k?.sicht.notfallkarte ?? false;
			anmerken = k?.anmerkenErlaubt ?? false;
		});
	});

	function linkErzeugen() {
		aendern = undefined;
		dialogOffen = true;
	}

	function speichern() {
		const sicht = { pass, notfallkarte };
		if (aendern) {
			const kontoId = aendern.kontoId;
			const vorher = aendern;
			const gleich =
				vorher.sicht.pass === pass &&
				vorher.sicht.notfallkarte === notfallkarte &&
				vorher.anmerkenErlaubt === anmerken;
			if (gleich) return;
			melden(
				infoAendern(kind.id, kontoId, sicht, anmerken)
					? 'Gespeichert. Deine Eltern sehen ab jetzt nur das Gewählte.'
					: 'Das war nicht möglich.'
			);
			return;
		}
		melden(
			infoEinladen(kind.id, sicht, anmerken, stichtag)
				? 'Link erzeugt. Schick ihn deinen Eltern.'
				: 'Das war nicht möglich.'
		);
	}

	let anmerkungKopplung = $state<InfoKopplung | undefined>();
	let anmerkungOffen = $state(false);

	let loesenKopplung = $state<InfoKopplung | undefined>();
	let loesenOffen = $state(false);
</script>

<div class="informiert">
	{#snippet infoKnopf()}
		<button
			type="button"
			class="info-knopf"
			aria-expanded={infoOffen}
			aria-controls="info-{uid}"
			aria-label="Was heißt „Eltern informiert halten“?"
			onclick={() => (infoOffen = !infoOffen)}><span aria-hidden="true">ⓘ</span></button
		>
	{/snippet}

	{#if einladung}
		<EinladungsLink code={einladung.code} erstellt={einladung.erstellt} />
		{#if einladung.info}
			<p class="leise klein">
				Mit diesem Link sehen deine Eltern: {marken(
					einladung.info.sicht,
					einladung.info.anmerkenErlaubt
				).join(', ')}.
			</p>
		{/if}
		<div class="aktion">
			<Knopf variante="leise" onclick={linkErzeugen}>Neuen Link erzeugen</Knopf>
			{@render infoKnopf()}
		</div>
	{:else}
		<div class="aktion">
			<Knopf variante="haupt" onclick={linkErzeugen}>Link für die Eltern erzeugen</Knopf>
			{@render infoKnopf()}
		</div>
	{/if}
	{#if infoOffen}
		<p class="info" id="info-{uid}">
			Deine Eltern können sehen, wann du bei Terminen und Aktionen dabei bist. Du entscheidest, was
			sie noch sehen.
		</p>
	{/if}

	{#if kopplungen.length}
		<section class="liste" aria-labelledby="gekoppelt-{uid}">
			<h3 id="gekoppelt-{uid}">Gekoppelt</h3>
			<ul>
				{#each kopplungen as k (k.kontoId)}
					{@const name = kontoName(k.kontoId)}
					<li>
						<div class="was">
							<strong>{name}</strong>
							<span class="stand">seit {datumText(k.seit)}</span>
							<span class="marken">
								{#each marken(k.sicht, k.anmerkenErlaubt) as m (m)}
									<span class="marke">{m}</span>
								{/each}
							</span>
							{#if k.anmerkung}
								<blockquote class="anmerkung">
									<p>{k.anmerkung.text}</p>
									<span class="stand">Anmerkung vom {datumText(k.anmerkung.am)}</span>
								</blockquote>
							{/if}
						</div>
						<MehrMenue
							bezeichnung={name}
							eintraege={[
								{
									text: 'Ändern…',
									aktion: () => {
										aendern = k;
										dialogOffen = true;
									}
								},
								...(k.anmerkung
									? [
											{
												text: 'Anmerkung löschen…',
												aktion: () => {
													anmerkungKopplung = k;
													anmerkungOffen = true;
												}
											}
										]
									: []),
								{
									text: 'Kopplung lösen…',
									gefahr: true,
									aktion: () => {
										loesenKopplung = k;
										loesenOffen = true;
									}
								}
							]}
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<Bestaetigung
	bind:offen={dialogOffen}
	titel={aendern ? `Was sieht ${kontoName(aendern.kontoId)}?` : 'Link für die Eltern erzeugen'}
	bestaetigenText={aendern ? 'Speichern' : 'Link erzeugen'}
	onbestaetigen={speichern}
>
	<div class="auswahl">
		<p class="absatz">
			Deine Eltern sehen nur, was du hier auswählst. Du kannst das jederzeit ändern oder die
			Kopplung lösen.
		</p>
		<div class="schalter">
			<Schalter
				id="termine-{uid}"
				label="Termine und Aktionen"
				beschreibung="immer dabei"
				an={true}
				gesperrt
			/>
			<Schalter id="pass-{uid}" label="Abenteuer-Pass" bind:an={pass} />
			<Schalter id="notfall-{uid}" label="Notfallkarte (nur ansehen)" bind:an={notfallkarte} />
			<Schalter
				id="anmerken-{uid}"
				label="Anmerkungen erlauben"
				beschreibung="Deine Eltern können eine kurze Notiz für dich und die Leitung hinterlassen."
				bind:an={anmerken}
			/>
		</div>
		{#if aendern?.anmerkung && !anmerken}
			<p class="warnung">Die vorhandene Anmerkung wird dabei gelöscht.</p>
		{/if}
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={anmerkungOffen}
	titel="Anmerkung löschen?"
	bestaetigenText="Löschen"
	gefaehrlich
	onbestaetigen={() => {
		const k = anmerkungKopplung;
		if (!k) return;
		melden(
			anmerkungLoeschen(kind.id, k.kontoId) ? 'Anmerkung gelöscht.' : 'Das war nicht möglich.'
		);
	}}
>
	{#if anmerkungKopplung}
		Die Anmerkung von {kontoName(anmerkungKopplung.kontoId)} wird gelöscht, auch für die Leitung.
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={loesenOffen}
	titel="Kopplung lösen?"
	bestaetigenText="Kopplung lösen"
	gefaehrlich
	onbestaetigen={() => {
		const k = loesenKopplung;
		if (!k) return;
		melden(infoLoesen(kind.id, k.kontoId) ? 'Kopplung gelöst.' : 'Das war nicht möglich.');
	}}
>
	{#if loesenKopplung}
		{kontoName(loesenKopplung.kontoId)} sieht danach nichts mehr von dir.
	{/if}
</Bestaetigung>

<style>
	.informiert {
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.info {
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: 14px;
	}
	.info-knopf {
		flex-shrink: 0;
		width: 44px;
		height: 44px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: 18px;
		line-height: 1;
		cursor: pointer;
	}
	.info-knopf:hover,
	.info-knopf[aria-expanded='true'] {
		background: var(--akzent-hell);
	}
	.aktion {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.liste {
		display: grid;
		gap: var(--abstand-1);
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	li:first-child {
		border-top: none;
	}
	.was {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		flex: 1 1 auto;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.stand {
		font-size: 14px;
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
		margin-top: var(--abstand-1);
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.anmerkung {
		margin: var(--abstand-2) 0 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		border-left: 3px solid var(--akzent);
	}
	.anmerkung p {
		margin: 0 0 var(--abstand-1);
	}
	.auswahl {
		display: grid;
		gap: var(--abstand-2);
		color: var(--text);
	}
	.absatz {
		margin: 0;
		color: var(--text-leise);
	}
	.warnung {
		margin: 0;
		font-size: 14px;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
