<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';
	import { farbStil } from './farben.ts';
	import { ausgabeKurz, type RegalEintrag } from './text.ts';

	/*
	 * Das Regal (Rework P9c, Spez. §5): Buchrücken der Ausgaben einer Reihe
	 * (aktuell und künftig bzw. Archiv) als `tablist`. Die gewählte Ausgabe
	 * ist markiert, Pfeiltasten, Pos1 und Ende wechseln. Am Ende der Reihe
	 * steht z. B. „Archiv“ bzw. „Zurück zu aktuell“ (`ende`). Die Reihe
	 * scrollt am Handy in sich, die Seite nie waagrecht.
	 */
	let {
		eintraege,
		gewaehlt,
		onwaehlen,
		bezeichnung,
		panelId,
		tabId,
		ende
	}: {
		eintraege: readonly RegalEintrag[];
		gewaehlt: string | null;
		onwaehlen: (id: string) => void;
		bezeichnung: string;
		panelId: string;
		tabId: (id: string) => string;
		ende?: Snippet;
	} = $props();

	let reihe = $state<HTMLDivElement>();

	async function wechseln(index: number) {
		const e = eintraege[(index + eintraege.length) % eintraege.length];
		if (!e) return;
		onwaehlen(e.id);
		await tick();
		document.getElementById(tabId(e.id))?.focus();
	}

	function taste(ev: KeyboardEvent) {
		const jetzt = eintraege.findIndex((e) => e.id === gewaehlt);
		const ziel =
			ev.key === 'ArrowRight' || ev.key === 'ArrowDown'
				? jetzt + 1
				: ev.key === 'ArrowLeft' || ev.key === 'ArrowUp'
					? jetzt - 1
					: ev.key === 'Home'
						? 0
						: ev.key === 'End'
							? eintraege.length - 1
							: null;
		if (ziel === null) return;
		ev.preventDefault();
		void wechseln(ziel);
	}

	// Der gewählte Buchrücken rückt ins Bild, ohne die Seite zu verschieben.
	$effect(() => {
		void gewaehlt;
		const knopf = reihe?.querySelector<HTMLElement>('[aria-selected="true"]');
		if (!reihe || !knopf) return;
		const r = reihe.getBoundingClientRect();
		const k = knopf.getBoundingClientRect();
		if (k.left < r.left) reihe.scrollLeft += k.left - r.left - 8;
		else if (k.right > r.right) reihe.scrollLeft += k.right - r.right + 8;
	});
</script>

<div class="regal" bind:this={reihe}>
	<div class="reihe" role="tablist" aria-label={bezeichnung} tabindex="-1" onkeydown={taste}>
		{#each eintraege as e (e.id)}
			{@const aktiv = e.id === gewaehlt}
			<button
				type="button"
				role="tab"
				id={tabId(e.id)}
				class="ruecken"
				class:aktiv
				class:entwurf={e.entwurf}
				aria-selected={aktiv}
				aria-controls={panelId}
				tabindex={aktiv ? 0 : -1}
				style={farbStil(e.zeit)}
				onclick={() => onwaehlen(e.id)}
			>
				<span class="band" aria-hidden="true"></span>
				<span class="titel">{e.titel}</span>
				<span class="wann">{ausgabeKurz(e.beginn, e.ende)}</span>
				{#if e.entwurf}<span class="marke">Entwurf</span>{/if}
			</button>
		{/each}
	</div>
	{@render ende?.()}
</div>

<style>
	.regal {
		display: flex;
		align-items: stretch;
		gap: var(--abstand-2);
		overflow-x: auto;
		overscroll-behavior-x: contain;
		/* Platz für den Fokusring (3 px + Abstand), sonst schneidet der Scroll-Bereich ihn ab. */
		padding: 6px 6px var(--abstand-2);
		max-width: 100%;
		scrollbar-width: thin;
	}
	.reihe {
		display: flex;
		gap: var(--abstand-2);
	}
	.ruecken {
		position: relative;
		flex: none;
		width: 152px;
		min-height: 96px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		padding: 18px var(--abstand-3) var(--abstand-2);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.ruecken:hover {
		border-color: var(--akzent);
	}
	/* Farbband der Zeit oben; Gold mit dunklerem Rand. */
	.band {
		position: absolute;
		inset: 0 0 auto;
		height: 10px;
		background: linear-gradient(90deg, var(--l-flaeche), var(--l-verlauf));
		border-bottom: 1px solid var(--l-rand);
	}
	.titel {
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.wann {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Die gewählte Ausgabe: kräftiger Rahmen und Farbfläche, nicht nur Farbe. */
	.aktiv {
		border: 3px solid var(--text);
		background: var(--akzent-hell);
	}
	.aktiv .titel {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.entwurf {
		border-style: dashed;
		background: repeating-linear-gradient(
			-45deg,
			var(--flaeche) 0 8px,
			var(--zweit-flaeche) 8px 12px
		);
	}
	.entwurf.aktiv {
		border-style: dashed;
	}
	.marke {
		margin-top: auto;
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		border: 1.5px dashed var(--text-leise);
		color: var(--text);
		background: var(--flaeche);
	}
</style>
