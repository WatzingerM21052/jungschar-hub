<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import DesignSkizze from '#lib/components/designs/DesignSkizze.svelte';
	import DesignWerkstatt from '#lib/components/designs/DesignWerkstatt.svelte';
	import {
		DESIGNS,
		design,
		designAngepasst,
		designSeitenFuerMich
	} from '#lib/darstellung/designs.svelte.ts';
	import { filterZu, filterZuSetzen } from '#lib/darstellung/filterwahl.svelte.ts';
	import { kartenbilder, kartenbilderSetzen } from '#lib/darstellung/kartenbilder.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { designSicht } from '#lib/demo/bereich.svelte.ts';

	/* Einstellungen, Bereich „Listen und Seiten“ (24.12.): wie kompakt, welches Design. */
	let offen = $state(false);
	const seiten = $derived(designSeitenFuerMich(designSicht()));
	const angepasst = $derived(seiten.filter((s) => designAngepasst(s)).length);
</script>

<div class="karte">
	<Schalter
		id="kartenbilder"
		label="Bilder auf den Karten"
		beschreibung="In den Listen der Ideenkiste. Beim Öffnen siehst du das Bild immer."
		bind:an={() => kartenbilder(), (an) => kartenbilderSetzen(an)}
	/>
	<div class="filterwahl">
		<Schalter
			id="filter-zu"
			label="Filter zum Aufklappen"
			beschreibung="Suche und Filter kompakt wie am Handy, zum Beispiel in der Ideenkiste"
			bind:an={() => filterZu(), (an) => filterZuSetzen(an)}
		/>
	</div>
</div>

<!-- Designs selbst gestalten (User 6.12.): die nicht gewählten Entwürfe als Wahl. -->
{#if !geraet.echt}
	<div class="karte designs-karte">
		<div class="faecher" aria-hidden="true">
			{#each seiten.slice(0, 3) as s, i (s)}
				<span class="fach" style="--i:{i}"><DesignSkizze schluessel="{s}:{design(s)}" klein /></span
				>
			{/each}
		</div>
		<div class="designs-text">
			<strong>{seiten.length} Bereiche zum Gestalten</strong>
			<span
				>{angepasst === 0 ? 'Alles im Standard.' : `${angepasst} davon nach deinem Geschmack.`}
				{seiten.map((s) => DESIGNS[s].titel).join(', ')}.</span
			>
		</div>
		<button type="button" class="gestalten" onclick={() => (offen = true)}>
			<Icon name="sparkles" groesse={18} />Designs gestalten
		</button>
	</div>
	<DesignWerkstatt bind:offen />
{/if}

<style>
	.filterwahl {
		border-top: 1px solid var(--farbe-linie);
	}
	/* Am Handy klappen die Filter immer, dort gibt es nichts zu wählen. */
	@media (max-width: 719px) {
		.filterwahl {
			display: none;
		}
	}
	/* Design-Werkstatt: drei Skizzen wie ein aufgefächerter Stapel. */
	.designs-karte {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
	}
	.faecher {
		position: relative;
		width: 150px;
		height: 92px;
	}
	.fach {
		position: absolute;
		top: 8px;
		left: calc(var(--i) * 30px);
		width: 96px;
		height: 60px;
		border-radius: 10px;
		overflow: hidden;
		background: var(--flaeche);
		box-shadow:
			0 8px 18px rgba(21, 40, 42, 0.14),
			0 0 0 1px var(--farbe-linie);
		rotate: calc((var(--i) - 1) * 6deg);
		z-index: calc(3 - var(--i));
	}
	.designs-text {
		display: grid;
		gap: 4px;
	}
	.designs-text span {
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.gestalten {
		grid-column: 1 / -1;
		justify-self: start;
	}
	@media (prefers-reduced-motion: no-preference) {
		.fach {
			animation: faechern 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--i) * 0.08s);
		}
	}
	@keyframes faechern {
		from {
			opacity: 0;
			rotate: 0deg;
			left: 30px;
		}
	}
	@media (max-width: 420px) {
		.designs-karte {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
