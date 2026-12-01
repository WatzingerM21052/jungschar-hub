<script lang="ts">
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { sichtbarerPapierkorb, wiederherstellen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { papierkorbRestTage } from '#lib/verwaltung/loeschen.ts';
	import type { Papierkorbeintrag } from '#lib/verwaltung/modell.ts';
	import { istAdmin } from '#lib/verwaltung/rechte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Teil „Papierkorb“ der Verwaltung (Paket 5a, Spez. §5): Gelöschtes bleibt
	 * 30 Tage hier. Wiederherstellen darf nur der Admin, egal wer gelöscht hat
	 * (global constraints), ohne Rückfrage, denn es macht nichts kaputt.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const admin = $derived(istAdmin(ich()));
	const eintraege = $derived(sichtbarerPapierkorb(heute));

	function wasText(e: Papierkorbeintrag): string {
		if (e.art === 'kind') {
			const k = e.kinder[0]?.kind;
			return k ? `Kind ${k.vorname} ${k.nachname}` : 'Kind';
		}
		const name = `Gruppe ${e.gruppe?.name ?? ''}`.trim();
		const n = e.kinder.length;
		if (n === 0) return name;
		return `${name} samt ${n === 1 ? '1 Kind' : `${n} Kindern`}`;
	}

	const restText = (e: Papierkorbeintrag) => {
		const n = papierkorbRestTage(e, heute);
		return n === 1 ? 'noch 1 Tag' : `noch ${n} Tage`;
	};

	/** Gibt es inzwischen eine Gruppe oder ein Kind mit derselben Kennung? */
	const kennungVergeben = (e: Papierkorbeintrag) =>
		(!!e.gruppe && demo.gruppen.some((g) => g.id === e.gruppe!.id)) ||
		e.kinder.some((s) => demo.kinder.some((k) => k.id === s.kind.id));

	function zurueckholen(e: Papierkorbeintrag) {
		const was = wasText(e);
		if (kennungVergeben(e)) {
			melden('Das geht nicht mehr, weil es inzwischen einen Eintrag mit gleicher Kennung gibt.');
			return;
		}
		if (wiederherstellen(e.id, heute)) melden(`${was} ist wiederhergestellt.`);
		else melden('Das war nicht möglich.');
	}
</script>

<div class="papierkorb">
	<div class="satz">
		<span>Gelöschtes bleibt 30 Tage hier und ist danach endgültig weg.</span>
		<!-- Design-Runde B2 (L-48): „Wiederherstellen kann nur der Admin“ steht im ⓘ. -->
		{#if !admin}<Erklaerung begriff="papierkorb" />{/if}
	</div>

	{#if eintraege.length === 0}
		<Leer titel="Der Papierkorb ist leer" />
	{:else}
		<ul class="liste">
			{#each eintraege as e (e.id)}
				<li class="zeile">
					<div class="text">
						<strong>{wasText(e)}</strong>
						<span class="info">gelöscht am {datumText(e.geloeschtAm)} von {e.vonName}</span>
						<span class="info">{restText(e)}</span>
					</div>
					{#if admin}
						<ErfolgKnopf
							art="wiederherstellen"
							ansage="Wiederhergestellt"
							aria-label="Wiederherstellen: {wasText(e)}"
							onaktion={() => zurueckholen(e)}>Wiederherstellen</ErfolgKnopf
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.papierkorb {
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
	}
	.satz {
		margin: 0;
	}
	.liste {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.zeile :global(.knopf) {
		margin-left: auto;
	}
	.text {
		flex: 1 1 220px;
		min-width: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
</style>
