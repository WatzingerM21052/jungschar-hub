<script lang="ts" module>
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import type { Stempel } from '#lib/meinkind/ausweis.ts';

	export type KindBlatt = {
		id: string;
		vorname: string;
		name: string;
		initiale: string;
		farbe: string;
		gruppe: string;
		alter?: number;
		abzeichen: number;
		termine: KalenderTermin[];
		stempel: Stempel[] | null;
	};
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { offeneStempel } from '#lib/meinkind/ausweis.ts';

	/*
	 * „Meine Kinder“ in den Richtungen A und B (Entwurf Jbkr3Wqh7EuNd221ju5Xs8,
	 * wählbar unter Einstellungen → Designs seit 6.12.):
	 * - A „Familienmappe“: je Kind eine Mappe mit farbigem Kopf, den drei
	 *   Stempeln als Zeilen, dem nächsten Termin und dem Pass; daneben die Kachel
	 *   „Weiteres Kind“
	 * - B „Erst das Wichtige“: links, was gerade ansteht (offene Stempel aller
	 *   Kinder) und der nächste Termin, rechts die Kinder als ruhige Liste
	 * Feste Mengen wie beim Ausweis: drei Stempel, ein Termin je Kind.
	 */
	let { kinder, form }: { kinder: KindBlatt[]; form: 'mappe' | 'wichtig' } = $props();

	const stammblatt = (id: string) => resolve('/mehr/kinder/[kind]', { kind: id });
	const TAGE = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];
	function datum(start: string) {
		const [j, m, t] = start.slice(0, 10).split('-').map(Number);
		return { tag: TAGE[new Date(j, m - 1, t).getDay()], zahl: t };
	}
	const uhrzeit = (start: string) => (start.length > 10 ? start.slice(11, 16) : '');

	/** Offene Stempel aller Kinder, dringende zuerst. */
	const aufgaben = $derived(
		kinder
			.flatMap((k) => (k.stempel ?? []).filter((s) => s.status !== 'da').map((s) => ({ k, s })))
			.sort((a, b) => Number(b.s.status === 'dringend') - Number(a.s.status === 'dringend'))
	);
	/** Der früheste Termin über alle Kinder, mit allen Kindern, die dabei sind. */
	const naechster = $derived.by(() => {
		const alle = kinder.flatMap((k) => k.termine.map((t) => ({ t, k })));
		if (!alle.length) return null;
		const t = alle.reduce((a, b) => (b.t.start < a.t.start ? b : a)).t;
		return { t, wer: alle.filter((x) => x.t.id === t.id).map((x) => x.k.vorname) };
	});
	const undListe = (n: string[]) =>
		n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`;
</script>

{#snippet kalenderblatt(start: string, gross = false)}
	{@const d = datum(start)}
	<span class={['blatt', { gross }]} aria-hidden="true"
		><span class="blatt-tag">{d.tag}</span><strong>{d.zahl}</strong></span
	>
{/snippet}

{#if form === 'mappe'}
	{#if aufgaben.length}
		{@const erste = aufgaben[0]}
		<p class="hinweis" role="status">
			<Icon name="triangle-alert" groesse={20} />
			<span
				><strong
					>{aufgaben.length}
					{aufgaben.length === 1 ? 'Sache' : 'Sachen'} offen:</strong
				>
				{erste.s.titel} für {erste.k.vorname}</span
			>
			<a href="{stammblatt(erste.k.id)}#{erste.s.anker}"
				>Jetzt erledigen <Icon name="chevron-right" groesse={14} /></a
			>
		</p>
	{/if}
	<ul class="mappen">
		{#each kinder as k (k.id)}
			{@const offen = offeneStempel(k.stempel)}
			<li>
				<article class="mappe" aria-labelledby="mappe-{k.id}">
					<div class="mappe-kopf" style:--kind={k.farbe}>
						<svg viewBox="0 0 380 108" preserveAspectRatio="none" aria-hidden="true">
							<path class="welle eins" d="M0 80 C 80 60 160 96 240 74 S 340 64 380 70 V108 H0Z" />
							<path class="welle zwei" d="M0 94 C 100 82 200 104 300 90 S 360 86 380 88 V108 H0Z" />
						</svg>
						<span class="initiale" aria-hidden="true">{k.initiale}</span>
						<span class={['zustand', offen ? 'offen' : 'gut']}
							><Icon name={offen ? 'circle-alert' : 'check'} groesse={14} />{offen
								? `${offen} offen`
								: 'Alles aktuell'}</span
						>
					</div>
					<div class="mappe-name">
						<h2 id="mappe-{k.id}"><a href={stammblatt(k.id)}>{k.name}</a></h2>
						<span class="leise">{k.alter !== undefined ? `${k.alter} Jahre · ` : ''}{k.gruppe}</span
						>
					</div>
					<ul class="zeilen">
						{#if k.stempel}
							{#each k.stempel as s (s.id)}
								<li>
									{#if s.status === 'da'}
										<span class="zeile"
											><span class="ok"><Icon name="check" groesse={20} /></span><span
												>{s.titel}</span
											><span class="leise klein">erledigt</span></span
										>
									{:else}
										<a class={['zeile', 'zu-tun', s.status]} href="{stammblatt(k.id)}#{s.anker}"
											><span class="warn"
												><Icon
													name={s.status === 'dringend' ? 'circle-alert' : 'circle-info'}
													groesse={20}
												/></span
											><span
												><strong>{s.titel}</strong><span class="klein text">{s.text}</span></span
											><Icon name="chevron-right" groesse={18} /></a
										>
									{/if}
								</li>
							{/each}
						{:else}
							<li>
								<span class="zeile"
									><span class="ok"><Icon name="user-check" groesse={20} /></span><span
										>Entscheidet selbst</span
									><span></span></span
								>
							</li>
						{/if}
					</ul>
					{#if k.termine[0]}
						{@const t = k.termine[0]}
						<div class="termin">
							{@render kalenderblatt(t.start)}
							<span
								><strong>{t.titel}</strong>{#if uhrzeit(t.start)}<br /><span class="leise"
										>{uhrzeit(t.start)}</span
									>{/if}</span
							>
						</div>
					{:else}
						<p class="termin leise">Gerade nichts geplant.</p>
					{/if}
					<div class="mappe-fuss">
						<span class="leise klein">Abenteuer-Pass · {k.abzeichen} Abzeichen</span>
						<a href={stammblatt(k.id)}>Stammblatt <Icon name="chevron-right" groesse={14} /></a>
					</div>
				</article>
			</li>
		{/each}
		<li>
			<a class="neu" href={resolve('/mehr/kinder/anmelden')}>
				<span class="neu-plus"><Icon name="plus" groesse={28} /></span>
				<strong>Weiteres Kind</strong>
				<span class="klein">Mit dem Einladungs-Link der Gruppenleitung.</span>
			</a>
		</li>
	</ul>
{:else}
	<div class="wichtig">
		<section class="spalte" aria-labelledby="ansteht-titel">
			<div class="spalte-kopf">
				<h2 id="ansteht-titel">Was gerade ansteht</h2>
				<span class="leise"
					>{aufgaben.length
						? `${aufgaben.length} ${aufgaben.length === 1 ? 'Sache' : 'Sachen'}`
						: 'nichts'}</span
				>
			</div>
			{#if aufgaben.length}
				<ul class="aufgaben">
					{#each aufgaben as { k, s } (`${k.id}-${s.id}`)}
						<li class={['aufgabe', s.status]}>
							<span class="symbol" aria-hidden="true"
								><Icon
									name={s.id === 'notfall'
										? 'heart-pulse'
										: s.id === 'einwilligungen'
											? 'list-checks'
											: 'file-text'}
									groesse={24}
								/></span
							>
							<span class="aufgabe-text"
								><strong>{s.titel} für {k.vorname}</strong><span class="leise">{s.text}</span></span
							>
							<a class="erledigen" href="{stammblatt(k.id)}#{s.anker}"
								>Erledigen<span class="nur-sr">: {s.titel} für {k.vorname}</span></a
							>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="alles-gut">
					<Icon name="circle-check" groesse={24} /><span
						><strong>Alles erledigt.</strong> Stammblatt, Notfallkarte und Einwilligungen sind aktuell.</span
					>
				</p>
			{/if}
			{#if naechster}
				<div class="als-naechstes">
					<svg class="deko" viewBox="0 0 300 120" aria-hidden="true">
						<path d="M0 120 C 60 80 120 100 180 76 S 260 60 300 70 V120Z" />
						<path class="zelt" d="M210 92 l14 -24 l14 24z" />
						<circle class="mond" cx="262" cy="34" r="14" />
					</svg>
					<span class="eti">Als Nächstes</span>
					{@render kalenderblatt(naechster.t.start, true)}
					<span
						><strong class="gross-titel">{naechster.t.titel}</strong><br /><span class="hell"
							>{[uhrzeit(naechster.t.start), undListe(naechster.wer)]
								.filter(Boolean)
								.join(' · ')}</span
						></span
					>
				</div>
			{/if}
		</section>
		<section class="spalte" aria-labelledby="kinder-titel">
			<div class="spalte-kopf">
				<h2 id="kinder-titel">Kinder</h2>
				<span class="leise">{kinder.length}</span>
			</div>
			<ul class="kinder">
				{#each kinder as k (k.id)}
					{@const offen = offeneStempel(k.stempel)}
					{@const dringend = k.stempel?.find((s) => s.status !== 'da')}
					<li>
						<a class="kind" href={stammblatt(k.id)}>
							<span class="punkt-initiale" style:background={k.farbe} aria-hidden="true"
								>{k.initiale}</span
							>
							<span class="kind-text">
								<strong>{k.name}</strong>
								<span class="leise"
									>{k.alter !== undefined ? `${k.alter} Jahre · ` : ''}{k.gruppe}</span
								>
								<span class={['punkt', offen ? 'offen' : 'gut']}
									><Icon name={offen ? 'circle-alert' : 'check'} groesse={14} />{offen && dringend
										? offen === 1
											? `${dringend.titel} offen`
											: `${offen} Sachen offen`
										: 'Alles aktuell'}</span
								>
							</span>
							<Icon name="chevron-right" groesse={20} />
						</a>
					</li>
				{/each}
			</ul>
			<p class="leise klein">
				Im Stammblatt jedes Kindes stehen Stammdaten, Erlaubnisse, Abholung, Notfallkarte und
				Einwilligungen.
			</p>
		</section>
	</div>
{/if}

<style>
	.leise {
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.eti {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.nur-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
	}
	.blatt {
		flex: none;
		width: 44px;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 3px 0;
		border: 1px solid var(--farbe-linie);
		border-radius: 8px;
		background: var(--flaeche);
		color: var(--text);
		line-height: 1.1;
	}
	.blatt.gross {
		width: 54px;
		border: 0;
		background: var(--zweit-flaeche);
	}
	.blatt-tag {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		color: #8a6a2f;
	}
	.blatt strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
	}
	.blatt.gross strong {
		font-size: 24px;
	}

	/* A „Familienmappe“ */
	.hinweis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.hinweis span {
		flex: 1 1 200px;
	}
	.hinweis a {
		font-weight: 700;
		color: inherit;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
	}
	.mappen {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
		gap: var(--abstand-5);
		align-items: start;
	}
	.mappe {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		box-shadow: 0 14px 34px rgb(11 74 80 / 0.1);
	}
	.mappe-kopf {
		position: relative;
		height: 108px;
		background: linear-gradient(135deg, var(--kind), color-mix(in srgb, var(--kind) 70%, #fff));
	}
	.mappe-kopf svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.welle.eins {
		fill: rgb(255 255 255 / 0.14);
	}
	.welle.zwei {
		fill: rgb(255 255 255 / 0.18);
	}
	@media (prefers-reduced-motion: no-preference) {
		.welle.eins {
			animation: wogen 9s ease-in-out infinite alternate;
		}
		.welle.zwei {
			animation: wogen 12s ease-in-out infinite alternate-reverse;
		}
	}
	@keyframes wogen {
		to {
			translate: -18px 3px;
		}
	}
	.mappe-kopf .initiale {
		position: absolute;
		left: 22px;
		bottom: -30px;
		width: 72px;
		height: 72px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--kind);
		font-family: var(--schrift-anzeige);
		font-size: 38px;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.15);
	}
	.zustand {
		position: absolute;
		right: 14px;
		top: 14px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 94%, transparent);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.zustand.gut,
	.punkt.gut,
	.ok {
		color: var(--erfolg);
	}
	.zustand.offen,
	.punkt.offen {
		color: var(--warnung);
	}
	.mappe-name {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 42px 22px 6px;
	}
	.mappe-name h2 {
		font-size: 1.7rem;
		line-height: 1.1;
	}
	.mappe-name h2 a {
		color: inherit;
		text-decoration: none;
	}
	.mappe-name h2 a:hover {
		text-decoration: underline;
	}
	.zeilen {
		padding: var(--abstand-2) 22px var(--abstand-1);
	}
	.zeile {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr) auto;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		border-top: 1px solid var(--farbe-linie);
		color: var(--text);
		text-decoration: none;
	}
	.zeilen li:first-child .zeile {
		border-top: 0;
	}
	.zeile.zu-tun {
		margin: 2px -10px;
		padding: var(--abstand-1) 10px;
		border-top: 0;
		border-radius: 10px;
		background: var(--hinweis-flaeche);
		transition: background-color 0.15s;
	}
	.zeile.zu-tun.dringend {
		background: var(--warnung-flaeche);
	}
	.zeile.zu-tun:hover {
		background: color-mix(in srgb, var(--warnung-flaeche) 70%, var(--warnung) 8%);
	}
	.zeile .text {
		display: block;
		color: var(--text-leise);
	}
	.zeile.dringend .warn {
		color: var(--warnung);
	}
	.zeile.offen .warn {
		color: var(--hinweis-text);
	}
	.termin {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: var(--abstand-2) 22px 0;
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		font-size: var(--text-mittel);
	}
	p.termin {
		margin-bottom: 0;
	}
	.mappe-fuss {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: var(--abstand-3) 22px var(--abstand-4);
	}
	.mappe-fuss a {
		font-weight: 700;
		white-space: nowrap;
		min-height: 44px;
		display: inline-flex;
		align-items: center;
	}
	.neu {
		min-height: 360px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: var(--abstand-5);
		border: 2px dashed var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: color-mix(in srgb, var(--flaeche) 45%, transparent);
		color: var(--text-leise);
		text-align: center;
		text-decoration: none;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.neu:hover {
		background: var(--flaeche);
		border-color: var(--akzent);
	}
	.neu strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.4rem;
		color: var(--text);
	}
	.neu-plus {
		width: 64px;
		height: 64px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	@media (max-width: 599px) {
		.neu {
			min-height: 0;
		}
	}

	/* B „Erst das Wichtige“ */
	.wichtig {
		display: grid;
		gap: var(--abstand-6) 40px;
		align-items: start;
	}
	@media (min-width: 900px) {
		.wichtig {
			grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		}
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.spalte-kopf {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-3);
	}
	.spalte-kopf h2 {
		font-size: 1.75rem;
	}
	.aufgaben {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.aufgabe {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.aufgabe.dringend {
		border-color: color-mix(in srgb, var(--warnung) 30%, transparent);
		background: color-mix(in srgb, var(--warnung-flaeche) 40%, var(--flaeche));
	}
	.symbol {
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		border-radius: 14px;
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.dringend .symbol {
		background: var(--warnung);
		color: var(--akzent-text);
	}
	.aufgabe-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		font-size: 14px;
	}
	.aufgabe-text strong {
		font-size: 16px;
	}
	.erledigen {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		background: #0b4a50;
		color: #fff;
		font-weight: 700;
		text-decoration: none;
		transition: background-color 0.15s;
	}
	.dringend .erledigen {
		background: var(--warnung);
	}
	.erledigen:hover {
		background: var(--text);
	}
	@media (max-width: 559px) {
		.aufgabe {
			grid-template-columns: 40px minmax(0, 1fr);
		}
		.symbol {
			width: 40px;
			height: 40px;
		}
		.erledigen {
			grid-column: 1 / -1;
			justify-content: center;
		}
	}
	.alles-gut {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0;
		padding: var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.alles-gut span {
		color: var(--text);
	}
	.als-naechstes {
		position: relative;
		overflow: hidden;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 6px var(--abstand-5);
		margin-top: var(--abstand-2);
		padding: var(--abstand-5);
		border-radius: var(--radius-gross);
		background: #0b4a50;
		color: #fff;
	}
	.als-naechstes .eti {
		grid-column: 1 / -1;
		color: #9fd0cf;
	}
	.als-naechstes > span {
		position: relative;
	}
	.gross-titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.4rem;
	}
	.hell {
		color: #c9e3e2;
		font-size: var(--text-mittel);
	}
	.deko {
		position: absolute;
		right: 0;
		bottom: 0;
		width: 300px;
		height: 120px;
	}
	@media (max-width: 559px) {
		.deko {
			opacity: 0.35;
		}
	}
	.deko path {
		fill: rgb(255 255 255 / 0.07);
	}
	.deko .zelt {
		fill: #f6c453;
		opacity: 0.85;
	}
	.deko .mond {
		fill: #f2e6c9;
		opacity: 0.8;
	}
	@media (prefers-reduced-motion: no-preference) {
		.deko .mond {
			animation: leuchten 4s ease-in-out infinite alternate;
		}
	}
	@keyframes leuchten {
		to {
			opacity: 0.45;
		}
	}
	.kinder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.kind {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-4);
		padding: var(--abstand-4) var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
		transition: border-color 0.15s;
	}
	.kind:hover {
		border-color: var(--akzent);
	}
	.kind > :global(svg) {
		color: var(--akzent);
	}
	.punkt-initiale {
		width: 56px;
		height: 56px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: #fff;
		font-family: var(--schrift-anzeige);
		font-size: 28px;
	}
	.kind-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		font-size: 14px;
	}
	.kind-text strong {
		font-size: 17px;
	}
	.punkt {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		margin-top: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
</style>
