<script lang="ts">
	import { allergene } from '#lib/allergene.ts';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import { allergenZeilen, kinderText, type KuechenZahlen } from '#lib/kueche.ts';

	/*
	 * Küchenübersicht einer Aktion, nur Zahlen. Dieselbe Karte für die Testversion
	 * und echte Konten, in den drei Ansichten des Leitstands.
	 */
	let {
		zahlen: z,
		form,
		onnamen
	}: {
		zahlen: KuechenZahlen;
		form: 'leitstand' | 'buehne' | 'tagesblatt';
		onnamen: () => void;
	} = $props();
	const zeilen = $derived(allergenZeilen(z));
	const ohneAllergie = $derived(z.gesamt - z.ohneAngabe - z.mitAllergie);
</script>

<section class="kueche form-{form}" aria-labelledby="kueche-titel">
	{#if form === 'tagesblatt'}<span class="klebe" aria-hidden="true"></span>{/if}
	<h2 id="kueche-titel">
		{form === 'leitstand'
			? 'Küchenübersicht'
			: form === 'buehne'
				? 'Küchenzettel'
				: `Für ${kinderText(z.gesamt)} kochen`}
	</h2>
	{#if z.gesamt === 0}
		<p class="leise">Noch niemand hat einen fixen Platz.</p>
	{:else}
		{#if z.ohneAngabe > 0}
			<InfoBox art="fehlt" titel="{kinderText(z.ohneAngabe)} ohne Angaben"
				>Die Notfallkarte fehlt oder ist nicht lesbar. Frag bitte nach Allergien, bevor ihr kocht.</InfoBox
			>
		{/if}
		<!-- Ohne eine einzige Karte gibt es nichts zu zählen: Nullen sähen wie „keine Allergien“ aus. -->
		{#if z.ohneAngabe < z.gesamt}
			<h3>Ernährung</h3>
			<ul class="kacheln">
				<li><strong>{z.ernaehrung.alles}</strong>isst alles</li>
				<li class="gruen"><strong>{z.ernaehrung.vegetarisch}</strong>vegetarisch</li>
				<li class="gruen"><strong>{z.ernaehrung.vegan}</strong>vegan</li>
			</ul>
			{#if z.ernaehrung.offen > 0}
				<p class="leise">Bei {z.ernaehrung.offen} fehlt die Ernährung auf der Notfallkarte.</p>
			{/if}

			<div class="titelzeile">
				<h3>Allergien und Unverträglichkeiten</h3>
				<!-- Design-Runde B2 (L-35): statt Infokasten am Ende, ohne „LMIV“. -->
				<Erklaerung begriff="allergenCodes" label="Allergen-Codes">
					<dl class="codes">
						{#each allergene as a (a.id)}
							<div>
								<dt>{a.id}</dt>
								<dd>{a.name}</dd>
							</div>
						{/each}
					</dl>
				</Erklaerung>
			</div>
			{#if zeilen.length === 0}
				<p class="leise">Auf den Notfallkarten ist keine Allergie angekreuzt.</p>
			{:else if form === 'buehne'}
				<ul class="allergen-kacheln">
					{#each zeilen as a (a.id)}
						<li>
							<span class="code">{a.id}</span><span>{a.name}</span><strong>{a.anzahl}</strong>
						</li>
					{/each}
				</ul>
			{:else if form === 'tagesblatt'}
				<p class="achtung">
					<strong class="etikett">Achtung bei</strong>
					{#each zeilen as a, i (a.id)}{i ? ' · ' : ''}{a.name} <b>{a.anzahl}</b>{/each}
				</p>
			{:else}
				<table>
					<caption class="unsichtbar">Allergene mit Anzahl der Kinder</caption>
					<thead>
						<tr><th scope="col">Allergen</th><th scope="col" class="zahl">Kinder</th></tr>
					</thead>
					<tbody>
						{#each zeilen as a (a.id)}
							<tr>
								<td><span class="code">{a.id}</span> {a.name}</td>
								<td class="zahl">{a.anzahl}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		{/if}
		<p class="leise">
			{#if ohneAllergie > 0 && zeilen.length > 0}{kinderText(ohneAllergie)} ohne angekreuzte Allergie.{/if}
			{#if z.wartend > 0}Die Warteliste ({z.wartend}) zählt nicht mit.{/if}
		</p>
		{#if z.hinweise > 0}
			<p class="hinweis">
				<Icon name="info" groesse={18} /><span
					>Bei {kinderText(z.hinweise).replace(/Kinder$/, 'Kindern')} steht ein Hinweis oder Medikament
					auf der Notfallkarte. Schau dort nach.</span
				>
			</p>
		{/if}
		<div class="fuss">
			<button type="button" aria-haspopup="dialog" onclick={onnamen}
				><Icon name="lock" groesse={16} />Namen für die Küche zeigen</button
			>
			<p class="leise klein">Nur bei Bedarf, z. B. beim Ausgeben des Essens. Wird festgehalten.</p>
		</div>
	{/if}
</section>

<style>
	.kueche {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	h3 {
		margin: var(--abstand-1) 0 0;
		font-size: var(--text-h3);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.leise:empty {
		display: none;
	}
	.klein {
		font-size: var(--text-klein);
	}
	.hinweis {
		display: flex;
		gap: var(--abstand-2);
		margin: 0;
		font-size: var(--text-mittel);
	}
	.hinweis :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	/* Große Zahlen wie ein Küchenzettel, grün für fleischlos. */
	.kacheln {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.kacheln li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--abstand-3) var(--abstand-2);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text-leise);
		font-size: var(--text-klein);
		font-weight: 700;
		text-align: center;
	}
	.kacheln strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 2.2rem; /* Kennzahl, keine Überschrift */
		line-height: 1;
		color: var(--text);
	}
	.kacheln .gruen {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.kacheln .gruen strong {
		color: var(--erfolg);
	}
	.titelzeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-2);
	}
	.codes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--abstand-1) var(--abstand-3);
		margin: 0;
	}
	.codes div {
		display: flex;
		gap: var(--abstand-2);
	}
	.codes dt {
		min-width: 1.2em;
		font-weight: 700;
		color: var(--text);
	}
	.codes dd {
		margin: 0;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-lesen);
	}
	th {
		padding: 0 0 var(--abstand-1);
		font-size: var(--text-etikett);
		text-align: left;
		color: var(--text-leise);
	}
	td {
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
		vertical-align: top;
	}
	td + td,
	th + th {
		padding-left: var(--abstand-3);
	}
	.zahl {
		text-align: right;
		font-variant-numeric: tabular-nums;
		font-weight: 700;
	}
	.code {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		margin-right: var(--abstand-1);
		border-radius: var(--radius-klein);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.fuss {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.fuss button {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	/* B „Aktionsbühne“: Zettel in Papierfarbe. */
	.form-buehne {
		background: var(--papier);
		border-color: var(--papier-rand);
	}
	.form-buehne .kacheln strong {
		font-size: 2.1rem;
	}
	.allergen-kacheln {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.allergen-kacheln li {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--papier-rand);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		font-size: var(--text-mittel);
	}
	.allergen-kacheln .code {
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 8px;
		background: #f1e7d2;
		color: #6e5226;
	}

	/* C „Tagesblatt“: ruhig wie ein ausgedrucktes Blatt, mit Klebestreifen. */
	.form-tagesblatt {
		position: relative;
		rotate: 0.6deg;
		background: var(--papier);
		border-color: var(--papier-rand);
		border-radius: 6px;
		box-shadow: 0 18px 40px rgba(21, 40, 42, 0.1);
	}
	.form-tagesblatt .kacheln {
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
	}
	.form-tagesblatt .kacheln li {
		flex-direction: row;
		align-items: baseline;
		justify-content: flex-start;
		gap: var(--abstand-3);
		padding: var(--abstand-2) 0;
		border-bottom: 1px solid var(--papier-rand);
		border-radius: 0;
		background: none;
	}
	.klebe {
		position: absolute;
		top: -12px;
		left: 50%;
		width: 110px;
		height: 24px;
		margin-left: -55px;
		background: rgba(161, 125, 73, 0.28);
		rotate: -2deg;
	}
	.achtung {
		margin: 0;
		font-size: var(--text-lesen);
		line-height: 1.7;
	}
	.etikett {
		display: block;
		font-size: var(--text-etikett);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--zweit-text);
	}
	@media (max-width: 599px) {
		.form-tagesblatt {
			rotate: none;
		}
	}
</style>
