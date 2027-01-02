<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Ablagefeld from '#lib/components/Ablagefeld.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import {
		blaetterLaden,
		blattLesen,
		gottesdiensteImKalender,
		gottesdiensteUebernehmen,
		wochenordnungGesehen
	} from '#lib/echt/wochenordnung.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { vergleichen, type Abgleich, type Wochenordnung } from '#lib/minis/wochenordnung.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Gottesdienste aus der Wochenordnung (Entscheidung 0042): laden oder ein
	 * PDF wählen, anhaken, eintragen. Gelesen wird am Gerät. Was schon im
	 * Kalender steht, ist nur abgehakt zu sehen.
	 */
	let {
		offen = $bindable(false),
		jetzt
	}: {
		offen?: boolean;
		/** Lokale Zeit, JJJJ-MM-TTThh:mm. */
		jetzt: string;
	} = $props();

	let laedt = $state(geraet.echt);
	let selbst = $state(!geraet.echt);
	let hinweis = $state('');
	let blaetter = $state.raw<Wochenordnung[]>([]);
	let datei = $state<File | null>(null);
	let an = $state<string[]>([]);

	const schluessel = (z: Abgleich) => `${z.start} ${z.titel}`;
	const ergebnis = $derived(vergleichen(blaetter, gottesdiensteImKalender(), jetzt));
	const gewaehlt = $derived(
		ergebnis.zeilen.filter((z) => z.stand !== 'da' && an.includes(schluessel(z)))
	);
	const offene = $derived(ergebnis.zeilen.filter((z) => z.stand !== 'da').length);

	function zeigen(neu: Wochenordnung[]) {
		blaetter = neu;
		selbst = false;
		hinweis = '';
		an = vergleichen(neu, untrack(gottesdiensteImKalender), jetzt)
			.zeilen.filter((z) => z.messe && z.stand !== 'da')
			.map(schluessel);
	}

	onMount(async () => {
		if (!geraet.echt) return;
		const da = await blaetterLaden();
		laedt = false;
		if (da) {
			zeigen(da);
			wochenordnungGesehen();
		} else {
			selbst = true;
			hinweis =
				'Die Wochenordnung ließ sich nicht laden oder lesen. Du kannst das PDF selbst wählen.';
		}
	});

	$effect(() => {
		const f = datei;
		if (!f) return;
		untrack(async () => {
			laedt = true;
			const blatt = await blattLesen(await f.arrayBuffer());
			laedt = false;
			datei = null;
			if (blatt) zeigen([blatt]);
			else
				hinweis =
					'Dieses PDF sieht nicht wie eine Wochenordnung aus. Trage die Gottesdienste im Kalender ein.';
		});
	});

	async function absenden(): Promise<string | undefined> {
		const zahl = gewaehlt.length;
		const fehler = await gottesdiensteUebernehmen(gewaehlt, jetzt.slice(0, 10));
		if (fehler) return fehler;
		melden(zahl === 1 ? '1 Gottesdienst eingetragen.' : `${zahl} Gottesdienste eingetragen.`);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="church"
	titel="Gottesdienste übernehmen"
	bestaetigenText={gewaehlt.length ? `${gewaehlt.length} eintragen` : 'Fertig'}
	rueckmeldung={gewaehlt.length ? 'kalender' : undefined}
	absenden={gewaehlt.length ? absenden : undefined}
	abbrechen={gewaehlt.length > 0}
>
	<div class="inhalt">
		{#if laedt}
			<p class="leise" role="status">Wochenordnung wird gelesen …</p>
		{:else if selbst}
			{#if hinweis}<InfoBox art="fehlt" titel="Nicht gelesen">{hinweis}</InfoBox>{/if}
			<Ablagefeld
				bezeichnung="Wochenordnung wählen"
				hinweis="Das PDF von der Seite der Pfarre."
				accept="application/pdf,.pdf"
				bind:datei
				onentfernen={() => (datei = null)}
			/>
		{:else}
			{#if ergebnis.faelltAus.length}
				<InfoBox art="fehlt" titel="Laut Wochenordnung kein Gottesdienst">
					{ergebnis.faelltAus.map((t) => `${formatTag(t.start)}: ${t.titel}`).join(', ')}. Falls er
					ausfällt, sage ihn im Kalender ab.
				</InfoBox>
			{/if}
			{#if ergebnis.zeilen.length}
				<ul aria-label="Gottesdienste">
					{#each ergebnis.zeilen as z (schluessel(z))}
						<li>
							<label class:da={z.stand === 'da'}>
								<Datumsmarke datum={z.start.slice(0, 10)} />
								<span class="was">
									<b>{z.titel}</b>
									<span class="leise">
										{formatUhrzeit(z.start)}{#if z.stand === 'zeit'}<span class="marke"
												>bisher {formatUhrzeit(z.bisher!.start)}</span
											>{:else if z.stand === 'da'}<span class="marke ruhig">eingetragen</span>{/if}
									</span>
								</span>
								<input
									type="checkbox"
									aria-label="{z.titel}, {formatTag(z.start)}, {formatUhrzeit(z.start)}"
									disabled={z.stand === 'da'}
									checked={z.stand === 'da' || an.includes(schluessel(z))}
									onchange={(e) => {
										const s = schluessel(z);
										an = e.currentTarget.checked ? [...an, s] : an.filter((x) => x !== s);
									}}
								/>
							</label>
						</li>
					{/each}
				</ul>
				{#if !offene}<p class="leise">Alles steht schon im Kalender.</p>{/if}
			{:else}
				<p class="leise">In dieser Wochenordnung kommt kein Gottesdienst mehr.</p>
			{/if}
			<div>
				<Knopf onclick={() => (selbst = true)}>Anderes PDF wählen</Knopf>
			</div>
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	label {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) 0;
		cursor: pointer;
	}
	label.da {
		cursor: default;
	}
	.was {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.marke {
		margin-left: var(--abstand-2);
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke.ruhig {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	input {
		flex: none;
		width: 24px;
		height: 24px;
		accent-color: var(--akzent);
	}
</style>
