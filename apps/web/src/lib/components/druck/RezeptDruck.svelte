<script lang="ts">
	import { asset } from '$app/paths';
	import { allergenName } from '#lib/allergene.ts';
	import { rezeptBildPfad } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { rezeptMenge, type Rezept } from '#lib/demo/rezepte.ts';
	import DruckBlatt from './DruckBlatt.svelte';
	import Notizen from './Notizen.svelte';

	/*
	 * Rezept für die Lagerküche (H8 Runde 2): Mengen groß und zum Abhaken,
	 * schon auf die gewählte Personenzahl umgerechnet.
	 */
	let {
		rezept: r,
		personen,
		fuer,
		bunt
	}: { rezept: Rezept; personen: number; fuer?: string; bunt: boolean } = $props();
	const enthaelt = $derived(r.allergene.map((id) => `${allergenName(id)}, ${id}`).join('; '));
	const bild = $derived(bunt && r.bild ? r.bild : null);
</script>

<svelte:head>
	{#if bild}<link rel="preload" as="image" href={asset(rezeptBildPfad(bild))} />{/if}
</svelte:head>

<DruckBlatt art="Rezept" {bunt} anleitung>
	{#if bild}<div class="bild gericht"><img src={asset(rezeptBildPfad(bild))} alt="" /></div>{/if}
	<h1 class:mit-bild={!!bild}>{r.name}</h1>
	{#if r.beschreibung}<p class="kurz">{r.beschreibung}</p>{/if}
	<ul class="fakten">
		<li>
			<Icon name="users" groesse={18} />Für {fuer ??
				`${personen} ${personen === 1 ? 'Person' : 'Personen'}`}
		</li>
		{#if r.dauer}<li><Icon name="clock" groesse={18} />Etwa {r.dauer} Minuten</li>{/if}
		{#if r.vegan || r.vegetarisch}<li>
				<Icon name="check" groesse={18} />{r.vegan ? 'Vegan' : 'Vegetarisch'}
			</li>{/if}
	</ul>
	<div class="spalten kueche">
		<div>
			<h2>Zutaten</h2>
			<ul class="zutaten">
				{#each r.zutaten as z, i (i)}<li>
						<span class="kasten"></span><b>{rezeptMenge(z.menge * personen, z.einheit)}</b>
						<span>{z.name}</span>
					</li>{/each}
			</ul>
		</div>
		<div>
			<h2>Zubereitung</h2>
			{#if r.zubereitung.length}
				<ol class="schritte">
					{#each r.zubereitung as s, i (i)}<li><b>{i + 1}</b><span>{s}</span></li>{/each}
				</ol>
			{:else}<p class="ohne">Noch keine Schritte eingetragen.</p>{/if}
		</div>
	</div>
	{#if enthaelt || r.tipp}
		<div class="merke">
			{#if enthaelt}<p class="allergene">
					<b>Allergene:</b>
					{enthaelt}. Vor dem Kochen mit der Kinderliste vergleichen.
				</p>{/if}
			{#if r.tipp}<p><b>Tipp:</b> {r.tipp}</p>{/if}
		</div>
	{/if}
	{#if r.quelle}<p class="quelle">Quelle: {r.quelle}</p>{/if}
	<Notizen />
</DruckBlatt>

<style>
	.gericht {
		height: 50mm !important;
	}
	.gericht img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 82%;
	}
	.kueche {
		grid-template-columns: 77mm minmax(0, 1fr) !important;
	}
	.zutaten {
		margin-top: 2.5mm !important;
	}
	.zutaten li {
		display: grid;
		grid-template-columns: 4mm 23mm minmax(0, 1fr);
		gap: 2.5mm;
		align-items: baseline;
		padding: 2mm 0;
		border-top: 0.25mm solid var(--haarlinie);
		font-size: 12.5pt;
	}
	.zutaten .kasten {
		margin: 0;
		align-self: center;
	}
	.zutaten b {
		font-size: 14pt;
	}
	.merke {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 5mm;
		margin-top: 6mm;
		break-inside: avoid;
	}
	.merke p {
		padding: 3.5mm 4mm !important;
		border: 0.4mm solid var(--ton-rand);
		border-radius: 2.5mm;
		background: var(--ton-flaeche);
		font-size: 11.5pt;
	}
	:global(.druckblatt.bunt) .merke .allergene {
		border-color: #e0a800;
		background: #fff1c9;
	}
</style>
