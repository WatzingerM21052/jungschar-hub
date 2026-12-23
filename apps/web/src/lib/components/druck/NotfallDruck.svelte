<script lang="ts">
	import { allergenName } from '#lib/allergene.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { gesundheitGueltig } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import DruckBlatt from './DruckBlatt.svelte';

	/*
	 * Notfallblatt einer Gruppe (H8 Runde 2): vertraulich, unterwegs in fünf
	 * Sekunden zu finden. Kinder mit Allergie, Medikament oder Hinweis stehen
	 * oben im Kasten. Wie am Bildschirm gibt es Angaben nur mit gültiger
	 * Einwilligung (Spez. §4.5); wer keine hat, steht trotzdem auf dem Blatt,
	 * damit niemand glaubt, es sei alles in Ordnung.
	 */
	let {
		titel,
		kinder,
		stichtag,
		bunt
	}: { titel: string; kinder: readonly Kind[]; stichtag: string; bunt: boolean } = $props();

	const NOTRUF = [
		['144', 'Rettung'],
		['112', 'Euro-Notruf'],
		['122', 'Feuerwehr'],
		['01 406 43 43', 'Vergiftung']
	];
	const zeilen = $derived(
		kinder
			.map((k) => {
				const da = gesundheitGueltig(k.einwilligung, stichtag);
				const n = k.notfall;
				// Von der Leitung als „entfernt“ vorgeschlagen, von den Eltern noch nicht bestätigt.
				const unklar = k.vorschlaege.flatMap((v) =>
					v.aenderung.bereich === 'allergie' && !n.allergene.includes(v.aenderung.allergen)
						? [allergenName(v.aenderung.allergen)]
						: []
				);
				return {
					k,
					da,
					unklar: da ? unklar : [],
					wichtig: da && !!(n.allergene.length || unklar.length || n.medikamente || n.hinweis)
				};
			})
			.sort(
				(a, b) =>
					Number(b.wichtig) - Number(a.wichtig) ||
					`${a.k.vorname} ${a.k.nachname}`.localeCompare(`${b.k.vorname} ${b.k.nachname}`, 'de')
			)
	);
</script>

<DruckBlatt art="Vertraulich · Notfallblatt" {bunt}>
	<h1>{titel}</h1>
	<ul class="notruf">
		{#each NOTRUF as [nummer, wer] (nummer)}<li><b>{nummer}</b>{wer}</li>{/each}
	</ul>
	<ul class="kinder">
		{#each zeilen as { k, da, unklar, wichtig } (k.id)}
			<li class:wichtig class:ohne={!da}>
				<div>
					<h2>{k.vorname} {k.nachname}</h2>
					{#if !da}
						<p>Keine Notfallkarte: Die Einwilligung fehlt. Bitte die Eltern fragen.</p>
					{:else}
						{#if k.notfall.allergene.length}<p class="allergie">
								Allergie: {k.notfall.allergene.map((a) => `${allergenName(a)} [${a}]`).join(', ')}
							</p>{:else if !unklar.length}<p>Keine Allergien angegeben</p>{/if}
						{#if unklar.length}<p>
								Nicht bestätigt, ob noch aktuell: Allergie {unklar.join(', ')}
							</p>{/if}
						{#if k.notfall.medikamente}<p><b>Medikamente:</b> {k.notfall.medikamente}</p>{/if}
						{#if k.notfall.hinweis}<p><b>Hinweis:</b> {k.notfall.hinweis}</p>{/if}
						{#if k.notfall.ernaehrung && k.notfall.ernaehrung !== 'isst alles'}<p>
								Isst {k.notfall.ernaehrung}
							</p>{/if}
					{/if}
				</div>
				<div>
					{#if da}
						{#each k.notfall.kontakte as p, i (i)}
							<p class="kontakt">
								<Icon name="phone" groesse={16} /><b>{p.telefon}</b><span
									><strong>{p.beziehung}</strong>{p.name}</span
								>
							</p>
						{:else}<p>Kein Kontakt eingetragen</p>{/each}
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<p class="schutz">
		<b>Nur für die Leitung:</b> nicht liegen lassen, nicht fotografieren, nach der Aktion vernichten.
	</p>
</DruckBlatt>

<style>
	h1 {
		margin-top: 4mm !important;
		font-size: 28pt !important;
	}
	.notruf {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 3mm;
		margin-top: 3.5mm !important;
	}
	.notruf li {
		padding: 2mm 1mm;
		border: 0.4mm solid var(--tinte);
		border-radius: 2.5mm;
		font-size: 10pt;
		text-align: center;
	}
	.notruf b {
		display: block;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 19pt;
		line-height: 1.25;
		white-space: nowrap;
	}
	.kinder {
		margin-top: 3mm !important;
	}
	.kinder li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 80mm;
		gap: 5mm;
		padding: 2mm 0;
		border-bottom: 0.25mm solid var(--haarlinie);
	}
	.kinder li.wichtig {
		margin-top: 1.6mm;
		padding: 2mm 3mm;
		border: 0.6mm solid var(--tinte);
		border-radius: 3mm;
	}
	.kinder li.ohne {
		grid-template-columns: 1fr;
	}
	.kinder h2 {
		font-size: 18pt;
		color: var(--tinte);
	}
	.allergie {
		font-size: 13pt;
		font-weight: 700;
	}
	.kontakt {
		display: grid;
		grid-template-columns: 4.5mm auto minmax(0, 1fr);
		align-items: center;
		gap: 2mm;
		font-size: 10pt;
		line-height: 1.2;
	}
	.kontakt + .kontakt {
		margin-top: 0.8mm;
	}
	.kontakt span {
		font-size: 8.5pt;
		line-height: 1.12;
		overflow-wrap: anywhere;
	}
	.kontakt strong {
		display: block;
	}
	.kontakt b {
		font-size: 13.5pt;
		white-space: nowrap;
	}
	.schutz {
		margin-top: 3mm !important;
		padding-top: 2mm !important;
		font-size: 10.5pt;
		border-top: 0.4mm solid var(--tinte);
		break-inside: avoid;
	}
	:global(.druckblatt.bunt) .notruf li,
	:global(.druckblatt.bunt) .kinder li.wichtig {
		border-color: #b8312f;
	}
	:global(.druckblatt.bunt) .kinder li.wichtig {
		background: #fdf1ef;
	}
	:global(.druckblatt.bunt) :is(.notruf b, .allergie) {
		color: #8a1f17;
	}
</style>
