<script lang="ts">
	import { resolve } from '$app/paths';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { demo, glRechtFehlt, wechselVorschlagen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { jahreswechselVorschlaege } from '#lib/verwaltung/gruppen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Jahreswechsel-Ansicht einer Gruppe (Paket 3, Task 4, Spez. §2): Kinder,
	 * die laut Geburtsdatum aus dem Altersbereich der Gruppe herausgewachsen
	 * sind, mit Vorschlag für die passende Zielgruppe. Die Zeile bleibt auch
	 * nach dem Vorschlagen stehen (zeigt dann die Marke statt des Knopfs),
	 * damit „Macht nicht weiter?“ weiter erreichbar ist.
	 */
	let { gruppe, stichtag }: { gruppe: Verwaltungsgruppe; stichtag: string } = $props();
	// Ohne Recht „Gruppenwechsel“ (Paket 5b Task 6): nur ansehen, kein „Wechsel vorschlagen“.
	const gesperrt = $derived(glRechtFehlt('wechsel'));

	const vorschlaege = $derived(
		jahreswechselVorschlaege(demo.kinder, demo.gruppen, gruppe.id, stichtag)
	);

	const offenerWechsel = (kindId: string) => demo.wechsel.find((w) => w.kindId === kindId);

	function vorschlagen(kindId: string, zielId: string, zielName: string) {
		if (wechselVorschlagen(kindId, gruppe.id, zielId, stichtag, true))
			melden(`Wechsel vorgeschlagen. Die Leitung der Gruppe ${zielName} nimmt an.`);
		else melden('Der Wechsel ist so nicht möglich.');
	}
</script>

<section aria-labelledby="jahreswechsel-titel">
	<!-- User 30.11.: Erklärsatz hinter ⓘ. -->
	<div class="titelzeile">
		<h2 class="abschnitt" id="jahreswechsel-titel">Neues Jungscharjahr</h2>
		<Erklaerung
			titel="Neues Jungscharjahr"
			text="Hier stehen Kinder, die laut Geburtsdatum schon zu alt für die Gruppe {gruppe.name} sind. Schlag ihnen den Wechsel in die passende Gruppe vor, oder melde, wenn sie nicht weitermachen."
		/>
	</div>

	{#if vorschlaege.length === 0}
		<p class="ruhig">Gerade wächst niemand aus der Gruppe {gruppe.name} heraus.</p>
	{:else}
		<ul class="liste">
			{#each vorschlaege as { kind, alter, ziel } (kind.id)}
				{@const wechsel = offenerWechsel(kind.id)}
				<li class="eintrag">
					<div class="text">
						<strong>{kind.vorname} {kind.nachname}</strong>
						<span class="meta"
							>{alter} Jahre{#if ziel}
								· passt zu Gruppe {ziel.name}{/if}</span
						>
					</div>
					<div class="knoepfe">
						{#if wechsel}
							<span class="marke"
								>Wechsel zu {demo.gruppen.find((g) => g.id === wechsel.nachGruppe)?.name ??
									wechsel.nachGruppe} vorgeschlagen</span
							>
						{:else if ziel && !gesperrt}
							<ErfolgKnopf
								art="senden"
								ansage="Wechsel vorgeschlagen"
								variante="haupt"
								onaktion={() => vorschlagen(kind.id, ziel.id, ziel.name)}
								>Wechsel vorschlagen<span class="unsichtbar">
									für {kind.vorname} {kind.nachname}</span
								></ErfolgKnopf
							>
						{:else if !ziel}
							<span class="hinweis">keine passende Gruppe</span>
						{/if}
						<a
							href={resolve('/leitung/gruppe/[kind]', { kind: kind.id })}
							class="macht-nicht-weiter"
						>
							Macht nicht weiter?<span class="unsichtbar"> ({kind.vorname} {kind.nachname})</span>
						</a>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	{#if gesperrt && vorschlaege.length}<NichtFreigeschaltet />{/if}
	<p class="hinweis-unten">Die Eltern bekommen die Bitte „Daten noch aktuell?“.</p>
</section>

<style>
	.abschnitt {
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-3);
	}
	.ruhig {
		margin: 0;
		color: var(--text-leise);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.eintrag {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.meta {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.marke {
		padding: 3px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.hinweis {
		color: var(--text-leise);
		font-size: 14px;
	}
	.macht-nicht-weiter {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-1);
		color: var(--akzent);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	.hinweis-unten {
		margin: var(--abstand-5) 0 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
