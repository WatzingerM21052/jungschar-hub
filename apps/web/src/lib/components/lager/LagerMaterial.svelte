<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tagKurz, type LagerMaterialZeile, type LagerTag } from '#lib/demo/lagerplan.ts';
	import { aktuelleKiste } from '#lib/demo/materialkiste.svelte.ts';
	import { dingName, materialStatus } from '#lib/demo/materialkiste.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Gesamtmaterial des Lagers (Block E1, übersichtlicher 19.12.): geordnet
	 * nach dem, was zu tun ist. Oben „Zu besorgen“ (fehlt in der Kiste) und
	 * „Selbst prüfen“ (kennt die Kiste nicht), zugeklappt „Haben wir“ und
	 * „Eingepackt“. Suche und Tagfilter darüber; woher etwas kommt, steht als
	 * kleiner Tag-Chip (mit Tagfilter: als Block). Abhaken gilt nur am Gerät
	 * und nur, solange die Seite offen ist (Packen vor dem Lager).
	 */
	let { liste, tage }: { liste: LagerMaterialZeile[]; tage: LagerTag[] } = $props();
	const uid = $props.id();

	const abgehakt = new SvelteSet<string>();
	let suche = $state('');
	let tagFilter = $state('alle');
	// Jede Größe passt: je Gruppe erst dreißig, dann alle.
	const MAX = 30;

	type GruppeId = 'fehlt' | 'pruefen' | 'haben' | 'offen' | 'eingepackt';
	const GRUPPEN: Record<GruppeId, { text: string; icon: IconName; hilfe: string }> = {
		fehlt: {
			text: 'Zu besorgen',
			icon: 'circle-alert',
			hilfe: 'Fehlt in der Materialkiste.'
		},
		pruefen: {
			text: 'Selbst prüfen',
			icon: 'search',
			hilfe: 'Kennt die Materialkiste nicht.'
		},
		haben: { text: 'Haben wir', icon: 'circle-check', hilfe: 'Liegt in der Materialkiste.' },
		offen: { text: 'Noch einpacken', icon: 'list-checks', hilfe: '' },
		eingepackt: { text: 'Eingepackt', icon: 'check', hilfe: '' }
	};
	let auf = $state<Record<GruppeId, boolean>>({
		fehlt: true,
		pruefen: true,
		haben: false,
		offen: true,
		eingepackt: false
	});
	let alle = $state<Record<string, boolean>>({});

	const kiste = $derived(aktuelleKiste());
	const tagNr = $derived(tagFilter === 'alle' ? null : Number(tagFilter));
	const gefiltert = $derived.by(() => {
		const s = suche.trim().toLowerCase();
		return liste.filter(
			(m) =>
				(!s || m.text.toLowerCase().includes(s)) &&
				(tagNr === null || m.quellen.some((q) => q.tag === tagNr))
		);
	});
	function gruppeVon(m: LagerMaterialZeile): GruppeId {
		if (abgehakt.has(m.text)) return 'eingepackt';
		if (!kiste) return 'offen';
		const st = materialStatus(m.text, kiste);
		return st?.art === 'haben' ? 'haben' : st?.art === 'fehlt' ? 'fehlt' : 'pruefen';
	}
	const gruppen = $derived.by(() => {
		const reihe: GruppeId[] = kiste
			? ['fehlt', 'pruefen', 'haben', 'eingepackt']
			: ['offen', 'eingepackt'];
		return reihe
			.map((id) => ({ id, zeilen: gefiltert.filter((m) => gruppeVon(m) === id) }))
			.filter((g) => g.zeilen.length > 0);
	});

	/* Herkunft als Chips: ohne Tagfilter die Tage, mit Tagfilter die Blöcke des Tages. */
	function chips(m: LagerMaterialZeile): string[] {
		if (tagNr !== null)
			return m.quellen
				.map((q, i) => (q.tag === tagNr ? (m.spiele[i]?.split(' · ')[1] ?? '') : ''))
				.filter(Boolean);
		const nurB = (t: number) => m.quellen.filter((q) => q.tag === t).every((q) => q.planB);
		return [...new Set(m.quellen.map((q) => q.tag))]
			.sort((a, b) => a - b)
			.map((t) => `${tagKurz(tage[t].datum)}${nurB(t) ? ' (Plan B)' : ''}`);
	}
	const tagOptionen = $derived([
		{ wert: 'alle', text: 'Alle Tage' },
		...tage.map((t, i) => ({
			wert: String(i),
			text: `${tagKurz(t.datum)}${t.titel ? ` · ${t.titel}` : ''}`
		}))
	]);
	/* „fehlt: Laternen“ nur, wenn es mehr sagt als die Zeile selbst („Namensschilder“). */
	function fehltText(m: LagerMaterialZeile): string {
		if (!kiste) return '';
		const st = materialStatus(m.text, kiste);
		if (st?.art !== 'fehlt') return '';
		const namen = st.fehlt.map(dingName);
		const zeile = m.text.toLowerCase();
		return namen.every((n) => zeile.includes(n.toLowerCase())) ? '' : namen.join(', ');
	}
	function haken(text: string, an: boolean) {
		if (an) abgehakt.add(text);
		else abgehakt.delete(text);
	}
</script>

{#if liste.length === 0}
	<p class="leer">Noch kein Material: Es kommt mit den Ideen und eigenen Punkten.</p>
{:else}
	<p class="stand" id="{uid}-stand">
		{abgehakt.size} von {liste.length} eingepackt
	</p>
	<div class="werkzeug">
		<label class="suche">
			<Icon name="search" groesse={16} />
			<span class="sr">Material suchen</span>
			<input type="search" placeholder="Material suchen …" bind:value={suche} />
		</label>
		<Klappwahl
			icon="calendar-days"
			aria-label="Material nach Tag filtern"
			wert={tagFilter}
			an={tagFilter !== 'alle'}
			optionen={tagOptionen}
			onwahl={(w) => (tagFilter = w)}
		/>
	</div>

	{#if gruppen.length === 0}
		<p class="leer">Nichts gefunden. Suche oder Tag ändern.</p>
	{/if}
	{#each gruppen as g (g.id)}
		{@const info = GRUPPEN[g.id]}
		{@const sichtbar = alle[g.id] ? g.zeilen : g.zeilen.slice(0, MAX)}
		<details class={['gruppe', g.id]} bind:open={auf[g.id]}>
			<summary>
				<Icon name={info.icon} groesse={18} />
				<span class="g-text">{info.text}</span>
				<span class="anzahl">{g.zeilen.length}</span>
				{#if info.hilfe}<span class="g-hilfe">{info.hilfe}</span>{/if}
				<Icon name="chevron-down" groesse={16} />
			</summary>
			<ul class="material" aria-describedby="{uid}-stand">
				{#each sichtbar as m (m.text)}
					{@const fehlt = g.id === 'fehlt' ? fehltText(m) : ''}
					<li>
						<label>
							<input
								type="checkbox"
								checked={abgehakt.has(m.text)}
								onchange={(e) => haken(m.text, e.currentTarget.checked)}
							/>
							<span class="text">
								<span class="zeile">{m.text}</span>
								{#if fehlt}<span class="fehlt-was">fehlt: {fehlt}</span>{/if}
								<span class="chips">
									{#each chips(m) as c (c)}<span class="chip">{c}</span>{/each}
								</span>
							</span>
						</label>
					</li>
				{/each}
			</ul>
			{#if g.zeilen.length > MAX}
				<button
					type="button"
					class="mehr"
					aria-expanded={!!alle[g.id]}
					onclick={() => (alle[g.id] = !alle[g.id])}
				>
					<Icon name={alle[g.id] ? 'chevron-up' : 'chevron-down'} groesse={16} />
					{alle[g.id] ? 'Weniger zeigen' : `Alle ${g.zeilen.length} zeigen`}
				</button>
			{/if}
		</details>
	{/each}
{/if}

<style>
	.leer,
	.stand {
		margin: 0 0 var(--abstand-2);
		font-size: 14px;
		color: var(--text-leise);
	}
	.werkzeug {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: var(--abstand-3);
	}
	.suche {
		position: relative;
		flex: 1 1 220px;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		outline: none;
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.gruppe {
		border-top: 1px solid var(--farbe-linie);
	}
	.gruppe summary {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
		min-height: 48px;
		padding: 6px 0;
		font-weight: 700;
		cursor: pointer;
		list-style: none;
	}
	.gruppe summary::-webkit-details-marker {
		display: none;
	}
	.gruppe summary > :global(svg:last-child) {
		margin-left: auto;
		transition: transform 0.15s;
	}
	.gruppe[open] summary > :global(svg:last-child) {
		transform: rotate(180deg);
	}
	.fehlt summary > :global(svg:first-child) {
		color: var(--hinweis-text);
	}
	.haben summary > :global(svg:first-child),
	.eingepackt summary > :global(svg:first-child) {
		color: var(--erfolg);
	}
	.pruefen summary > :global(svg:first-child) {
		color: var(--text-leise);
	}
	.anzahl {
		min-width: 24px;
		padding: 0 8px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		font-size: 13px;
		text-align: center;
	}
	.g-hilfe {
		font-weight: 400;
		font-size: 13px;
		color: var(--text-leise);
	}
	@media (max-width: 599px) {
		.g-hilfe {
			order: 1;
			flex-basis: 100%;
			margin-left: 26px;
		}
	}
	.material {
		list-style: none;
		margin: 0 0 var(--abstand-2);
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 0 16px;
	}
	label {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		min-height: 44px;
		padding: 6px 0;
		cursor: pointer;
	}
	.material input {
		flex: none;
		width: 20px;
		height: 20px;
		margin: 2px 0 0;
		accent-color: var(--akzent);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
	}
	.zeile {
		overflow-wrap: anywhere;
	}
	.eingepackt .zeile {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.fehlt-was {
		font-size: 12px;
		font-weight: 700;
		color: var(--hinweis-text);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.chip {
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		color: var(--text-leise);
		font-size: 12px;
		line-height: 20px;
	}
	.mehr {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		margin-bottom: var(--abstand-2);
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	/* Nur für Vorleseprogramme; der Elternteil ist positioniert, sonst verlängert es den Dialog. */
	.sr {
		position: absolute;
		inset: 0 auto auto 0;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
