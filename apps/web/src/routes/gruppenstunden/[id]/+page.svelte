<script lang="ts">
	import Anhaenge from '#lib/components/Anhaenge.svelte';
	import { geraet } from '#lib/testraum/art.ts';
	import { DOKUMENT_VORLAGEN } from '#lib/vorlagen.ts';
	import IdeenBild from '#lib/components/IdeenBild.svelte';
	import MaterialMarke from '#lib/components/material/MaterialMarke.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import GruppenstundeMenue from '#lib/components/gruppenstunden/GruppenstundeMenue.svelte';
	import Einplanen from '#lib/components/gruppenstunden/Einplanen.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import StundeDruck from '#lib/components/druck/StundeDruck.svelte';
	import { druckWahl, druckWahlSetzen } from '#lib/druckwahl.svelte.ts';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import { geplantAn } from '#lib/demo/wochenplan.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import SpielVerweis from '#lib/components/spiele/SpielVerweis.svelte';
	import RitualVerweis from '#lib/components/rituale/RitualVerweis.svelte';
	import {
		ART_ICON,
		ART_TEXT,
		ORT_ICON,
		ORT_TEXT,
		achtungListe,
		anlassText,
		gehtDaheim,
		materialListe
	} from '#lib/demo/gruppenstunden.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { PageProps } from './$types';

	/*
	 * Gruppenstunde im Detail (Ausbau 13.12.): Worum es geht, Darauf achten,
	 * Material zum Abhaken und der Ablauf als Zeitleiste mit Minuten. Spiele
	 * einer Phase stehen als kleine Karten dabei und führen zur Spielseite.
	 * Drucken ergibt einen Stundenplan auf Papier.
	 *
	 * User 13.12.: Material und „Darauf achten“ kommen auch aus den
	 * verknüpften Spielen, jeweils mit dem Spielnamen dazu. Die Leitung hat
	 * oben einen sichtbaren „Bearbeiten“-Knopf.
	 */
	let { data }: PageProps = $props();
	const g = $derived(demo.gruppenstunden.find((x) => x.id === data.id));
	const basteln = $derived(g?.art === 'basteln');
	const liste = $derived(basteln ? resolve('/basteln') : resolve('/gruppenstunden'));
	const leitung = $derived(demo.rolle === 'leitung');
	const spielVon = (id: string) => demo.spiele.find((s) => s.id === id);
	const material = $derived(g ? materialListe(g, demo.spiele) : []);
	const achtung = $derived(g ? achtungListe(g, demo.spiele) : []);
	/* Startminute jeder Phase, z. B. 0, 15, 40. */
	const start = $derived(
		g ? g.phasen.map((_, i) => g.phasen.slice(0, i).reduce((s, p) => s + p.minuten, 0)) : []
	);
	/* Block C: Einplanen auf einen Termin, sichtbar nur für die Leitung. */
	let einplanenOffen = $state(false);
	const geplant = $derived(leitung && g ? geplantAn('gruppenstunde', g.id) : []);
	let druckenOffen = $state(false);
	const mitAnleitung = $derived(!!g?.phasen.some((p) => p.ritual || p.spiele?.length));
	let abgehakt = $state<string[]>([]);
	$effect.pre(() => {
		void data.id;
		abgehakt = [];
	});
</script>

<svelte:head
	><title
		>{g?.titel ?? 'Gruppenstunde'} · {basteln ? 'Basteln' : 'Gruppenstunden'} · Jungschar-Hub</title
	></svelte:head
>

<RueckLink
	href={liste}
	text={basteln ? 'Basteln' : 'Gruppenstunden'}
	bezeichnung={basteln ? 'Zurück zum Basteln' : 'Zurück zu den Gruppenstunden'}
/>
{#if !g}
	<SeitenKopf titel="Gruppenstunde" />
	<Leer
		titel="Diese Idee gibt es nicht (mehr)"
		text="Vielleicht wurde sie gelöscht. In der Sammlung findest du alle anderen."
	/>
{:else}
	<header class="kopf" data-art={g.art}>
		<IdeenBild idee={g} kopf />
		<div class="kopf-zeile">
			<span class="band">
				<Icon name={ART_ICON[g.art]} groesse={16} />
				{ART_TEXT[g.art]} · {anlassText(g.anlass)}
			</span>
			<span class="werkzeuge">
				<MerkKnopf id={g.id} titel={g.titel} art="gruppenstunde" />
				<button
					type="button"
					class="rund"
					aria-label="Gruppenstunde drucken"
					title="Drucken"
					onclick={() => (druckenOffen = true)}><Icon name="printer" groesse={18} /></button
				>
				{#if leitung}
					<Knopf
						class="nur-symbol-schmal"
						aria-label="Einplanen"
						title="Einplanen"
						onclick={() => (einplanenOffen = true)}
						><Icon name="calendar-plus" groesse={18} /><span class="knopf-text">Einplanen</span
						></Knopf
					>
					<GruppenstundeMenue gruppenstunde={g} knopf ongeloescht={() => goto(liste)} />
				{/if}
			</span>
		</div>
		<h1>{g.titel}</h1>
		<p class="kurz">{g.kurz}</p>
		<ul class="eckdaten" aria-label="Eckdaten">
			<li>
				<Icon name="smile" groesse={18} /><span class="unsichtbar">Alter:</span
				>{g.alterVon}–{g.alterBis} J.
			</li>
			<li><Icon name="clock" groesse={18} /><span class="unsichtbar">Dauer:</span>{g.dauer} Min</li>
			<li>
				<Icon name={ORT_ICON[g.ort]} groesse={18} /><span class="unsichtbar">Wo:</span>{ORT_TEXT[
					g.ort
				]}
			</li>
			{#if basteln && gehtDaheim(g)}<li>
					<Icon name="start" groesse={18} />Auch daheim
				</li>{/if}
			{#if g.abends}<li><Icon name="moon" groesse={18} />Braucht Dunkelheit</li>{/if}
			<li>
				<Icon name="list-checks" groesse={18} />{g.phasen.length}
				{g.phasen.length === 1 ? 'Phase' : 'Phasen'}
			</li>
		</ul>
		{#if g.ziel}<p class="ziel"><strong>Worum es geht:</strong> {g.ziel}</p>{/if}
		{#if geplant.length}
			<p class="geplant">
				<Icon name="calendar-days" groesse={18} />
				<span
					>Geplant für {geplant.map((t) => `${t.titel} am ${formatTag(t.start)}`).join(', ')}</span
				>
			</p>
		{/if}
	</header>
	{#if leitung}
		<Einplanen bind:offen={einplanenOffen} art="gruppenstunde" id={g.id} titel={g.titel} />
	{/if}

	<div class="teile">
		<div class="spalte links">
			{#if achtung.length}
				<section class="teil achtung-teil" aria-labelledby="gs-achtung">
					<h2 id="gs-achtung"><Icon name="triangle-alert" groesse={20} /> Darauf achten</h2>
					<ul class="liste">
						{#each achtung as a (a.text)}<li>
								{a.text}{#if a.spiele.length}<small class="herkunft">{a.spiele.join(', ')}</small
									>{/if}
							</li>{/each}
					</ul>
				</section>
			{/if}
			<section class="teil material-teil" aria-labelledby="gs-material">
				<h2 id="gs-material">Material</h2>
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
				{#if material.length > 0 && material.every((m) => abgehakt.includes(m.text))}
					<p class="bereit" role="status"><Icon name="check" groesse={16} /> Alles da.</p>
				{/if}
			</section>
			{#if g.varianten?.length}
				<section class="teil varianten-teil" aria-labelledby="gs-varianten">
					<h2 id="gs-varianten">Varianten</h2>
					<ul class="liste">
						{#each g.varianten as v (v)}<li>{v}</li>{/each}
					</ul>
				</section>
			{/if}
			{#if geraet.echt && demo.rolle === 'leitung'}
				<section class="teil" aria-labelledby="gs-anhaenge">
					<h2 id="gs-anhaenge">Anhänge</h2>
					<!-- Wechselt man auf derselben Seite zur nächsten Idee, beginnt alles neu. -->
					{#key g.id}
						<Anhaenge
							sammlung="gruppenstunden"
							ziel={g.id}
							aendern
							erklaerung="Zu sehen für die ganze Leitung."
							vorlagen={DOKUMENT_VORLAGEN}
						/>
					{/key}
				</section>
			{/if}
		</div>

		<div class="spalte rechts">
			<section class="teil ablauf-teil" aria-labelledby="gs-ablauf">
				<h2 id="gs-ablauf">Ablauf</h2>
				<ol class="phasen">
					{#each g.phasen as p, i (i)}
						<li>
							<span class="zeit">{start[i]}–{start[i] + p.minuten} Min</span>
							<div class="phase">
								<h3>{p.titel || `Phase ${i + 1}`}</h3>
								{#if p.text}<p>{p.text}</p>{/if}
								{#if p.ritual}<div class="ritual-platz"><RitualVerweis id={p.ritual} /></div>{/if}
								{#if p.spiele?.length}
									<ul class="spiele" aria-label="Spiele für „{p.titel}“">
										{#each p.spiele as id (id)}
											{@const s = spielVon(id)}
											{#if s}<li><SpielVerweis spiel={s} /></li>{/if}
										{/each}
									</ul>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
			</section>
		</div>
	</div>

	<DruckDialog
		bind:offen={druckenOffen}
		umfang={mitAnleitung
			? [
					{ wert: 'ablauf', text: 'Ablauf', icon: 'notebook-pen', hinweis: 'Zeiten und Material' },
					{
						wert: 'spiele',
						text: 'Ablauf und Spiele',
						icon: 'book-open',
						hinweis: 'mit allen Anleitungen'
					}
				]
			: undefined}
		wert={druckWahl.stunde}
		onumfang={(stunde) => druckWahlSetzen({ stunde })}
	/>
	<StundeDruck
		stunde={g}
		spiele={demo.spiele}
		umfang={druckWahl.stunde}
		bunt={druckWahl.farbe === 'bunt'}
	/>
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
	.kopf[data-art='basteln'] {
		--ton: var(--zweit-text);
		--ton-flaeche: var(--zweit-flaeche);
	}
	.kopf[data-art='spielestunde'] {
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
		align-items: center;
		gap: var(--abstand-2);
	}
	.rund {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 1px solid var(--farbe-linie);
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}
	.rund:hover {
		border-color: var(--akzent);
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
	.ziel {
		margin: var(--abstand-3) 0 0;
		max-width: 70ch;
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
	.werkzeuge {
		flex-wrap: wrap;
		justify-content: flex-end;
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
	/* Handy: Achtung, Material, Ablauf, Varianten; PC: zwei Spalten wie beim Spiel. */
	.spalte {
		display: contents;
	}
	.ablauf-teil {
		order: 1;
	}
	.varianten-teil {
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
	.achtung-teil {
		background: color-mix(in srgb, var(--hinweis-flaeche) 70%, var(--flaeche));
		border: 1px solid color-mix(in srgb, var(--hinweis-text) 30%, transparent);
	}
	.achtung-teil h2 {
		color: var(--hinweis-text);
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
	/* Aus welchem Spiel ein Punkt kommt (User 13.12.). */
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
	.bereit {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: var(--abstand-2) 0 0;
		color: var(--erfolg);
		font-weight: 700;
	}
	/* Ablauf als Zeitleiste: links die Minuten, eine Linie verbindet die Phasen. */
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
	.phasen > li:last-child .phase {
		padding-bottom: 0;
	}
	h3 {
		margin: 0;
		font-size: 1.05rem;
	}
	.phase p {
		margin: var(--abstand-1) 0 0;
	}
	.spiele {
		list-style: none;
		margin: var(--abstand-3) 0 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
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
</style>
