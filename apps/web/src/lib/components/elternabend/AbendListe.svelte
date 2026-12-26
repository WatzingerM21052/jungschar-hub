<!--
	Reiter „Elternabende“ auf der Seite Elternbriefe (Block F2): kommende
	Abende zuerst, dann vergangene. Jede Karte zeigt Tag, Ort, eingeladene
	Gruppen, den Stand der Einladung und die Rückmeldungen.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import GruppenPunkt from '../GruppenPunkt.svelte';
	import Icon from '../Icon.svelte';
	import Knopf from '../Knopf.svelte';
	import { abendEinladung, abendeSichtbar } from '../../demo/elternabendAktionen.svelte';
	import { empfaengerGruppen } from '../../demo/elternbriefeAktionen.svelte';
	import { briefEmpfaengerText } from '../../demo/neuigkeitenJetzt.svelte';
	import { demoJetzt } from '../../demo/zustand.svelte';
	import { abendVorbei, type Elternabend } from '../../elternbriefe/elternabend';
	import { postBekannt } from '../../echt/post.svelte';
	import { zusagenLaden } from '../../echt/zusagen.svelte';
	import { geraet } from '../../testraum/art';
	import { abendStand } from '../../post/abend.svelte';
	import { tagSchluessel } from '../../kalender';

	onMount(() => {
		if (geraet.echt) void zusagenLaden();
	});

	let { darfPlanen, onplanen }: { darfPlanen: boolean; onplanen: () => void } = $props();

	const heute = $derived(tagSchluessel(demoJetzt()));
	const abende = $derived(abendeSichtbar());
	const kommend = $derived(abende.filter((a) => !abendVorbei(a, heute)));
	const vorbei = $derived(abende.filter((a) => abendVorbei(a, heute)));

	const mittag = (tag: string) => new Date(`${tag}T12:00`);
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const monat = new Intl.DateTimeFormat('de-AT', { month: 'short' });

	function stand(a: Elternabend) {
		const e = abendEinladung(a.id);
		return {
			einladung: e?.verschickt
				? 'verschickt'
				: !postBekannt()
					? 'unbekannt'
					: e
						? 'entwurf'
						: 'keine',
			zusagen: abendStand(a)
		} as const;
	}
</script>

{#snippet karte(a: Elternabend, alt: boolean)}
	{@const s = stand(a)}
	<article class="abend" class:alt>
		<div class="kalenderblatt" aria-hidden="true">
			<span class="wt">{wochentag.format(mittag(a.datum))}</span>
			<span class="tag">{Number(a.datum.slice(8, 10))}</span>
			<span class="mo">{monat.format(mittag(a.datum))}</span>
		</div>
		<div class="text">
			<h3>
				<a href={resolve('/leitung/elternabend/[id]', { id: a.id })}>{a.titel}</a>
			</h3>
			<p class="meta">
				<span
					><Icon name="clock" groesse={14} />{a.beginn}{a.ende ? `–${a.ende}` : ''}&nbsp;Uhr</span
				>
				<span><Icon name="map-pin" groesse={14} />{a.ort}</span>
			</p>
			<p class="gruppen">
				{#each empfaengerGruppen(a).slice(0, 4) as g (g)}<GruppenPunkt
						gruppe={g}
						groesse={8}
					/>{/each}
				<span>{briefEmpfaengerText(a).replace(/^an (die )?/, '')}</span>
			</p>
		</div>
		<div class="stand">
			{#if s.einladung === 'verschickt'}
				<span class="marke gut"><Icon name="send" groesse={14} /> Eingeladen</span>
				{#if s.zusagen}
					<span class="zusagen">
						<b>{s.zusagen.ja}</b>
						{s.zusagen.ja === 1 ? 'kommt' : 'kommen'} · {s.zusagen.offen} offen
					</span>
				{/if}
			{:else if s.einladung === 'entwurf'}
				<span class="marke entwurf"><Icon name="pen-line" groesse={14} /> Einladung im Entwurf</span
				>
			{:else if s.einladung === 'unbekannt'}
				<span class="marke leise">Einladung gerade nicht abrufbar</span>
			{:else if !alt}
				<span class="marke leise"><Icon name="mail" groesse={14} /> Noch keine Einladung</span>
			{:else if a.protokollBriefId}
				<span class="marke gut"><Icon name="notebook-pen" groesse={14} /> Protokoll</span>
			{/if}
		</div>
	</article>
{/snippet}

{#if abende.length === 0}
	<div class="leer">
		<p class="leer-titel">Noch kein Elternabend geplant.</p>
		<p class="leer-text">
			Termin, Tagesordnung, Einladung und Zusagen an einem Ort, und am Abend gleich die Notizen fürs
			Protokoll.
		</p>
		{#if darfPlanen}
			<Knopf variante="haupt" onclick={onplanen}
				><Icon name="plus" groesse={18} /> Elternabend planen</Knopf
			>
		{/if}
	</div>
{:else}
	{#if kommend.length}
		<h2 class="abschnitt"><Icon name="calendar-days" groesse={18} /> Geplant</h2>
		<ul class="abende">
			{#each kommend as a (a.id)}<li>{@render karte(a, false)}</li>{/each}
		</ul>
	{/if}
	{#if vorbei.length}
		<h2 class="abschnitt"><Icon name="history" groesse={18} /> Vorbei</h2>
		<ul class="abende">
			{#each vorbei as a (a.id)}<li>{@render karte(a, true)}</li>{/each}
		</ul>
	{/if}
{/if}

<style>
	.abschnitt {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: var(--abstand-4) 0 var(--abstand-2);
		font-size: 1rem;
		color: var(--text-leise);
	}
	.abschnitt:first-child {
		margin-top: 0;
	}
	.abende {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.abend {
		position: relative;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		transition: border-color 0.18s ease;
	}
	.abend:hover {
		border-color: color-mix(in srgb, var(--akzent) 50%, var(--farbe-linie));
	}
	.abend:has(a:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.kalenderblatt {
		display: grid;
		justify-items: center;
		width: 56px;
		padding: 6px 0 7px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--gruppe-eltern) 12%, var(--flaeche));
		color: var(--text);
		line-height: 1.05;
	}
	.alt .kalenderblatt {
		background: color-mix(in srgb, var(--text) 6%, var(--flaeche));
		color: var(--text-leise);
	}
	.wt,
	.mo {
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.tag {
		font-size: 1.45rem;
		font-weight: 700;
	}
	h3 {
		margin: 0;
		font-size: 1.05rem;
		overflow-wrap: anywhere;
	}
	h3 a {
		color: var(--text);
		text-decoration: none;
	}
	/* Die ganze Karte ist klickbar. */
	h3 a::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	h3 a:focus-visible {
		outline: none;
	}
	.meta,
	.gruppen {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px 12px;
		margin: 3px 0 0;
		font-size: 0.88rem;
		color: var(--text-leise);
	}
	.meta span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.gruppen {
		gap: 4px;
	}
	.gruppen span {
		margin-left: 4px;
	}
	.stand {
		display: grid;
		justify-items: end;
		gap: 4px;
		text-align: right;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 9px 2px 7px;
		border-radius: var(--radius-pille);
		font-size: 0.78rem;
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.marke.entwurf {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.marke.leise {
		background: color-mix(in srgb, var(--text) 6%, transparent);
		color: var(--text-leise);
	}
	.zusagen {
		font-size: 0.85rem;
		color: var(--text-leise);
	}
	@media (max-width: 560px) {
		.abend {
			grid-template-columns: auto minmax(0, 1fr);
		}
		.stand {
			grid-column: 2;
			justify-items: start;
			text-align: left;
		}
	}
	.leer {
		display: grid;
		justify-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-5) var(--abstand-3);
		text-align: center;
	}
	.leer-titel {
		margin: 0;
		font-weight: 700;
		font-size: 1.1rem;
	}
	.leer-text {
		max-width: 46ch;
		margin: 0;
		color: var(--text-leise);
	}
	@media (prefers-reduced-motion: reduce) {
		.abend {
			transition: none;
		}
	}
</style>
