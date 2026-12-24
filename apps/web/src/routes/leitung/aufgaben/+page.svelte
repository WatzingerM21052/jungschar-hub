<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import Symbol from '#lib/components/leitung/raum/Symbol.svelte';
	import {
		leitungsEinzelAufgaben,
		type AufgabenBereich,
		type EinzelAufgabe
	} from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { AUFGABEN_BEREICHE, zaehler } from '#lib/demo/leitungsraum.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	/*
	 * Alle Aufgaben der Leitung (H9): jede Sache einzeln, Dringendes zuerst.
	 * Filter und Bereich stehen in der Adresse, damit „Zurück“ und die Kacheln
	 * im Leitungsraum genau hierher führen. Nie mehr als zehn auf einmal.
	 */
	const PRO_SEITE = 10;
	const heute = demoStichtag(tagSchluessel(new Date()));
	const alle = $derived(leitungsEinzelAufgaben(heute));

	const start = untrack(() => page.url.searchParams);
	const startBereich = start.get('bereich');
	let bereich = $state<AufgabenBereich | 'alle'>(
		AUFGABEN_BEREICHE.find((b) => b.id === startBereich)?.id ?? 'alle'
	);
	let art = $state<'alle' | 'dringend'>(start.get('art') === 'dringend' ? 'dringend' : 'alle');
	let suche = $state('');
	let seite = $state(0);
	listeMerken(
		() => ({ bereich, art, suche, seite }),
		(s) => ({ bereich, art, suche, seite } = s)
	);

	const klein = (s: string) => s.toLocaleLowerCase('de');
	const bereichVon = (a: EinzelAufgabe) => AUFGABEN_BEREICHE.find((b) => b.id === a.bereich)!;
	const gesucht = $derived.by(() => {
		const woerter = klein(suche).split(/\s+/).filter(Boolean);
		return alle.filter((a) => {
			const text = klein(`${a.titel} ${a.unter} ${bereichVon(a).titel}`);
			return woerter.every((w) => text.includes(w));
		});
	});
	const imBereich = $derived(gesucht.filter((a) => bereich === 'alle' || a.bereich === bereich));
	const liste = $derived(art === 'dringend' ? imBereich.filter((a) => a.dringend) : imBereich);
	const jetzt = $derived(Math.min(seite, Math.max(0, Math.ceil(liste.length / PRO_SEITE) - 1)));
	const teil = $derived(liste.slice(jetzt * PRO_SEITE, (jetzt + 1) * PRO_SEITE));
	const bloecke = $derived(
		[
			{ titel: 'Dringend', zeilen: teil.filter((a) => a.dringend) },
			{ titel: 'Hat noch Zeit', zeilen: teil.filter((a) => !a.dringend) }
		].filter((b) => b.zeilen.length > 0)
	);
	/** Nur Bereiche, in denen etwas offen ist (oder der gerade gewählte). */
	const bereiche = $derived(
		AUFGABEN_BEREICHE.map((b) => ({
			...b,
			zahl: gesucht.filter((a) => a.bereich === b.id && (art === 'alle' || a.dringend)).length
		})).filter((b) => b.id === bereich || alle.some((a) => a.bereich === b.id))
	);
	const gefiltert = $derived(bereich !== 'alle' || art !== 'alle' || suche.trim() !== '');

	function adresse() {
		seite = 0;
		const teile = [
			bereich === 'alle' ? '' : `bereich=${bereich}`,
			art === 'alle' ? '' : 'art=dringend'
		].filter(Boolean);
		try {
			replaceState(
				resolve(`/leitung/aufgaben${teile.length ? `?${teile.join('&')}` : ''}` as '/'),
				{}
			);
		} catch {
			// Router noch nicht bereit: Der Filter gilt trotzdem.
		}
	}
	function waehlen(b: AufgabenBereich | 'alle') {
		bereich = b;
		adresse();
	}
	function zuruecksetzen() {
		bereich = 'alle';
		art = 'alle';
		suche = '';
		adresse();
	}
</script>

<svelte:head><title>Aufgaben · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Aufgaben"
	untertitel={alle.length === 0
		? 'Gerade wartet nichts auf dich.'
		: 'Alles, was auf dich wartet. Ein Tipp führt direkt hin.'}
/>

{#if alle.length === 0}
	<Leer titel="Alles erledigt" text="Schön! Neue Aufgaben erscheinen hier von selbst." />
{:else}
	<div class="huelle">
		<div class="filter">
			<label class="suche">
				<span class="unsichtbar">Aufgaben durchsuchen</span>
				<Icon name="search" groesse={20} />
				<input
					type="search"
					placeholder="Name, Gruppe oder Aufgabe"
					maxlength="60"
					bind:value={suche}
					oninput={() => (seite = 0)}
				/>
			</label>
			<Umschalter
				bezeichnung="Welche Aufgaben"
				optionen={[
					{ id: 'alle', label: `Alle ${zaehler(imBereich.length)}` },
					{
						id: 'dringend',
						label: `Dringend ${zaehler(imBereich.filter((a) => a.dringend).length)}`
					}
				]}
				bind:wert={
					() => art,
					(v) => {
						art = v;
						adresse();
					}
				}
			/>
		</div>
		<div class="bereiche" role="group" aria-label="Bereich">
			<button type="button" aria-pressed={bereich === 'alle'} onclick={() => waehlen('alle')}
				>Alle Bereiche</button
			>
			{#each bereiche as b (b.id)}
				<button type="button" aria-pressed={bereich === b.id} onclick={() => waehlen(b.id)}
					><Icon name={b.icon} groesse={18} />{b.titel} <b>{zaehler(b.zahl)}</b></button
				>
			{/each}
		</div>

		{#if liste.length === 0}
			<Leer
				bild="wegweiser"
				titel="Keine Aufgabe passt dazu"
				text="Such nach einem anderen Wort oder zeig wieder alle."
			>
				{#snippet aktion()}<Knopf onclick={zuruecksetzen}>Alle Aufgaben zeigen</Knopf>{/snippet}
			</Leer>
		{:else}
			<div class="liste">
				{#each bloecke as b (b.titel)}
					<h2>{b.titel}</h2>
					<ul>
						{#each b.zeilen as a (a.id)}
							{@const wo = bereichVon(a)}
							<li>
								<a class={{ dringend: a.dringend }} href={resolve(a.pfad as '/')}>
									<Symbol icon={wo.icon} ton={wo.ton} />
									<span class="text"><strong>{a.titel}</strong><span>{a.unter}</span></span>
									<Icon name="chevron-right" groesse={18} />
								</a>
							</li>
						{/each}
					</ul>
				{/each}
				{#if liste.length > PRO_SEITE}
					<Blaettern
						seite={jetzt}
						proSeite={PRO_SEITE}
						gesamt={liste.length}
						was="Aufgaben"
						onseite={(s) => (seite = s)}
					/>
				{/if}
			</div>
		{/if}
		<p class="unsichtbar" role="status">{gefiltert ? `${liste.length} Aufgaben gefunden` : ''}</p>
	</div>
{/if}

<style>
	.huelle {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		max-width: 860px;
	}
	.filter {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	.suche {
		position: relative;
		flex: 1 1 260px;
		display: flex;
		align-items: center;
	}
	.suche :global(svg) {
		position: absolute;
		left: 16px;
		color: var(--text-leise);
		pointer-events: none;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		height: 46px;
		padding: 0 16px 0 46px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 23px;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 16px;
	}
	input::placeholder {
		color: var(--text-leise);
		opacity: 1;
	}
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.bereiche {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.bereiche button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.bereiche button:hover {
		border-color: var(--akzent);
	}
	.bereiche [aria-pressed='true'] {
		background: var(--akzent);
		border-color: var(--akzent);
		color: var(--akzent-text);
	}
	.bereiche b {
		font-variant-numeric: tabular-nums;
	}
	.liste {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	h2 {
		margin: var(--abstand-1) 0 var(--abstand-2);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	ul + h2 {
		margin-top: var(--abstand-4);
	}
	li a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		box-sizing: border-box;
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
		color: var(--text);
		text-decoration: none;
	}
	li a:hover {
		background: var(--akzent-hell);
	}
	li a.dringend {
		background: var(--hinweis-flaeche);
	}
	li a.dringend :global(.symbol) {
		background: var(--flaeche);
	}
	li a.dringend:hover {
		background: color-mix(in srgb, var(--hinweis) 35%, var(--flaeche));
	}
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.dringend .text {
		color: var(--hinweis-text);
	}
	.text strong {
		display: block;
		font-size: var(--text-lesen);
		color: var(--text);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
