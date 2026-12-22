<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		ABLAUF_MAX,
		NAME_MAX,
		ablaufFehler,
		neueAblaufId,
		tagKurz,
		zeitfenster,
		type Ablauf,
		type FixIcon
	} from '#lib/demo/lagerplan.ts';
	import {
		lagerAblaufSetzen,
		lagerAblaufZuruecksetzen,
		lagerTagTitelSetzen,
		wegfallendeBloecke
	} from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Tag bearbeiten (Block E1, Ausbau 19.12.): Name des Tages und der
	 * Tagesablauf, frei gestaltet: feste Punkte (Name, Uhrzeit, Dauer,
	 * Symbol) und Programmblöcke dazwischen, mit Hoch/Runter und Entfernen.
	 * Der Ablauf gilt als Vorlage für alle Tage oder nur für diesen Tag.
	 * Fallen belegte Blöcke weg, sagt der Dialog es vorher und will einen
	 * zweiten Tipp auf „Speichern“; danach gibt es Rückgängig.
	 */
	let {
		offen = $bindable(false),
		aktionId,
		tag
	}: { offen?: boolean; aktionId: string; tag: number } = $props();

	const uid = $props.id();
	const plan = $derived(demo.lagerplaene[aktionId]);
	const lagerTag = $derived(plan?.tage[tag]);
	const hatEigenen = $derived(!!lagerTag?.ablauf);

	const SYMBOLE: { wert: FixIcon; text: string }[] = [
		{ wert: 'clock', text: 'Uhr' },
		{ wert: 'sunrise', text: 'Aufstehen' },
		{ wert: 'utensils', text: 'Essen' },
		{ wert: 'chef-hat', text: 'Küche' },
		{ wert: 'church', text: 'Andacht' },
		{ wert: 'bell', text: 'Treffpunkt' },
		{ wert: 'flame', text: 'Lagerfeuer' },
		{ wert: 'car', text: 'Fahrt' },
		{ wert: 'moon', text: 'Nachtruhe' }
	];

	const kopie = (a: Ablauf): Ablauf => JSON.parse(JSON.stringify(a));
	let titel = $state('');
	let fuer = $state<'tag' | 'alle'>('alle');
	let ablauf = $state<Ablauf>([]);
	let geprueft = $state(false);
	/* Belegte Blöcke, die wegfallen würden; einmal gezeigt, zählt der zweite Tipp. */
	let gewarnt = $state('');
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			const p = demo.lagerplaene[aktionId];
			const t = p?.tage[tag];
			if (p && t) {
				titel = t.titel ?? '';
				fuer = t.ablauf ? 'tag' : 'alle';
				ablauf = kopie(t.ablauf ?? p.ablauf);
			}
			geprueft = false;
			gewarnt = '';
		}
		warOffen = offen;
	});

	/* Umschalten lädt den passenden Ablauf: Vorlage oder (Kopie für) diesen Tag. */
	function fuerSetzen(w: 'tag' | 'alle') {
		if (!plan || !lagerTag || w === fuer) return;
		fuer = w;
		ablauf = kopie(w === 'alle' ? plan.ablauf : (lagerTag.ablauf ?? plan.ablauf));
		gewarnt = '';
	}

	const fehler = $derived(ablaufFehler(ablauf));
	const weg = $derived(
		plan ? wegfallendeBloecke(aktionId, ablauf, fuer === 'alle' ? null : tag) : []
	);
	const wegText = $derived(
		weg.map((w) => `${plan ? tagKurz(plan.tage[w.tag].datum) : ''} · ${w.text}`).join(', ')
	);

	function schieben(i: number, d: -1 | 1) {
		const j = i + d;
		if (j < 0 || j >= ablauf.length) return;
		const neu = [...ablauf];
		[neu[i], neu[j]] = [neu[j], neu[i]];
		ablauf = neu;
	}
	function entfernen(i: number) {
		ablauf = ablauf.filter((_, k) => k !== i);
	}
	/* Neues kommt vor den letzten Punkt (meist die Nachtruhe). */
	function dazu(art: 'fix' | 'block') {
		if (ablauf.length >= ABLAUF_MAX) return;
		const id = neueAblaufId(ablauf, art);
		const neu =
			art === 'fix'
				? { art, id, text: '', zeit: '', minuten: 15, icon: 'clock' as FixIcon }
				: { art, id, text: '' };
		const pos = Math.max(0, ablauf.length - 1);
		ablauf = [...ablauf.slice(0, pos), neu, ...ablauf.slice(pos)];
	}

	function pruefen() {
		geprueft = true;
		if (fehler.length) return false;
		if (weg.length && gewarnt !== wegText) {
			gewarnt = wegText;
			return false;
		}
		return true;
	}
	function speichern() {
		const umkehrAblauf = lagerAblaufSetzen(aktionId, kopie(ablauf), fuer === 'alle' ? null : tag);
		// „Alle Tage“: Hatte dieser Tag einen eigenen Ablauf, folgt er wieder der Vorlage.
		const umkehrTag =
			fuer === 'alle' && hatEigenen && umkehrAblauf
				? lagerAblaufZuruecksetzen(aktionId, tag)
				: null;
		const umkehrTitel = lagerTagTitelSetzen(aktionId, tag, titel);
		if (!umkehrAblauf && !umkehrTitel) return;
		melden(fuer === 'alle' ? 'Tagesablauf für alle Tage gespeichert.' : 'Tag gespeichert.', {
			rueckgaengig: () => {
				umkehrTitel?.();
				umkehrTag?.();
				umkehrAblauf?.();
			}
		});
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="clock"
	titel={lagerTag ? formatTag(`${lagerTag.datum}T12:00`) : 'Tag'}
	erklaerung="Name des Tages und Tagesablauf: feste Punkte und die Programmblöcke dazwischen."
	bestaetigenText={gewarnt && gewarnt === wegText ? 'Trotzdem speichern' : 'Speichern'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="ablauf-form">
		<Feld id="lt-titel-{uid}" label="Name des Tages" hilfe="z. B. Badetag, Wandertag.">
			{#snippet children(a)}
				<input {...a} type="text" maxlength="40" autocomplete="off" bind:value={titel} />
			{/snippet}
		</Feld>
		<div>
			<Umschalter
				bezeichnung="Tagesablauf gilt für"
				bind:wert={() => fuer, (w) => fuerSetzen(w as 'tag' | 'alle')}
				optionen={[
					{ id: 'alle', label: 'Alle Tage' },
					{ id: 'tag', label: 'Nur diesen Tag' }
				]}
			/>
			<p class="leise">
				{#if fuer === 'alle'}
					Vorlage für alle Tage ohne eigenen Ablauf.{#if hatEigenen}
						Dieser Tag hat einen eigenen Ablauf; beim Speichern folgt er wieder der Vorlage.{/if}
				{:else}
					Eigener Ablauf nur für diesen Tag, z. B. Anreise oder Ausflug.
				{/if}
			</p>
		</div>

		<ol class="ablauf" aria-label="Tagesablauf">
			{#each ablauf as e, i (e.id)}
				{@const nr = i + 1}
				<li class={['eintrag', e.art]}>
					{#if e.art === 'fix'}
						<div class="felder">
							<Klappwahl
								icon={e.icon}
								aria-label="Symbol für {e.text || `Punkt ${nr}`}"
								wert={e.icon}
								optionen={SYMBOLE}
								onwahl={(w) => (e.icon = w as FixIcon)}
							/>
							<label class="name">
								<span class="sr">Name von Eintrag {nr}</span>
								<input
									type="text"
									maxlength={NAME_MAX}
									autocomplete="off"
									placeholder="z. B. Jause"
									bind:value={e.text}
								/>
							</label>
							<label class="zeit">
								<span class="sr">Uhrzeit von {e.text || `Eintrag ${nr}`}</span>
								<input type="time" step="300" bind:value={e.zeit} />
							</label>
							<div class="dauer">
								<label for="{uid}-dauer-{e.id}"
									>Dauer<span class="sr"> von {e.text || `Eintrag ${nr}`}</span></label
								>
								<Stepper
									id="{uid}-dauer-{e.id}"
									bezeichnung="Dauer von {e.text || `Eintrag ${nr}`} in Minuten"
									min={0}
									max={240}
									schrittweite={5}
									bind:wert={() => e.minuten, (v) => (e.minuten = v ?? 0)}
								/>
								<span aria-hidden="true">Min</span>
							</div>
						</div>
					{:else}
						{@const f = zeitfenster(ablauf, e.id)}
						<div class="felder">
							<span class="block-marke" aria-hidden="true"
								><Icon name="sparkles" groesse={16} /></span
							>
							<label class="name">
								<span class="sr">Name von Programmblock {nr}</span>
								<input
									type="text"
									maxlength={NAME_MAX}
									autocomplete="off"
									placeholder="z. B. Spätnachmittag"
									bind:value={e.text}
								/>
							</label>
							<span class="fenster">
								Programm{#if f.minuten}: {f.von}–{f.bis} · {f.minuten} Min{/if}
							</span>
						</div>
					{/if}
					<div class="knoepfe">
						<button
							type="button"
							aria-label="{e.text || `Eintrag ${nr}`} nach oben"
							disabled={i === 0}
							onclick={() => schieben(i, -1)}><Icon name="chevron-up" groesse={18} /></button
						>
						<button
							type="button"
							aria-label="{e.text || `Eintrag ${nr}`} nach unten"
							disabled={i === ablauf.length - 1}
							onclick={() => schieben(i, 1)}><Icon name="chevron-down" groesse={18} /></button
						>
						<button
							type="button"
							aria-label="{e.text || `Eintrag ${nr}`} entfernen"
							onclick={() => entfernen(i)}><Icon name="trash" groesse={18} /></button
						>
					</div>
				</li>
			{/each}
		</ol>

		<div class="dazu">
			<button type="button" disabled={ablauf.length >= ABLAUF_MAX} onclick={() => dazu('fix')}>
				<Icon name="plus" groesse={16} /> Fester Punkt
			</button>
			<button type="button" disabled={ablauf.length >= ABLAUF_MAX} onclick={() => dazu('block')}>
				<Icon name="plus" groesse={16} /> Programmblock
			</button>
		</div>
		{#if ablauf.length >= ABLAUF_MAX}
			<p class="leise">Höchstens {ABLAUF_MAX} Einträge je Tag.</p>
		{/if}

		{#if geprueft && fehler.length}
			<ul class="fehler" role="alert">
				{#each fehler as f (f)}<li>{f}</li>{/each}
			</ul>
		{:else if gewarnt && gewarnt === wegText}
			<p class="warnung" role="alert">
				<Icon name="triangle-alert" groesse={16} />
				<span>
					Dabei fällt schon Geplantes weg: {wegText}. Mit „Trotzdem speichern“ geht es weiter,
					danach gibt es Rückgängig.
				</span>
			</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.ablauf-form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		color: var(--text);
	}
	.leise {
		margin: 6px 0 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.ablauf {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.eintrag {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 8px;
		padding: 8px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.eintrag.block {
		border-style: dashed;
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 8%, var(--flaeche));
	}
	.felder {
		flex: 1 1 280px;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 8px;
	}
	.name,
	.zeit,
	.dauer {
		position: relative;
	}
	.name {
		flex: 1 1 130px;
		min-width: 0;
	}
	input[type='text'],
	input[type='time'] {
		width: 100%;
		min-height: 44px;
		padding: 0 10px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.zeit {
		flex: 0 0 108px;
	}
	.dauer {
		display: flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.block-marke {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		color: var(--akzent);
	}
	.fenster {
		flex: 1 1 100%;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.knoepfe {
		display: flex;
		gap: 2px;
		margin-left: auto;
	}
	.knoepfe button,
	.dazu button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-width: 44px;
		min-height: 44px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.knoepfe button:disabled,
	.dazu button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.dazu {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.dazu button {
		padding: 0 14px;
		font-weight: 700;
	}
	.fehler {
		margin: 0;
		padding-left: 1.2em;
		font-size: var(--text-mittel);
		color: var(--warnung-dunkel);
	}
	.warnung {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: var(--abstand-3);
		border: 1.5px solid var(--warnung-rand);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
		font-size: var(--text-mittel);
	}
	.warnung :global(svg) {
		flex: none;
		margin-top: 2px;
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
