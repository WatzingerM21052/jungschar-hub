<script lang="ts">
	import { onMount } from 'svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { archivDa, archivFehlt, archivLaden } from '#lib/echt/archiv.svelte.ts';
	import { kontoVerwaltet } from '#lib/echt/offen.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { randVerlauf } from '#lib/randVerlauf.ts';
	import { resolve } from '$app/paths';
	import { afterNavigate, replaceState } from '$app/navigation';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import AktionArchiv from '#lib/components/archiv/AktionArchiv.svelte';
	import FundArchiv from '#lib/components/archiv/FundArchiv.svelte';
	import GalerieArchiv from '#lib/components/archiv/GalerieArchiv.svelte';
	import InfoArchiv from '#lib/components/archiv/InfoArchiv.svelte';
	import TerminArchiv from '#lib/components/archiv/TerminArchiv.svelte';
	import ArchivZeitstrahl from '#lib/components/archiv/ArchivZeitstrahl.svelte';
	import ArchivJahrbuch from '#lib/components/archiv/ArchivJahrbuch.svelte';
	import ArchivKartei from '#lib/components/archiv/ArchivKartei.svelte';
	import {
		ARCHIV_BEREICHE,
		ARCHIV_ZUSATZ,
		archivBereichAus,
		type ArchivBereich
	} from '#lib/archiv.ts';
	import { listeMerken } from '#lib/listeMerken.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Seite „Archiv“ (Designplan 29.11., Variante A): Alles Vergangene an einem
	 * ruhigen Ort statt einer Leiste unten auf jeder Seite. Auf den Seiten führt
	 * ein Uhr-Symbol im Seitenkopf hierher, mit `?bereich=` vorgewählt. Infos
	 * gibt es nur für Familien und Leitung. Im echten Konto bestimmt der Server,
	 * wer Infos bekommt, und Termine hat dort nur die Verwaltung (Entscheidung 0025).
	 */
	const sichtbar: Partial<Record<ArchivBereich, () => boolean>> = {
		infos: () => geraet.echt || demo.rolle === 'eltern' || demo.rolle === 'leitung',
		termine: () => !geraet.echt || kontoVerwaltet()
	};
	const bereiche = $derived(ARCHIV_BEREICHE.filter((b) => sichtbar[b.id]?.() ?? true));
	const da = $derived(!geraet.echt || archivDa());
	onMount(() => {
		if (geraet.echt) void archivLaden();
	});
	let gewaehlt = $state<ArchivBereich>('termine');
	const bereich = $derived(bereiche.some((b) => b.id === gewaehlt) ? gewaehlt : bereiche[0].id);
	/* Zeitstrahl: eingeblendete Bereiche (`null` = alle); Jahrbuch und Karteikasten: Register (`null` = alles). */
	let auswahl = $state<ArchivBereich[] | null>(null);
	let register = $state<ArchivBereich | null>(null);

	listeMerken(
		() => ({ bereich: gewaehlt, auswahl, register }),
		(s) => ({ bereich: gewaehlt, auswahl, register } = s)
	);

	/*
	 * Designs: „Zeitstrahl“ (Standard seit 13.12., alles auf einer Linie),
	 * „Jahrbuch“ (Buch mit Registerlaschen), „Karteikasten“ (Trennkarten,
	 * liniertes Papier) und die drei von 6.12.: „Reiter“ (Umschalter oben),
	 * „Aktenschrank“ (Schubladen links) und „Kacheln“.
	 */
	const form = $derived(design('archiv'));
	const ZUSATZ = ARCHIV_ZUSATZ;

	// `?bereich=` vom Uhr-Symbol wählt den Reiter, danach verschwindet der
	// Parameter wieder aus der Adresse (wie auf /minis und /leitung/minis).
	afterNavigate(({ to }) => {
		const wahl = to?.url.searchParams.get('bereich');
		if (!wahl) return;
		gewaehlt = archivBereichAus(wahl);
		auswahl = [bereich];
		register = bereich;
		try {
			replaceState(resolve('/archiv'), {});
		} catch {
			// Router noch nicht bereit: Die Adresse bleibt, sonst ändert sich nichts.
		}
	});
</script>

<svelte:head><title>Archiv · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Archiv"
	untertitel="Vergangenes und Erledigtes zum Nachschauen, mit Suche."
	schmal
/>

{#if archivFehlt()}
	<div class="abstand">
		<InfoBox art="fehlt" titel="Der Server antwortet gerade nicht">
			{da ? 'Vielleicht fehlt hier das Neueste.' : 'Darum fehlt hier das Archiv.'}
			<Knopf onclick={() => void archivLaden()}>Noch einmal versuchen</Knopf>
		</InfoBox>
	</div>
{:else if !da}
	<div class="abstand"><Ladegeruest /></div>
{/if}
{#if da}
	<div class="archiv-seite">
		{#if form === 'reiter'}
			<div {@attach randVerlauf} class="werkzeug">
				<Umschalter
					bezeichnung="Bereich des Archivs"
					optionen={bereiche.map((b) => ({ id: b.id, label: b.label }))}
					bind:wert={() => bereich, (b) => (gewaehlt = b)}
				/>
			</div>
		{/if}

		{#snippet inhalt()}
			{#key bereich}
				{#if bereich === 'termine'}
					<TerminArchiv />
				{:else if bereich === 'aktionen'}
					<AktionArchiv />
				{:else if bereich === 'infos'}
					<InfoArchiv />
				{:else if bereich === 'galerie'}
					<GalerieArchiv />
				{:else}
					<FundArchiv />
				{/if}
			{/key}
		{/snippet}

		{#if form === 'zeitstrahl'}
			<ArchivZeitstrahl {bereiche} bind:auswahl />
		{:else if form === 'jahrbuch'}
			<ArchivJahrbuch {bereiche} bind:register />
		{:else if form === 'kartei'}
			<ArchivKartei {bereiche} bind:register />
		{:else if form === 'schrank'}
			<div class="schrank">
				<div class="schubladen" role="group" aria-label="Bereich des Archivs">
					{#each bereiche as b (b.id)}
						<button
							type="button"
							class="schublade"
							aria-pressed={bereich === b.id}
							onclick={() => (gewaehlt = b.id)}
						>
							<span class="schild"><Icon name={ZUSATZ[b.id].icon} groesse={16} />{b.label}</span>
							<span class="griff" aria-hidden="true"></span>
						</button>
					{/each}
				</div>
				<div class="schrank-inhalt">{@render inhalt()}</div>
			</div>
		{:else if form === 'kacheln'}
			<div class="kacheln" role="group" aria-label="Bereich des Archivs">
				{#each bereiche as b (b.id)}
					<button
						type="button"
						class={['kachel', `k-${b.id}`]}
						aria-pressed={bereich === b.id}
						onclick={() => (gewaehlt = b.id)}
					>
						<span class="kachel-symbol" aria-hidden="true"
							><Icon name={ZUSATZ[b.id].icon} groesse={24} /></span
						>
						<strong>{b.label}</strong>
						<span class="kachel-text">{ZUSATZ[b.id].text}</span>
					</button>
				{/each}
			</div>
			{@render inhalt()}
		{:else}
			{@render inhalt()}
		{/if}
	</div>
{/if}

<style>
	.abstand {
		margin-top: var(--abstand-4);
	}
	/*
	 * Farbe je Bereich, für alle Designs gleich (roter Faden): Termine Petrol,
	 * Aktionen Beere, Infos Goldbraun, Galerie Grün, Fundbüro Violett. Nachts
	 * hellere Töne mit genug Kontrast auf dunklem Grund.
	 */
	.archiv-seite {
		--ton-termine: var(--akzent);
		--ton-aktionen: #a3285e;
		--ton-infos: #8a6a2f;
		--ton-galerie: #3b7a3f;
		--ton-fundbuero: #6b3fa0;
	}
	:global(:root[data-modus='dunkel']) .archiv-seite {
		--ton-aktionen: #e889b4;
		--ton-infos: #dcbb7c;
		--ton-galerie: #92c995;
		--ton-fundbuero: #c3a5ea;
	}
	.werkzeug {
		overflow-x: auto;
		scrollbar-width: none;
	}

	/* Aktenschrank: Schubladen aus Holz, die offene ist hell und hervorgehoben. */
	.schrank {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	@media (min-width: 900px) {
		.schrank {
			grid-template-columns: 230px minmax(0, 1fr);
			gap: var(--abstand-5);
		}
	}
	.schubladen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: linear-gradient(#8a6a3c, #6f5430);
		box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.15);
	}
	@media (min-width: 900px) {
		.schubladen {
			flex-direction: column;
			flex-wrap: nowrap;
			position: sticky;
			top: calc(var(--kopf-hoehe) + var(--abstand-3));
		}
	}
	.schublade {
		flex: 1 1 140px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-3) 10px;
		border: 1px solid rgb(0 0 0 / 0.25);
		border-radius: 6px;
		background: linear-gradient(#c9a26b, #b08850);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.35),
			0 2px 0 rgb(0 0 0 / 0.2);
		color: #3b2a12;
		font: inherit;
		cursor: pointer;
		transition:
			background-color 0.15s,
			box-shadow 0.15s;
	}
	.schublade:hover {
		background: linear-gradient(#d4b07a, #bb945c);
	}
	.schublade[aria-pressed='true'] {
		background: linear-gradient(#fbf3e2, #efe0c0);
		box-shadow:
			inset 0 0 0 2px #f6c453,
			0 4px 10px rgb(0 0 0 / 0.3);
	}
	.schild {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 12px;
		border: 1px solid #a17d49;
		border-radius: 3px;
		background: #fffaf0;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.griff {
		width: 46px;
		height: 6px;
		border-radius: 3px;
		background: linear-gradient(#e6e1d6, #8f877a);
		box-shadow: 0 1px 1px rgb(0 0 0 / 0.35);
	}
	@media (min-width: 900px) {
		.schublade {
			flex: none;
		}
	}
	.schrank-inhalt {
		min-width: 0;
	}

	/* Kacheln: je Bereich eine Kachel mit Symbol und Satz. */
	.kacheln {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr));
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-5);
	}
	.kachel {
		--ton: var(--ton-termine);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 4px;
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.k-aktionen {
		--ton: var(--ton-aktionen);
	}
	.k-infos {
		--ton: var(--ton-infos);
	}
	.k-galerie {
		--ton: var(--ton-galerie);
	}
	.k-fundbuero {
		--ton: var(--ton-fundbuero);
	}
	.kachel:hover {
		border-color: var(--ton);
	}
	.kachel[aria-pressed='true'] {
		border-color: var(--ton);
		background: color-mix(in srgb, var(--ton) 9%, var(--flaeche));
	}
	.kachel-symbol {
		margin-bottom: 4px;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 14px;
		background: color-mix(in srgb, var(--ton) 14%, var(--flaeche));
		color: var(--ton);
	}
	.kachel[aria-pressed='true'] .kachel-symbol {
		background: var(--ton);
		color: var(--akzent-text);
	}
	@media (max-width: 559px) {
		.kachel {
			display: grid;
			grid-template-columns: 36px minmax(0, 1fr);
			column-gap: var(--abstand-2);
		}
		.kachel {
			align-items: center;
		}
		.kachel-symbol {
			width: 36px;
			height: 36px;
			margin: 0;
		}
		.kachel-text {
			display: none;
		}
	}
	.kachel-text {
		font-size: 13px;
		line-height: 1.35;
		color: var(--text-leise);
	}
	/* Aktenschrank nachts: dunkles Holz, das offene Fach als Nachtpapier, Schild gedämpft. */
	:global(:root[data-modus='dunkel']) .schubladen {
		background: linear-gradient(#4a3720, #33250f);
	}
	:global(:root[data-modus='dunkel']) .schublade {
		background: linear-gradient(#6d5032, #5a4027);
		color: #f1e7d2;
	}
	:global(:root[data-modus='dunkel']) .schublade:hover {
		background: linear-gradient(#7a5a39, #65482c);
	}
	:global(:root[data-modus='dunkel']) .schublade[aria-pressed='true'] {
		background: var(--papier);
		box-shadow:
			inset 0 0 0 2px var(--hinweis),
			0 4px 10px rgb(0 0 0 / 0.4);
	}
	:global(:root[data-modus='dunkel']) .schild {
		background: #e2d8bf;
		color: #3b2a12;
	}
</style>
