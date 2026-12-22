<script lang="ts">
	import MaterialMarke from '#lib/components/material/MaterialMarke.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielVerweis from '#lib/components/spiele/SpielVerweis.svelte';
	import RitualVerweis from '#lib/components/rituale/RitualVerweis.svelte';
	import SpielgeschichteDruck from '#lib/components/spielgeschichten/SpielgeschichteDruck.svelte';
	import SpielgeschichteMenue from '#lib/components/spielgeschichten/SpielgeschichteMenue.svelte';
	import Einplanen from '#lib/components/gruppenstunden/Einplanen.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import { geplantAn } from '#lib/demo/wochenplan.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { ORT_ICON, ORT_TEXT, anlassText } from '#lib/demo/gruppenstunden.ts';
	import {
		NACHT_CHECKLISTE,
		NACHT_QUELLE,
		SG_ART_ICON,
		SG_ART_TEXT,
		sgAchtungListe,
		sgMaterialListe,
		type Kapitel
	} from '#lib/demo/spielgeschichten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Spielgeschichte oder Geländespiel im Detail (Block B, 13.12.).
	 *
	 * Reise: Zeitleiste vom Einstieg über die Kapitel zum Abschluss; zwischen
	 * den Kapiteln steht das Ritual, in jedem Kapitel die Stichworte je Rolle
	 * und die Spiele. Posten: Einstieg, dann die Spielzeit mit Zentrale und
	 * Postenkarten (Bringen → Aufgabe → Bekommt), dann der Abschluss.
	 *
	 * Bei Nacht steht die Checkliste der Nachtaktionen-Mappe automatisch da,
	 * dazu Alternative, Lichtstation und gutes Ende der Geschichte.
	 *
	 * Drucken (Menü): Regiebuch (diese Seite), Pässe für die Kinder oder
	 * Karten für die Leitung (Rollen bzw. Posten).
	 */
	let { data }: PageProps = $props();
	const g = $derived(demo.spielgeschichten.find((x) => x.id === data.id));
	const leitung = $derived(demo.rolle === 'leitung');
	const spielVon = (id: string) => demo.spiele.find((s) => s.id === id);
	const material = $derived(g ? sgMaterialListe(g, demo.spiele) : []);
	const achtung = $derived(g ? sgAchtungListe(g, demo.spiele) : []);
	const leitungsRollen = $derived(g ? g.rollen.filter((r) => r.wer === 'leitung') : []);
	const kinderRollen = $derived(g ? g.rollen.filter((r) => r.wer === 'kinder') : []);
	/* Startminuten: Reise fortlaufend, Posten nach dem Einstieg alle gleichzeitig. */
	const startKapitel = $derived(
		g?.art === 'reise'
			? g.kapitel.map(
					(_, i) => g.einstieg.minuten + g.kapitel.slice(0, i).reduce((s, k) => s + k.minuten, 0)
				)
			: []
	);
	const abschlussStart = $derived(g ? g.dauer - g.abschluss.minuten : 0);

	/* Block C: Einplanen auf einen Termin, sichtbar nur für die Leitung. */
	let einplanenOffen = $state(false);
	const geplant = $derived(leitung && g ? geplantAn('spielgeschichte', g.id) : []);
	let abgehakt = $state<string[]>([]);
	$effect.pre(() => {
		void data.id;
		abgehakt = [];
	});

	/* Was gerade gedruckt wird; danach wieder das Regiebuch. */
	let druck = $state<'regie' | 'pass' | 'karten'>('regie');
	async function drucken(was: typeof druck) {
		druck = was;
		await tick();
		window.print();
		druck = 'regie';
	}
</script>

<svelte:head
	><title>{g?.titel ?? 'Spielgeschichte'} · Spielgeschichten · Jungschar-Hub</title></svelte:head
>

{#snippet station(k: Kapitel, von: number, art: 'start' | 'kapitel' | 'ende')}
	<li data-art={art}>
		<span class="zeit">{von}–{von + k.minuten} Min</span>
		<div class="phase">
			<h3>{k.titel}</h3>
			{#if k.text}<p>{k.text}</p>{/if}
			{#if k.ueberleitung?.length}
				<ul class="ueberleitung" aria-label="Stichworte für „{k.titel}“">
					{#each k.ueberleitung as u, i (i)}
						<li><strong>{u.rolle}:</strong> {u.stichworte}</li>
					{/each}
				</ul>
			{/if}
			{#if k.ritual}<div class="ritual-platz"><RitualVerweis id={k.ritual} /></div>{/if}
			{#if k.spiele?.length}
				<ul class="spiele" aria-label="Spiele für „{k.titel}“">
					{#each k.spiele as id (id)}
						{@const s = spielVon(id)}
						{#if s}<li><SpielVerweis spiel={s} /></li>{/if}
					{/each}
				</ul>
			{/if}
		</div>
	</li>
{/snippet}

<RueckLink
	href={resolve('/spielgeschichten')}
	text="Spielgeschichten"
	bezeichnung="Zurück zu den Spielgeschichten"
/>
{#if !g}
	<SeitenKopf titel="Spielgeschichte" />
	<Leer
		titel="Diese Geschichte gibt es nicht (mehr)"
		text="Vielleicht wurde sie gelöscht. In der Sammlung findest du alle anderen."
	/>
{:else}
	<header class="kopf" class:druck={druck === 'regie'} data-art={g.art}>
		<div class="kopf-zeile">
			<span class="band">
				<Icon name={SG_ART_ICON[g.art]} groesse={16} />
				{SG_ART_TEXT[g.art]} · {anlassText(g.anlass)}
			</span>
			<span class="werkzeuge">
				<MerkKnopf id={g.id} titel={g.titel} art="spielgeschichte" />
				<MehrMenue
					bezeichnung="Drucken"
					text="Drucken"
					icon="printer"
					eintraege={[
						{ text: 'Regiebuch (diese Seite)', aktion: () => drucken('regie') },
						{ text: `${g.pass.titel} für die Kinder`, aktion: () => drucken('pass') },
						{
							text:
								g.art === 'posten'
									? 'Postenkarten für die Leitung'
									: 'Rollenkarten für die Leitung',
							aktion: () => drucken('karten')
						}
					]}
				/>
				{#if leitung}
					<Knopf
						class="nur-symbol-schmal"
						aria-label="Einplanen"
						title="Einplanen"
						onclick={() => (einplanenOffen = true)}
						><Icon name="calendar-plus" groesse={18} /><span class="knopf-text">Einplanen</span
						></Knopf
					>
					<SpielgeschichteMenue
						spielgeschichte={g}
						knopf
						ongeloescht={() => goto(resolve('/spielgeschichten'))}
					/>
				{/if}
			</span>
		</div>
		<h1>{g.titel}</h1>
		<p class="kurz">{g.kurz}</p>
		<ul class="eckdaten" aria-label="Eckdaten">
			<li>
				<Icon name="smile" groesse={17} /><span class="unsichtbar">Alter:</span
				>{g.alterVon}–{g.alterBis}
				J.
			</li>
			<li><Icon name="clock" groesse={17} /><span class="unsichtbar">Dauer:</span>{g.dauer} Min</li>
			<li><Icon name="user" groesse={17} />mind. {g.leitung} Leitende</li>
			<li><Icon name="users" groesse={17} />ab {g.kinderAb} Kindern</li>
			<li>
				<Icon name={ORT_ICON[g.ort]} groesse={17} /><span class="unsichtbar">Wo:</span>{ORT_TEXT[
					g.ort
				]}
			</li>
			{#if g.abends}<li><Icon name="moon" groesse={17} />Nachts</li>{/if}
		</ul>
		<p class="geschichte"><strong>Die Geschichte:</strong> {g.geschichte}</p>
		{#if g.art === 'posten'}
			<p class="ziel"><strong>Geschafft, wenn:</strong> {g.ziel}</p>
		{/if}
		{#if geplant.length}
			<p class="geplant">
				<Icon name="calendar-days" groesse={17} />
				<span
					>Geplant für {geplant.map((t) => `${t.titel} am ${formatTag(t.start)}`).join(', ')}</span
				>
			</p>
		{/if}
	</header>
	{#if leitung}
		<Einplanen bind:offen={einplanenOffen} art="spielgeschichte" id={g.id} titel={g.titel} />
	{/if}

	<div class="teile" class:druck={druck === 'regie'}>
		<div class="spalte links">
			{#if g.abends}
				<section class="teil nacht-teil" aria-labelledby="sg-nacht">
					<h2 id="sg-nacht"><Icon name="moon" groesse={20} /> Spielen in der Nacht</h2>
					<dl class="nacht">
						{#if g.alternative?.length}
							<dt>Alternative zur gleichen Zeit</dt>
							<dd>
								<ul class="liste">
									{#each g.alternative as a (a)}<li>{a}</li>{/each}
								</ul>
							</dd>
						{/if}
						{#if g.lichtstation}<dt>Lichtstation</dt>
							<dd>{g.lichtstation}</dd>{/if}
						{#if g.happyEnd}<dt>Gutes Ende</dt>
							<dd>{g.happyEnd}</dd>{/if}
					</dl>
					<details class="checkliste">
						<summary>Checkliste für jedes Spiel im Dunkeln</summary>
						<ul class="liste">
							{#each NACHT_CHECKLISTE as c (c)}<li>{c}</li>{/each}
						</ul>
						<p class="quelle">Nach der {NACHT_QUELLE}.</p>
					</details>
				</section>
			{/if}
			{#if achtung.length}
				<section class="teil achtung-teil" aria-labelledby="sg-achtung">
					<h2 id="sg-achtung"><Icon name="triangle-alert" groesse={20} /> Darauf achten</h2>
					<ul class="liste">
						{#each achtung as a (a.text)}<li>
								{a.text}{#if a.spiele.length}<small class="herkunft">{a.spiele.join(', ')}</small
									>{/if}
							</li>{/each}
					</ul>
				</section>
			{/if}
			<section class="teil rollen-teil" aria-labelledby="sg-rollen">
				<h2 id="sg-rollen"><Icon name="shirt" groesse={20} /> Rollen</h2>
				<ul class="rollen">
					{#each leitungsRollen as r (r.name)}
						<li class="rolle">
							<strong>{r.name}</strong>
							<span>{r.aufgabe}</span>
							{#if r.verkleidung}<small><Icon name="shirt" groesse={14} /> {r.verkleidung}</small
								>{/if}
						</li>
					{/each}
				</ul>
				{#if kinderRollen.length}
					<p class="kinder-rolle">
						<Icon name="smile" groesse={16} />
						<span
							>{#each kinderRollen as r, i (r.name)}{i ? ' · ' : ''}<strong
									>Die Kinder sind {r.name}:</strong
								>
								{r.aufgabe}{/each}</span
						>
					</p>
				{/if}
				{#if g.art === 'posten'}
					<p class="kinder-rolle">
						<Icon name="users" groesse={16} />
						<span><strong>Gruppen:</strong> {g.gruppen.groesse}, {g.gruppen.wie}.</span>
					</p>
				{/if}
			</section>
			<section class="teil material-teil" aria-labelledby="sg-vorbereiten">
				<h2 id="sg-vorbereiten">Vorbereiten</h2>
				<ul class="material">
					{#each g.vorbereitung as v (v)}
						<li>
							<label
								><input type="checkbox" bind:group={abgehakt} value={`v:${v}`} /><span>{v}</span
								></label
							>
						</li>
					{/each}
				</ul>
				<h3 class="unter">Material</h3>
				{#if material.length === 0}<p class="leise">Kein Material nötig.</p>{/if}
				<ul class="material">
					{#each material as m (m.text)}
						<li>
							<label
								><input type="checkbox" bind:group={abgehakt} value={m.text} /><span
									>{m.text}{#if m.spiele.length}<small class="herkunft">{m.spiele.join(', ')}</small
										>{/if}</span
								></label
							>
							<MaterialMarke zeile={m.text} />
						</li>
					{/each}
				</ul>
			</section>
			{#if g.varianten?.length}
				<section class="teil varianten-teil" aria-labelledby="sg-varianten">
					<h2 id="sg-varianten">Varianten</h2>
					<ul class="liste">
						{#each g.varianten as v (v)}<li>{v}</li>{/each}
					</ul>
				</section>
			{/if}
		</div>

		<div class="spalte rechts">
			<section class="teil ablauf-teil" aria-labelledby="sg-ablauf">
				<h2 id="sg-ablauf">Ablauf</h2>
				{#if g.art === 'reise'}
					{#if g.ritual}
						<p class="ritual">
							<Icon name="sparkles" groesse={16} /><span
								><strong>Ritual nach jedem Kapitel:</strong> {g.ritual}</span
							>
						</p>
					{/if}
					<ol class="phasen">
						{@render station(g.einstieg, 0, 'start')}
						{#each g.kapitel as k, i (i)}
							{@render station(k, startKapitel[i], 'kapitel')}
						{/each}
						{@render station(g.abschluss, abschlussStart, 'ende')}
					</ol>
				{:else}
					<ol class="phasen">
						{@render station(g.einstieg, 0, 'start')}
						<li data-art="posten">
							<span class="zeit">{g.einstieg.minuten}–{g.einstieg.minuten + g.spielzeit} Min</span>
							<div class="phase">
								<h3>Spielzeit: Gruppen ziehen frei</h3>
								<p>
									Alle Posten sind gleichzeitig offen. Die Gruppen wählen selbst die Reihenfolge{g.posten.some(
										(p) => p.erstNach
									)
										? ', manche Posten gehen erst später'
										: ''}.
								</p>
								<div class="zentrale">
									<strong><Icon name="flame" groesse={16} /> {g.zentrale.titel} (Zentrale)</strong>
									<span>{g.zentrale.aufgabe}</span>
									{#if g.zentrale.gibt?.length}<small>Gibt aus: {g.zentrale.gibt.join(', ')}</small
										>{/if}
									{#if g.versteckt?.length}<small
											>Im Gelände versteckt: {g.versteckt.join(', ')}</small
										>{/if}
								</div>
							</div>
						</li>
						{@render station(g.abschluss, abschlussStart, 'ende')}
					</ol>
					<h3 class="unter">Die Posten</h3>
					<ul class="posten">
						{#each g.posten as p (p.id)}
							<li class="posten-karte">
								<div class="posten-kopf">
									<strong>{p.titel}</strong>
									<span class="pille">{p.rolle}</span>
								</div>
								<ol class="schritte">
									{#if p.bringen}
										<li>
											<span class="schritt">Bringen</span>
											{p.bringen.was}
											<small
												>({p.bringen.von === 'zentrale'
													? `gibt es bei ${g.zentrale.titel}`
													: p.bringen.von === 'gelaende'
														? 'im Gelände versteckt'
														: `von ${g.posten.find((x) => x.id === p.bringen?.von)?.titel ?? p.bringen.von}`})</small
											>
										</li>
									{/if}
									<li><span class="schritt">Aufgabe</span> {p.aufgabe}</li>
									<li><span class="schritt">Bekommt</span> {p.belohnung}</li>
								</ol>
								{#if p.erstNach}
									<small class="erst"
										>Erst, wenn {p.erstNach === 'alle'
											? 'alle anderen Posten geschafft sind'
											: p.erstNach
													.map((x) => g.posten.find((q) => q.id === x)?.titel ?? x)
													.join(', ') + ' geschafft ist'}.</small
									>
								{/if}
								{#if p.saetze?.length}
									<p class="saetze">
										{#each p.saetze as s, i (i)}<q>{s}</q>
										{/each}
									</p>
								{/if}
								{#if p.hinweise?.length}
									<details class="hinweise">
										<summary>Hinweise, wenn es hakt</summary>
										<ol>
											{#each p.hinweise as h, i (i)}<li>{h}</li>{/each}
										</ol>
									</details>
								{/if}
								{#if p.spiele?.length}
									<ul class="spiele">
										{#each p.spiele as id (id)}
											{@const s = spielVon(id)}
											{#if s}<li><SpielVerweis spiel={s} /></li>{/if}
										{/each}
									</ul>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
			</section>
			{#if g.quelle}
				{@const i = g.quelle.indexOf('https://')}
				<p class="quelle" data-quelle>
					Quelle: {i < 0 ? g.quelle : g.quelle.slice(0, i).replace(/[:\s]+$/, '')}
					{#if i >= 0}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- externer Link -->
						<a href={g.quelle.slice(i)} target="_blank" rel="noopener noreferrer">Zum Original ↗</a>
					{/if}
				</p>
			{/if}
		</div>
	</div>

	<SpielgeschichteDruck spielgeschichte={g} was={druck} />
{/if}

<style>
	/* Block D: „haben wir / fehlt“ unter dem Text, bündig mit ihm. */
	.material li > :global(.marke) {
		margin: -4px 0 4px calc(20px + var(--abstand-3));
	}
	.ritual-platz {
		margin-top: var(--abstand-2);
		max-width: 26rem;
	}
	/* Am Handy sind „Einplanen“ und „Bearbeiten“ nur Symbole, damit die Knöpfe in eine Zeile passen. */
	@media (max-width: 600px) {
		.kopf-zeile :global(.nur-symbol-schmal) {
			width: 44px;
			padding: 0;
			justify-content: center;
		}
		.kopf-zeile :global(.nur-symbol-schmal .knopf-text) {
			display: none;
		}
	}
	.kopf {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		max-width: 1360px;
		margin: var(--abstand-2) auto var(--abstand-4);
		padding: var(--abstand-4) var(--abstand-5) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		border-top: 5px solid var(--ton);
		box-shadow: 0 6px 20px rgb(11 74 80 / 0.08);
		box-sizing: border-box;
	}
	.kopf[data-art='posten'] {
		--ton: var(--erfolg);
		--ton-flaeche: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
	}
	.kopf-zeile {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.band {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: 4px 12px;
		border-radius: var(--radius-pille);
		background: var(--ton-flaeche);
		/* Kontrast-Scan 14.12.: reiner Ton war hell bei Bento/Klar zu schwach (4,2:1). */
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.werkzeuge {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		align-items: center;
		gap: var(--abstand-2);
	}
	/* Bei 320 px sonst zwei Zeilen: „Drucken“ zeigt dort nur das Symbol, der Name bleibt. */
	@media (max-width: 345px) {
		.werkzeuge {
			gap: 2px;
		}
		.werkzeuge :global(.mit-text .pille) {
			gap: 40px;
			width: 40px;
			height: 40px;
			box-sizing: border-box;
			padding: 0 0 0 10px;
			justify-content: flex-start;
			overflow: hidden;
			white-space: nowrap;
		}
		.werkzeuge :global(.mit-text .pille > svg) {
			flex: none;
		}
	}
	.geplant {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: var(--abstand-3) 0 0;
		padding: 4px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.geplant :global(svg) {
		flex: none;
		color: var(--erfolg);
	}
	h1 {
		margin: var(--abstand-3) 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(30px, 5vw, 44px);
		line-height: 1.1;
	}
	.kurz {
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
	}
	.eckdaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-4);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.eckdaten :global(svg) {
		color: var(--ton);
	}
	.geschichte,
	.ziel {
		margin: var(--abstand-3) 0 0;
		max-width: 75ch;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.teile {
		display: grid;
		gap: var(--abstand-4);
		max-width: 1360px;
		margin: 0 auto;
	}
	.spalte {
		display: contents;
	}
	.ablauf-teil {
		order: 1;
	}
	.varianten-teil,
	.quelle {
		order: 2;
	}
	@media (min-width: 900px) {
		.teile {
			grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
			align-items: start;
		}
		.spalte {
			display: flex;
			flex-direction: column;
			gap: var(--abstand-4);
		}
	}
	.teil {
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: 0 6px 20px rgb(11 74 80 / 0.08);
	}
	h2 {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-3);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	h3 {
		margin: 0;
		font-size: 1.05rem;
	}
	.unter {
		margin: var(--abstand-4) 0 var(--abstand-2);
	}
	.achtung-teil {
		background: color-mix(in srgb, var(--hinweis-flaeche) 70%, var(--flaeche));
		border: 1px solid color-mix(in srgb, var(--hinweis-text) 30%, transparent);
	}
	.achtung-teil h2 {
		color: var(--hinweis-text);
	}
	.nacht-teil {
		border: 1px solid color-mix(in srgb, var(--akzent) 35%, transparent);
	}
	.nacht {
		margin: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.nacht dt {
		font-weight: 700;
	}
	.nacht dd {
		margin: 0 0 var(--abstand-2);
	}
	.checkliste summary,
	.hinweise summary {
		cursor: pointer;
		font-weight: 700;
		color: var(--akzent);
		min-height: 32px;
		display: flex;
		align-items: center;
	}
	.checkliste .liste {
		margin-top: var(--abstand-2);
	}
	.quelle a {
		color: var(--akzent);
		font-weight: 700;
	}
	.quelle {
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.liste {
		margin: 0;
		padding-left: 1.2em;
		display: grid;
		gap: var(--abstand-2);
	}
	.liste li::marker {
		color: var(--akzent);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.rollen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
	}
	.rolle {
		display: grid;
		gap: 2px;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1px solid var(--farbe-linie);
		font-size: var(--text-klein);
	}
	.rolle strong {
		font-size: 1rem;
	}
	.rolle small {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--text-leise);
	}
	.kinder-rolle {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: var(--abstand-3) 0 0;
	}
	.kinder-rolle :global(svg) {
		flex: none;
		margin-top: 3px;
		color: var(--akzent);
	}
	.herkunft {
		display: block;
		font-size: var(--text-etikett);
		color: var(--text-leise);
	}
	.herkunft::before {
		content: 'aus ';
	}
	.material {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
	}
	.material label {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		min-height: 40px;
		padding: var(--abstand-1) 0;
		cursor: pointer;
	}
	.material input {
		/* Schrumpft sonst neben zweizeiligem Text (H-LAY-02). */
		flex: none;
		width: 20px;
		height: 20px;
		margin: 2px 0 0;
		accent-color: var(--akzent);
	}
	.material input:checked + span {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.ritual {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-4);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	.ritual :global(svg) {
		flex: none;
		margin-top: 3px;
		color: var(--akzent);
	}
	/* Ablauf als Zeitleiste wie bei den Gruppenstunden. */
	.phasen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
	}
	.phasen > li {
		display: grid;
		grid-template-columns: 6.5em minmax(0, 1fr);
		gap: var(--abstand-3);
	}
	.zeit {
		padding-top: 3px;
		font-weight: 700;
		font-size: var(--text-klein);
		color: var(--akzent);
		font-variant-numeric: tabular-nums;
	}
	.phase {
		position: relative;
		padding: 0 0 var(--abstand-4) var(--abstand-4);
		border-left: 2px solid color-mix(in srgb, var(--akzent) 35%, transparent);
	}
	.phase::before {
		content: '';
		position: absolute;
		left: -7px;
		top: 6px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--akzent);
	}
	/* Ein- und Ausstieg als Ring, damit die Kapitel dazwischen herausstechen. */
	li[data-art='start'] .phase::before,
	li[data-art='ende'] .phase::before {
		background: var(--flaeche);
		border: 2px solid var(--akzent);
		box-sizing: border-box;
	}
	.phasen > li:last-child .phase {
		padding-bottom: 0;
	}
	.phase p {
		margin: var(--abstand-1) 0 0;
	}
	.ueberleitung {
		list-style: none;
		margin: var(--abstand-2) 0 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-left: 3px solid color-mix(in srgb, var(--akzent) 40%, transparent);
		background: var(--flaeche-zart);
		border-radius: 0 var(--radius-mittel) var(--radius-mittel) 0;
		display: grid;
		gap: 2px;
		font-size: var(--text-klein);
	}
	.spiele {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	}
	.zentrale {
		display: grid;
		gap: 2px;
		margin-top: var(--abstand-3);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1.5px dashed color-mix(in srgb, var(--akzent) 50%, transparent);
	}
	.zentrale strong {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.zentrale small {
		color: var(--text-leise);
	}
	.posten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
	}
	.posten-karte {
		display: grid;
		gap: var(--abstand-2);
		align-content: start;
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1px solid var(--farbe-linie);
		border-top: 4px solid var(--erfolg);
	}
	.posten-kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		flex-wrap: wrap;
	}
	.posten-kopf strong {
		font-size: 1.05rem;
	}
	.pille {
		padding: 2px 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
		color: var(--erfolg);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.schritte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		font-size: var(--text-klein);
	}
	.schritt {
		display: inline-block;
		min-width: 5.2em;
		font-weight: 700;
		color: var(--erfolg);
	}
	.schritte small,
	.erst {
		color: var(--text-leise);
	}
	.saetze {
		margin: 0;
		font-size: var(--text-klein);
		font-style: italic;
		color: var(--text-leise);
	}
	.hinweise ol {
		margin: var(--abstand-1) 0 0;
		padding-left: 1.3em;
		font-size: var(--text-klein);
	}
	@media (max-width: 559px) {
		.kopf {
			padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		}
		.phasen > li {
			grid-template-columns: 1fr;
			gap: var(--abstand-1);
		}
		.zeit {
			padding-left: calc(var(--abstand-4) + 2px);
		}
	}
	/* Drucken: Regiebuch schwarz auf weiß; Pässe und Karten druckt SpielgeschichteDruck. */
	@media print {
		@page {
			size: A4 portrait;
			margin: 14mm;
		}
		:global(body:has(.druck) *:not(:has(.druck)):not(.druck):not(.druck *)) {
			display: none !important;
		}
		:global(body:has(.druck) *:has(.druck)) {
			display: block !important;
			position: static !important;
			margin: 0 !important;
			padding: 0 !important;
			min-height: 0 !important;
			max-width: none !important;
			background: none !important;
			box-shadow: none !important;
		}
		.druck,
		.druck :global(*) {
			color-scheme: light;
			color: #000 !important;
			background: #fff !important;
		}
		.kopf {
			box-shadow: none;
			border: 0;
			padding: 0 0 6mm;
		}
		.werkzeuge,
		.spiele :global(.eckdaten),
		.material-teil input {
			display: none !important;
		}
		.teile {
			display: flex !important;
			flex-direction: column;
			align-items: stretch !important;
		}
		.spalte {
			display: contents !important;
		}
		.teil {
			box-shadow: none;
			border: 1px solid #999;
			margin: 0 0 4mm;
			break-inside: avoid;
		}
		.ablauf-teil {
			break-inside: auto;
		}
		.phasen > li,
		.posten-karte {
			break-inside: avoid;
		}
		details > :global(*) {
			display: block !important;
		}
	}
</style>
