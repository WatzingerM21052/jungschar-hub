<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import type { Fundstueck } from '#lib/demo/fundbuero.ts';
	import { demo, fundAustragen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	let auswahl = $state<Fundstueck | null>(null);
	let frageOffen = $state(false);

	// Leitung: abgeholte Fundstücke austragen (mit Bestätigung).
	let austragen = $state<Fundstueck | null>(null);
	let austragenOffen = $state(false);
	const leitung = $derived(demo.rolle === 'leitung');

	function melde() {
		if (!auswahl) return;
		demo.fundGemeldet.push(auswahl.id);
		melden(`Gemeldet: ${auswahl.was}. Die Leitung meldet sich wegen der Übergabe.`);
	}
	const datum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'long' });
</script>

<svelte:head><title>Fundbüro · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Fundbüro"
	untertitel="Liegen gebliebene Sachen von Gruppenstunden und Ausflügen."
/>

<InfoBox
	>Hier gibt es nur Fotos von Gegenständen, nie von Personen oder Namensschildern. Fundstücke
	bleiben hier, bis sie abgeholt sind.</InfoBox
>

{#if demo.fundstuecke.length === 0}
	<div class="abstand">
		<Leer titel="Das Fundbüro ist leer" text="Alles ist wieder bei seinen Besitzer*innen." />
	</div>
{/if}

<ul class="raster">
	{#each demo.fundstuecke as f (f.id)}
		<li class="karte">
			<div class="bild" style="--farbe: {f.farbe}" aria-hidden="true">
				<span>{f.was.slice(0, 1)}</span>
			</div>
			<div class="text">
				<h2>{f.was}</h2>
				<p>{f.beschreibung}</p>
				<p class="leise">{f.wo} · gefunden am {datum.format(new Date(f.gefunden + 'T12:00'))}</p>
			</div>
			{#if leitung}
				{#if demo.fundGemeldet.includes(f.id)}
					<p class="status">Eine Familie hat sich gemeldet. Bitte die Übergabe vereinbaren.</p>
				{/if}
				<button
					type="button"
					class="austragen"
					onclick={() => {
						austragen = f;
						austragenOffen = true;
					}}>Abgeholt, austragen</button
				>
			{:else if demo.fundGemeldet.includes(f.id)}
				<p class="status">
					Danke! Die Leitung meldet sich wegen der Übergabe.
					<button
						type="button"
						class="link"
						onclick={() => (demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== f.id))}
						>Rückgängig</button
					>
				</p>
			{:else}
				<button
					type="button"
					class="gehoert"
					onclick={() => {
						auswahl = f;
						frageOffen = true;
					}}>Das gehört uns!</button
				>
			{/if}
		</li>
	{/each}
</ul>

<Bestaetigung
	bind:offen={frageOffen}
	titel="Gehört das euch?"
	bestaetigenText="Ja, das gehört uns"
	onbestaetigen={melde}
>
	{#if auswahl}<strong>{auswahl.was}</strong> ({auswahl.beschreibung}). Die Leitung bekommt eine
		Nachricht und vereinbart mit euch die Übergabe.{/if}
</Bestaetigung>

{#if austragen}
	<Bestaetigung
		bind:offen={austragenOffen}
		titel="Fundstück austragen?"
		bestaetigenText="Ja, austragen"
		onbestaetigen={() => {
			if (!austragen) return;
			fundAustragen(austragen.id);
			melden(`${austragen.was} ist ausgetragen.`);
		}}
	>
		<strong>{austragen.was}</strong> wurde abgeholt und verschwindet aus dem Fundbüro. Das Foto wird dabei
		gelöscht.
	</Bestaetigung>
{/if}

<style>
	.abstand {
		margin-top: 16px;
	}
	.austragen {
		min-height: 44px;
		padding: 0 16px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.raster {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
		gap: 14px;
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.bild {
		aspect-ratio: 4 / 3;
		border-radius: 18px;
		background: color-mix(in srgb, var(--farbe) 22%, #ffffff);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.bild span {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--schrift-anzeige);
		font-size: 30px;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 0 4px;
	}
	h2 {
		margin: 0 0 2px;
		font-size: 17px;
	}
	p {
		margin: 0;
	}
	.leise {
		font-size: 13px;
		color: var(--text-leise);
	}
	.gehoert {
		margin-top: auto;
		min-height: 44px;
		border: none;
		border-radius: var(--radius-pille);
		background: var(--akzent);
		color: #ffffff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.status {
		margin-top: auto;
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: 14px;
		padding: 10px 12px;
		font-size: 14px;
	}
	.link {
		border: none;
		background: none;
		padding: 0 0 0 6px;
		color: var(--akzent);
		text-decoration: underline;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
</style>
