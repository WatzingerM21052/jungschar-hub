<script lang="ts">
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import type { AbzeichenArt } from '#lib/demo/gruppen.ts';
	import { hatAm, type GruppenKind, type GruppenQuelle } from '#lib/gruppe/quelle.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { MediaQuery } from 'svelte/reactivity';

	/*
	 * Abzeichen als Sammeltafel (Entwurf „Runde 2“, User 6.12. wählbar):
	 * Kinder × Abzeichen auf einen Blick. Ein Tipp auf ein Feld vergibt das
	 * Abzeichen mit heutigem Datum oder nimmt das heutige zurück, beides sofort
	 * und mit Rückgängig (leicht umkehrbar, wie die Anwesenheit). Frühere
	 * bleiben und werden gezählt („3“); abnehmen lassen sie sich im Stammblatt. Zuletzt vergebene
	 * Abzeichen stehen vorne. Jede Größe passt: höchstens 8 Abzeichen (Handy 3)
	 * und 60 Kinder auf einmal, der Rest wird geblättert.
	 */
	let {
		quelle,
		name,
		katalog,
		heute,
		bild
	}: {
		quelle: GruppenQuelle;
		name: (k: GruppenKind) => string;
		katalog: AbzeichenArt[];
		heute: string;
		bild: (a: AbzeichenArt) => string;
	} = $props();

	const kinder = $derived(quelle.kinder);
	const SEITE = 60;
	const breit = new MediaQuery('min-width: 600px');
	const spaltenProSeite = $derived(breit.current ? 8 : 3);
	const ohneTrennung = (t: string) => t.replaceAll('­', '');

	const oft = (k: GruppenKind, a: AbzeichenArt) =>
		(quelle.abzeichen[k.id] ?? []).filter((v) => v.id === a.id).length;

	// Zuletzt vergeben (in diesen Kindern) zuerst, sonst A–Z wie im Katalog.
	const spaltenAlle = $derived.by(() => {
		const zuletzt: Record<string, string> = {};
		for (const k of kinder)
			for (const v of quelle.abzeichen[k.id] ?? [])
				if (v.datum > (zuletzt[v.id] ?? '')) zuletzt[v.id] = v.datum;
		return katalog
			.map((a, i) => ({ a, i, d: zuletzt[a.id] ?? '' }))
			.sort((x, y) => y.d.localeCompare(x.d) || x.i - y.i)
			.map((x) => x.a);
	});
	let spaltenSeite = $state(0);
	const spaltenSeiten = $derived(Math.max(1, Math.ceil(spaltenAlle.length / spaltenProSeite)));
	const spaltenJetzt = $derived(Math.min(spaltenSeite, spaltenSeiten - 1));
	const spalten = $derived(
		spaltenAlle.slice(spaltenJetzt * spaltenProSeite, (spaltenJetzt + 1) * spaltenProSeite)
	);

	let kindSeite = $state(0);
	const kindSeiten = $derived(Math.max(1, Math.ceil(kinder.length / SEITE)));
	const kindJetzt = $derived(Math.min(kindSeite, kindSeiten - 1));
	const zeilen = $derived(kinder.slice(kindJetzt * SEITE, (kindJetzt + 1) * SEITE));

	const anzahl = (a: AbzeichenArt) => kinder.filter((k) => oft(k, a) > 0).length;
	const summe = (k: GruppenKind) => (quelle.abzeichen[k.id] ?? []).length;

	async function umschalten(k: GruppenKind, a: AbzeichenArt) {
		const titel = ohneTrennung(a.titel);
		const nehmen = hatAm(quelle, k.id, a.id, heute);
		const tun = nehmen ? quelle.abnehmen : quelle.vergeben;
		const zurueck = nehmen ? quelle.vergeben : quelle.abnehmen;
		const geaendert = await tun(a.id, [k.id], heute);
		if (geaendert?.length)
			melden(
				nehmen ? `„${titel}“ bei ${name(k)} zurückgenommen.` : `„${titel}“ an ${name(k)} vergeben.`,
				{ rueckgaengig: () => void zurueck(a.id, [k.id], heute) }
			);
		else if (geaendert && nehmen)
			melden(
				`„${titel}“ hat jemand anderes vergeben. Zurücknehmen kann es die Gruppenleitung von ${name(k)}.`
			);
	}
</script>

<section class="tafel" aria-label="Sammeltafel">
	<p class="hinweis">
		Tippen auf ein Feld vergibt das Abzeichen mit heutigem Datum, noch einmal tippen nimmt es
		zurück. Frühere bleiben; abnehmen kannst du sie im Stammblatt.
	</p>
	<div class="rahmen">
		<table>
			<thead>
				<tr>
					<th scope="col" class="kind-kopf">Kind</th>
					{#each spalten as a (a.id)}
						<th scope="col" class="abz-kopf">
							<img src={bild(a)} alt="" width="40" height="40" />
							<span class="abz-titel">{ohneTrennung(a.titel)}</span>
							<span class="abz-zahl">{anzahl(a)} von {kinder.length}</span>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each zeilen as k (k.id)}
					<tr>
						<th scope="row" class="kind">
							<MarkenKreis
								zeichen={name(k).charAt(0)}
								farbe="var(--farbe-ocker-dunkel)"
								groesse={28}
								aria-hidden="true"
							/>
							<span class="kind-name">{name(k)}</span>
							{#if summe(k)}<span class="summe" title="Abzeichen insgesamt">{summe(k)}</span>{/if}
						</th>
						{#each spalten as a (a.id)}
							{@const n = oft(k, a)}
							{@const heuteSchon = hatAm(quelle, k.id, a.id, heute)}
							<td>
								<button
									type="button"
									class="feld"
									class:hat={n > 0}
									class:heute={heuteSchon}
									aria-pressed={heuteSchon}
									aria-label="{name(k)}: {ohneTrennung(a.titel)}{n > (heuteSchon ? 1 : 0)
										? `, schon ${n - (heuteSchon ? 1 : 0)}-mal`
										: ''}"
									onclick={() => umschalten(k, a)}
								>
									{#if n > 1}{n}{:else if n}<Icon name="check" groesse={16} />{/if}
								</button>
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if spaltenSeiten > 1}
		<Blaettern
			seite={spaltenJetzt}
			proSeite={spaltenProSeite}
			gesamt={spaltenAlle.length}
			was="Abzeichen"
			onseite={(s) => (spaltenSeite = s)}
		/>
	{/if}
	{#if kindSeiten > 1}
		<Blaettern
			seite={kindJetzt}
			proSeite={SEITE}
			gesamt={kinder.length}
			was="Kinder"
			onseite={(s) => (kindSeite = s)}
		/>
	{/if}
</section>

<style>
	.tafel {
		display: grid;
		gap: var(--abstand-3);
	}
	.hinweis {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Breite Tafeln scrollen innen, nie die Seite; die Namen bleiben stehen. */
	.rahmen {
		overflow-x: auto;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 4px 6px;
		border-bottom: 1px solid color-mix(in srgb, var(--farbe-linie) 55%, transparent);
	}
	thead th {
		padding-block: var(--abstand-3);
		vertical-align: bottom;
	}
	.kind-kopf {
		text-align: left;
		font-size: var(--text-ueberzeile);
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.kind-kopf,
	.kind {
		position: sticky;
		left: 0;
		z-index: 1;
		background: var(--flaeche);
	}
	.abz-kopf {
		min-width: 64px;
		font-weight: 400;
	}
	.abz-kopf img {
		display: block;
		margin: 0 auto 4px;
	}
	.abz-titel {
		display: block;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.15;
		text-align: center;
	}
	.abz-zahl {
		display: block;
		font-size: var(--text-etikett);
		color: var(--text-leise);
		text-align: center;
	}
	.kind {
		text-align: left;
		font-weight: 400;
		white-space: nowrap;
	}
	.kind > :global(*) {
		vertical-align: middle;
	}
	.kind-name {
		margin-left: 8px;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.summe {
		margin-left: 6px;
		padding: 1px 6px;
		border-radius: 999px;
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	td {
		text-align: center;
	}
	.feld {
		width: 40px;
		height: 40px;
		display: inline-grid;
		place-items: center;
		padding: 0;
		border: 2px dashed var(--farbe-linie);
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--akzent-text);
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.feld:hover {
		border-color: var(--akzent);
	}
	.feld:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.feld.hat {
		border: 2px solid var(--akzent-dunkel);
		background: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	/* Heute vergeben: Ring, noch einmal tippen nimmt genau dieses zurück. */
	.feld.heute {
		box-shadow:
			0 0 0 2px var(--flaeche),
			0 0 0 4px var(--akzent-dunkel);
	}
	@media (max-width: 599px) {
		.kind-name {
			font-size: var(--text-klein);
		}
		.kind :global(.kreis) {
			display: none;
		}
		.kind-name {
			margin-left: 0;
		}
	}
</style>
