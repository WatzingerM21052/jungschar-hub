<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import Zeile from '#lib/components/Zeile.svelte';
	import VertretungStatus from '#lib/components/minis/VertretungStatus.svelte';
	import { gottesdienstKommend, type PlanGottesdienst } from '#lib/demo/minis.ts';
	import { meldungZurueckziehen } from '#lib/demo/minisAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		gottesdiensteDerWoche,
		type Dienstwoche,
		type Vertretung
	} from '#lib/minis/dienstwochen.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';

	/*
	 * Die Gottesdienste einer Woche auf /minis (D3, Spez. §3.1): je
	 * Gottesdienst eine Zeile mit Datumsmarke im Ton der Zeit im Kirchenjahr,
	 * darunter bzw. daneben je eigenem Mini „… kann nicht“ (Umriss) oder der
	 * Status mit „Zurückziehen“. Die Rückfrage zu „kann nicht“ stellt die
	 * Seite (`onkannNicht`).
	 */
	let {
		w,
		mitKnoepfen,
		eigeneMinis,
		gottesdienste,
		jetzt,
		fuerKind,
		name,
		onkannNicht
	}: {
		w: Dienstwoche;
		mitKnoepfen: boolean;
		/** Alle eigenen Mini-Kinder, auch ehemalige. */
		eigeneMinis: string[];
		gottesdienste: PlanGottesdienst[];
		jetzt: string;
		fuerKind: boolean;
		name: (id: string | undefined) => string;
		onkannNicht: (w: Dienstwoche, g: PlanGottesdienst, mini: string) => void;
	} = $props();

	const mehrereMinis = $derived(eigeneMinis.length > 1);
	const eigene = $derived(w.minis.filter((id) => eigeneMinis.includes(id)));
	const kommend = (g: PlanGottesdienst) => gottesdienstKommend(g, jetzt);
	const meldungVon = (w: Dienstwoche, g: PlanGottesdienst, mini: string) =>
		demo.vertretungen.find(
			(v) => v.dienstwocheId === w.id && v.gottesdienstId === g.id && v.von === mini
		);
	const kannNichtText = (mini: string) =>
		fuerKind ? `${name(mini)} kann nicht` : 'Ich kann nicht';
	function meldungZurueck(v: Vertretung) {
		const umkehr = meldungZurueckziehen(v.id);
		if (umkehr) melden('Abmeldung zurückgezogen.', { rueckgaengig: umkehr });
	}
</script>

<ul class="gottesdienste theme-karte">
	{#each gottesdiensteDerWoche(gottesdienste, w.beginn) as g (g.id)}
		{@const tag = g.start.slice(0, 10)}
		{@const zeilen = eigene.filter((mini) => meldungVon(w, g, mini) || (mitKnoepfen && kommend(g)))}
		<li class="gd" class:feiertag={g.feiertag}>
			<div class="gd-zeile">
				<Zeile titel={g.titel} text="{uhrzeit(g.start)} · {g.ort}">
					{#snippet vorne()}<Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} />{/snippet}
				</Zeile>
			</div>
			{#if zeilen.length}
				<div class="gd-aktionen">
					{#each zeilen as mini (mini)}
						{@const meldung = meldungVon(w, g, mini)}
						<div class="gd-mini">
							<!-- Der Knopf nennt den Namen schon: dann nur der Kreis. -->
							{#if mehrereMinis}<Namensmarke
									vorname={name(mini)}
									groesse={24}
									mitName={!!meldung}
								/>{/if}
							{#if meldung}
								<VertretungStatus v={meldung} {name} />
								{#if mitKnoepfen && !meldung.bestaetigt && kommend(g)}
									<ErfolgKnopf
										art="zurueckziehen"
										ansage="Zurückgezogen"
										variante="leise"
										aria-label="Abmeldung {fuerKind ? `von ${name(mini)} ` : ''}für {formatTag(
											g.start
										)} zurückziehen"
										onaktion={() => meldungZurueck(meldung)}>Zurückziehen</ErfolgKnopf
									>
								{/if}
							{:else}
								{@const text = kannNichtText(mini)}
								<Knopf
									aria-label="{text}: {formatTag(g.start)}"
									onclick={() => onkannNicht(w, g, mini)}>{text}</Knopf
								>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</li>
	{:else}
		<li class="leise keine">In dieser Woche stehen keine Gottesdienste im Kalender.</li>
	{/each}
</ul>

<style>
	/* Gottesdienste: weiße innere Fläche in der Bühne bzw. Karte (Spez. §3.1). */
	.gottesdienste {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.gd {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 0;
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.gd:first-child {
		border-top: none;
	}
	.gd-zeile {
		flex: 1;
		min-width: 0;
	}
	/* Knöpfe und Status am Handy unter dem Text, bündig mit ihm (Marke 48 + Abstände). */
	.gd-aktionen {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-2) var(--abstand-2)
			calc(var(--einzug, 48px) + var(--abstand-3) + var(--abstand-2));
		min-width: 0;
	}
	@media (min-width: 600px) {
		.gd {
			flex-direction: row;
			align-items: center;
		}
		.gd-aktionen {
			align-items: flex-end;
			padding: 0 var(--abstand-2) 0 0;
			max-width: 50%;
		}
	}
	.gd-mini {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-3);
		min-width: 0;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.keine {
		padding: var(--abstand-2) var(--abstand-3);
	}
	/* Feiertage wie am Papierplan rot hervorgehoben. */
	.feiertag :global(.titel) {
		color: var(--farbe-wappen-rot);
	}
</style>
