<script lang="ts">
	import Landschaft from '#lib/components/Landschaft.svelte';
	import { THEMES, type ThemeId } from '#lib/darstellung/themes.svelte.ts';
	import { EIGENE_WELTEN } from '#lib/landschaft/ebenen.ts';
	import { SZENEN, type SzenenWelt } from '#lib/landschaft/szenen-liste.ts';
	import { TAGESZEITEN, type Tageszeit } from '#lib/tageszeit.ts';

	/*
	 * Vergleich der Startseiten-Welten je Theme (Themes-Hintergründe 6.12.):
	 * Welt und Tageszeit wählen, die Landschaft liegt in voller Höhe darunter,
	 * mit Ton, Mond, Sternen und Feuerschein wie auf der Startseite. Nur im
	 * Testbetrieb (wie `/muster`). Wald ist der Vergleich: Er bleibt Standard.
	 */
	const STUNDE: Record<Tageszeit, number> = {
		morgen: 7,
		vormittag: 10,
		nachmittag: 15,
		abend: 19,
		nacht: 23
	};
	const NAME: Record<Tageszeit, string> = {
		morgen: 'Morgen',
		vormittag: 'Vormittag',
		nachmittag: 'Nachmittag',
		abend: 'Abend',
		nacht: 'Nacht'
	};
	const welten = THEMES.filter(
		(t) => t.id === 'wald' || (EIGENE_WELTEN as readonly string[]).includes(t.id)
	);

	let welt = $state<ThemeId>('alm');
	let zeit = $state<Tageszeit>('vormittag');
	const jetzt = $derived(new Date(2026, 6, 15, STUNDE[zeit], 0));

	/* Szenen der gewählten Welt und Tageszeit; „Zufall“ zieht wie die Startseite. */
	const SZENEN_NAME: Record<string, string> = {
		fruehstueck: 'Frühstück',
		verschlafen: 'Verschlafen',
		zaehneputzen: 'Zähneputzen',
		gymnastik: 'Morgengymnastik',
		fahne: 'Fahne hissen',
		aufbruch: 'Wanderung',
		fangen: 'Fangen',
		holz: 'Holz sammeln',
		basteln: 'Basteln',
		jause: 'Jause',
		tauziehen: 'Tauziehen',
		heimkehr: 'Heimkehr',
		ballspiel: 'Ballspiel',
		schnitzen: 'Schnitzen',
		essen: 'Abendessen',
		stockbrot: 'Stockbrot',
		gitarre: 'Gitarre',
		geschichte: 'Geschichte',
		abwasch: 'Abwasch',
		schlafen: 'Schlafen',
		sterne: 'Sterne schauen',
		nachtwanderung: 'Nachtwanderung',
		wache: 'Feuerwache',
		grusel: 'Gruselgeschichte',
		kajak: 'Kajak',
		baden: 'Baden',
		baumhaus: 'Baumhaus',
		schatzsuche: 'Schatzsuche',
		kuehe: 'Kühe',
		almjause: 'Almjause',
		pfarrfest: 'Pfarrfest',
		drachen: 'Drachen',
		schaukel: 'Schaukel',
		kanu: 'Kanu',
		laternen: 'Laternen'
	};
	const szenen = $derived(SZENEN[welt as SzenenWelt]?.[zeit] ?? []);
	let szene = $state('');
	$effect(() => {
		if (szene && !szenen.some((s) => s.id === szene)) szene = '';
	});
</script>

<svelte:head><meta name="robots" content="noindex" /></svelte:head>

<div class="seite welt">
	<div class="wahl">
		<h1>Welten je Theme</h1>
		<div class="reihe" role="radiogroup" aria-label="Welt">
			{#each welten as t (t.id)}
				<label class="chip" class:an={welt === t.id}>
					<input type="radio" name="welt" value={t.id} bind:group={welt} />
					{t.name}{t.id === 'wald' ? ' (Standard)' : ''}
				</label>
			{/each}
		</div>
		<div class="reihe" role="radiogroup" aria-label="Tageszeit">
			{#each TAGESZEITEN as z (z)}
				<label class="chip" class:an={zeit === z}>
					<input type="radio" name="zeit" value={z} bind:group={zeit} />
					{NAME[z]}
				</label>
			{/each}
		</div>
		<div class="reihe" role="radiogroup" aria-label="Szene">
			<label class="chip" class:an={szene === ''}>
				<input type="radio" name="szene" value="" bind:group={szene} />
				Zufall
			</label>
			{#each szenen as s (s.id)}
				<label class="chip" class:an={szene === s.id}>
					<input type="radio" name="szene" value={s.id} bind:group={szene} />
					{SZENEN_NAME[s.id] ?? s.id}
				</label>
			{/each}
		</div>
	</div>
	{#key welt}
		<Landschaft theme={welt} {jetzt} szene={szene || undefined} />
	{/key}
</div>

<style>
	.seite {
		position: relative;
		isolation: isolate;
		min-height: 1100px;
	}
	.wahl {
		position: relative;
		z-index: 10;
		display: grid;
		gap: var(--abstand-2);
		max-width: 760px;
		margin: var(--abstand-4) auto 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--flaeche) 92%, transparent);
	}
	h1 {
		margin: 0;
		font-size: var(--text-gross, 1.25rem);
	}
	.reihe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		cursor: pointer;
		font-weight: 600;
	}
	.chip.an {
		background: var(--akzent);
		color: var(--akzent-text);
		border-color: var(--akzent);
	}
	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.chip:has(input:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
</style>
