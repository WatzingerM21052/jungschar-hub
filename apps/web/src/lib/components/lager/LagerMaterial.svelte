<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { tagKurz, type LagerMaterialZeile, type LagerTag } from '#lib/demo/lagerplan.ts';
	import { aktuelleKiste } from '#lib/demo/materialkiste.svelte.ts';
	import { dingName, materialStatus } from '#lib/demo/materialkiste.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Gesamtmaterial des Lagers (Block E1, als Liste 19.12.): eine schlanke
	 * Zeile je Ding mit Status-Symbol (zu besorgen / selbst prüfen / haben
	 * wir), oben ein farbiger Balken als Überblick und Status-Filter mit
	 * Zahlen. Suche, Tagfilter und Sortierung (Status, Tag, A–Z). Abhaken
	 * gilt nur am Gerät und nur, solange die Seite offen ist.
	 */
	let { liste, tage }: { liste: LagerMaterialZeile[]; tage: LagerTag[] } = $props();
	const uid = $props.id();

	type Status = 'fehlt' | 'pruefen' | 'haben' | 'offen' | 'eingepackt';
	type Sortierung = 'status' | 'tag' | 'az';
	const STATUS: Record<Status, { text: string; kurz: string; icon: IconName; hilfe: string }> = {
		fehlt: {
			text: 'Zu besorgen',
			kurz: 'zu besorgen',
			icon: 'circle-alert',
			hilfe: 'Fehlt in der Materialkiste'
		},
		pruefen: {
			text: 'Selbst prüfen',
			kurz: 'selbst prüfen',
			icon: 'circle-info',
			hilfe: 'Kennt die Materialkiste nicht'
		},
		haben: {
			text: 'Haben wir',
			kurz: 'haben wir',
			icon: 'circle-check',
			hilfe: 'Liegt in der Materialkiste'
		},
		offen: { text: 'Noch einpacken', kurz: 'noch einpacken', icon: 'circle-info', hilfe: '' },
		eingepackt: { text: 'Eingepackt', kurz: 'eingepackt', icon: 'check', hilfe: '' }
	};

	const abgehakt = new SvelteSet<string>();
	let suche = $state('');
	let tagFilter = $state('alle');
	let statusFilter = $state<Status | 'alle'>('alle');
	let sortierung = $state<Sortierung>('status');
	let zu = $state<Record<string, boolean>>({ 'status-haben': true, 'status-eingepackt': true });
	let alle = $state<Record<string, boolean>>({});
	// Jede Größe passt: je Gruppe erst dreißig, dann alle.
	const MAX = 30;

	const kiste = $derived(aktuelleKiste());
	const tagNr = $derived(tagFilter === 'alle' ? null : Number(tagFilter));

	function statusVon(m: LagerMaterialZeile): Status {
		if (abgehakt.has(m.text)) return 'eingepackt';
		if (!kiste) return 'offen';
		const st = materialStatus(m.text, kiste);
		return st?.art === 'haben' ? 'haben' : st?.art === 'fehlt' ? 'fehlt' : 'pruefen';
	}
	/* „fehlt: Laternen“ nur, wenn es mehr sagt als die Zeile selbst („Namensschilder“). */
	function fehltText(m: LagerMaterialZeile): string {
		if (!kiste) return '';
		const st = materialStatus(m.text, kiste);
		if (st?.art !== 'fehlt') return '';
		const namen = st.fehlt.map(dingName);
		const zeile = m.text.toLowerCase();
		return namen.every((n) => zeile.includes(n.toLowerCase())) ? '' : namen.join(', ');
	}

	const reihenfolge = $derived<Status[]>(
		kiste ? ['fehlt', 'pruefen', 'haben', 'eingepackt'] : ['offen', 'eingepackt']
	);
	/* Suche und Tag gelten für Balken und Zahlen; der Status-Filter nur für die Liste. */
	const vorgefiltert = $derived.by(() => {
		const s = suche.trim().toLowerCase();
		return liste
			.filter(
				(m) =>
					(!s || m.text.toLowerCase().includes(s)) &&
					(tagNr === null || m.quellen.some((q) => q.tag === tagNr))
			)
			.map((m) => ({ m, status: statusVon(m) }));
	});
	const zahlen = $derived(
		Object.fromEntries(
			reihenfolge.map((s) => [s, vorgefiltert.filter((x) => x.status === s).length])
		) as Record<Status, number>
	);
	const sichtbar = $derived(
		vorgefiltert.filter((x) => statusFilter === 'alle' || x.status === statusFilter)
	);
	const ersterTag = (m: LagerMaterialZeile) => Math.min(...m.quellen.map((q) => q.tag));
	const az = (a: { m: LagerMaterialZeile }, b: { m: LagerMaterialZeile }) =>
		a.m.text.localeCompare(b.m.text, 'de');

	type Gruppe = {
		id: string;
		titel: string;
		status?: Status;
		hilfe?: string;
		zeilen: { m: LagerMaterialZeile; status: Status }[];
	};
	const gruppen = $derived.by((): Gruppe[] => {
		if (sortierung === 'az') return [{ id: 'az', titel: '', zeilen: [...sichtbar].sort(az) }];
		if (sortierung === 'tag')
			return tage
				.map((t, i) => ({
					id: `tag-${i}`,
					titel: `${tagKurz(t.datum)}${t.titel ? ` · ${t.titel}` : ''}`,
					zeilen: sichtbar.filter((x) => (tagNr ?? ersterTag(x.m)) === i).sort(az)
				}))
				.filter((g) => g.zeilen.length > 0);
		return reihenfolge
			.map((s) => ({
				id: `status-${s}`,
				titel: STATUS[s].text,
				status: s,
				hilfe: STATUS[s].hilfe,
				zeilen: sichtbar.filter((x) => x.status === s)
			}))
			.filter((g) => g.zeilen.length > 0);
	});

	/* Herkunft: ohne Tagbezug die Tage, in einer Tag-Gruppe die Blöcke des Tages und „auch …“. */
	function chips(m: LagerMaterialZeile, gruppe: Gruppe): string[] {
		const tag = tagNr ?? (gruppe.id.startsWith('tag-') ? Number(gruppe.id.slice(4)) : null);
		const nurB = (t: number) => m.quellen.filter((q) => q.tag === t).every((q) => q.planB);
		const tageVon = [...new Set(m.quellen.map((q) => q.tag))].sort((a, b) => a - b);
		if (tag === null)
			return tageVon.map((t) => `${tagKurz(tage[t].datum)}${nurB(t) ? ' (Plan B)' : ''}`);
		const bloecke = m.quellen
			.map((q, i) => (q.tag === tag ? (m.spiele[i]?.split(' · ')[1] ?? '') : ''))
			.filter(Boolean);
		const andere = tageVon.filter((t) => t !== tag).map((t) => `auch ${tagKurz(tage[t].datum)}`);
		return [...new Set([...bloecke, ...andere])];
	}

	const tagOptionen = $derived([
		{ wert: 'alle', text: 'Alle Tage' },
		...tage.map((t, i) => ({
			wert: String(i),
			text: `${tagKurz(t.datum)}${t.titel ? ` · ${t.titel}` : ''}`
		}))
	]);
	const SORTIERUNGEN = [
		{ wert: 'status', text: 'Nach Status' },
		{ wert: 'tag', text: 'Nach Tag' },
		{ wert: 'az', text: 'A–Z' }
	];
	const gesamt = $derived(vorgefiltert.length);
	function haken(text: string, an: boolean) {
		if (an) abgehakt.add(text);
		else abgehakt.delete(text);
	}
</script>

{#snippet inhalt(g: Gruppe)}
	{@const zeilen = alle[g.id] ? g.zeilen : g.zeilen.slice(0, MAX)}
	<ul class="mat-liste" aria-describedby="{uid}-stand">
		{#each zeilen as { m, status } (m.text)}
			{@const fehlt = status === 'fehlt' ? fehltText(m) : ''}
			<li class={['zeile', status]}>
				<label>
					<input
						type="checkbox"
						checked={abgehakt.has(m.text)}
						onchange={(e) => haken(m.text, e.currentTarget.checked)}
					/>
					<span class="symbol" title={STATUS[status].kurz}
						><Icon name={STATUS[status].icon} groesse={16} /></span
					>
					<span class="name">
						{m.text}{#if fehlt}<span class="fehlt-was">fehlt: {fehlt}</span>{/if}<span class="sr"
							>, {STATUS[status].kurz}</span
						>
					</span>
					<span class="chips">
						{#each chips(m, g) as c (c)}<span class="chip">{c}</span>{/each}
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
{/snippet}

{#if liste.length === 0}
	<p class="leer">Noch kein Material: Es kommt mit den Ideen und eigenen Punkten.</p>
{:else}
	<div class="ueberblick">
		<p class="stand" id="{uid}-stand">
			<b>{abgehakt.size}</b> von {liste.length} eingepackt
		</p>
		<div class="balken" aria-hidden="true">
			{#each reihenfolge as s (s)}
				{#if zahlen[s]}
					<span class="teil {s}" style:flex-grow={zahlen[s]}></span>
				{/if}
			{/each}
		</div>
	</div>

	<div class="status-filter" role="radiogroup" aria-label="Nach Status filtern">
		{#each ['alle', ...reihenfolge] as s (s)}
			{@const st = s === 'alle' ? null : STATUS[s as Status]}
			<label class={['status-chip', s, { an: statusFilter === s }]}>
				<input type="radio" name="{uid}-status" value={s} bind:group={statusFilter} />
				{#if st}<Icon name={st.icon} groesse={14} />{/if}
				<span>{st ? st.text : 'Alle'}</span>
				<span class="zahl">{st ? zahlen[s as Status] : gesamt}</span>
			</label>
		{/each}
	</div>

	<div class="werkzeug">
		<label class="suche">
			<Icon name="search" groesse={16} />
			<span class="sr">Material suchen</span>
			<input type="search" placeholder="Material suchen …" bind:value={suche} />
		</label>
		<div class="wahl">
			<Klappwahl
				icon="calendar-days"
				aria-label="Material nach Tag filtern"
				wert={tagFilter}
				an={tagFilter !== 'alle'}
				optionen={tagOptionen}
				onwahl={(w) => (tagFilter = w)}
			/>
			<Klappwahl
				icon="arrow-up-down"
				aria-label="Material sortieren"
				wert={sortierung}
				optionen={SORTIERUNGEN}
				onwahl={(w) => (sortierung = w as Sortierung)}
			/>
		</div>
	</div>

	{#if gruppen.length === 0}
		<p class="leer">Nichts gefunden. Suche, Tag oder Status ändern.</p>
	{/if}
	{#each gruppen as g (g.id)}
		{#if g.titel}
			<details
				class={['gruppe', g.status, g.id]}
				bind:open={() => !zu[g.id], (v) => (zu[g.id] = !v)}
			>
				<summary>
					<Icon name={g.status ? STATUS[g.status].icon : 'calendar-days'} groesse={16} />
					<span class="g-titel">{g.titel}</span>
					<span class="zahl">{g.zeilen.length}</span>
					{#if g.hilfe}<span class="g-hilfe">{g.hilfe}</span>{/if}
					<Icon name="chevron-down" groesse={16} />
				</summary>
				{@render inhalt(g)}
			</details>
		{:else}
			{@render inhalt(g)}
		{/if}
	{/each}
{/if}

<style>
	.leer {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	/* Farben je Status: Symbol, Balken, Filter, Gruppenkopf. */
	.fehlt {
		--status: var(--hinweis-text);
	}
	.pruefen,
	.offen {
		--status: var(--text-leise);
	}
	.haben {
		--status: var(--akzent);
	}
	.eingepackt {
		--status: var(--erfolg);
	}
	.ueberblick {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-bottom: var(--abstand-3);
	}
	.stand {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.stand b {
		color: var(--text);
	}
	.balken {
		display: flex;
		gap: 2px;
		height: 8px;
		border-radius: var(--radius-pille);
		overflow: hidden;
		background: color-mix(in srgb, var(--text) 8%, transparent);
	}
	.teil {
		flex-basis: 0;
		background: var(--status);
	}
	.teil.pruefen,
	.teil.offen {
		background: color-mix(in srgb, var(--text) 28%, transparent);
	}
	.status-filter {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: var(--abstand-3);
	}
	.status-chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font-size: var(--text-klein);
		cursor: pointer;
	}
	.status-chip :global(svg) {
		color: var(--status);
	}
	.status-chip input {
		position: absolute;
		inset: 0;
		opacity: 0;
		pointer-events: none;
	}
	.status-chip:has(input:focus-visible) {
		outline: 2px solid var(--akzent);
		outline-offset: 2px;
	}
	.status-chip.an {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 14%, var(--flaeche));
		font-weight: 700;
	}
	.zahl {
		min-width: 20px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		font-size: var(--text-etikett);
		font-weight: 700;
		text-align: center;
	}
	.werkzeug {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: var(--abstand-2);
	}
	.wahl {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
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
		margin-top: var(--abstand-2);
	}
	.gruppe summary {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
		min-height: 40px;
		padding: 4px 10px;
		border-left: 3px solid var(--status, var(--akzent));
		border-radius: 0 var(--radius-klein) var(--radius-klein) 0;
		background: color-mix(in srgb, var(--status, var(--akzent)) 8%, var(--flaeche));
		font-size: var(--text-klein);
		cursor: pointer;
		list-style: none;
	}
	.gruppe summary::-webkit-details-marker {
		display: none;
	}
	.gruppe summary > :global(svg:first-child) {
		color: var(--status, var(--akzent));
	}
	.gruppe summary > :global(svg:last-child) {
		margin-left: auto;
		color: var(--text-leise);
		transition: transform 0.15s;
	}
	.gruppe[open] summary > :global(svg:last-child) {
		transform: rotate(180deg);
	}
	.g-titel {
		font-weight: 700;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.g-hilfe {
		color: var(--text-leise);
	}
	.mat-liste {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeile + .zeile {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
	}
	.zeile label {
		position: relative;
		display: grid;
		grid-template-columns: 20px 18px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 4px 10px;
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.zeile label:hover {
		background: color-mix(in srgb, var(--text) 4%, transparent);
	}
	.zeile input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.symbol {
		display: grid;
		place-items: center;
		color: var(--status);
	}
	.name {
		position: relative;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.fehlt-was {
		margin-left: 6px;
		font-size: var(--text-etikett);
		color: var(--hinweis-text);
	}
	.eingepackt .name {
		text-decoration: line-through;
		color: var(--text-leise);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px;
	}
	.chip {
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		line-height: 20px;
		white-space: nowrap;
	}
	/* Am Handy stehen die Tage unter dem Namen. */
	@media (max-width: 599px) {
		.zeile label {
			grid-template-columns: 20px 18px minmax(0, 1fr);
			row-gap: 2px;
		}
		.chips {
			grid-column: 3;
			justify-content: flex-start;
		}
		.g-hilfe {
			order: 1;
			flex-basis: 100%;
			margin-left: 24px;
		}
	}
	.mehr {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		margin: 6px 0;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
	}
	/* Nur für Vorleseprogramme; der Elternteil ist positioniert, sonst verlängert es die Seite. */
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
