<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import {
		belastung,
		dienstSchluessel,
		dienstZaehlung,
		kinderdienstPlan,
		leitungHinweise,
		type Lagerorga
	} from '#lib/demo/lagerorga.ts';
	import {
		kinderdienstTauschen,
		kinderdiensteSetzen,
		kleingruppenSetzen,
		leitungsdienstSetzen
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { tagKurz, type Lagerplan } from '#lib/demo/lagerplan.ts';
	import { lagerLeitung, werName } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';

	/*
	 * Dienste (Block E2): Kinder in Kleingruppen, reihum eingeteilt; von Hand
	 * Getauschtes bleibt beim Ändern der Gruppen erhalten, solange es die
	 * Gruppe gibt. Die Leitung trägt sich je Tag und Dienst ein; Hinweise bei
	 * Nachtwache vor Frühdienst und bei ungleicher Last.
	 */
	let {
		aktionId,
		orga,
		plan,
		darf
	}: { aktionId: string; orga: Lagerorga; plan: Lagerplan | null; darf: boolean } = $props();
	const uid = $props.id();

	const tage = $derived(plan?.tage ?? []);
	const kinderPlan = $derived(kinderdienstPlan(orga, tage.length));
	const zaehlung = $derived(dienstZaehlung(kinderPlan));
	const gruppeName = (id: string) => orga.kleingruppen.find((g) => g.id === id)?.name ?? '–';
	/* Jede Kleingruppe hat eine Farbe (nach Stelle), damit man die Runde auf einen Blick sieht. */
	const FARBEN = [
		'var(--gruppe-fuechse)',
		'var(--gruppe-adler)',
		'var(--farbe-kind-3)',
		'var(--farbe-kind-2)',
		'var(--gruppe-aktion)',
		'var(--farbe-kind-1)',
		'var(--farbe-ocker)',
		'var(--gruppe-eltern)'
	];
	const gruppeFarbe = (id: string) => {
		const i = orga.kleingruppen.findIndex((g) => g.id === id);
		return i < 0 ? 'var(--gruppe-sonst)' : FARBEN[i % FARBEN.length];
	};
	const kuerzel = (name: string) =>
		name
			.split(/\s+/)
			.map((w) => w[0] ?? '')
			.join('')
			.slice(0, 2)
			.toUpperCase();
	const hinweise = $derived(leitungHinweise(orga, tage.length, werName));
	const leitungPlaetze = $derived(tage.length * orga.leitungsdienste.length);
	const leitungBesetzt = $derived(
		tage.reduce(
			(n, _, ti) =>
				n +
				orga.leitungsdienste.filter(
					(d) => (orga.leitungEinteilung[dienstSchluessel(ti, d.id)] ?? []).length > 0
				).length,
			0
		)
	);
	const last = $derived(belastung(orga, plan));
	const lastMax = $derived(Math.max(1, ...last.map((b) => b.dienste + b.bloecke)));

	function tauschen(schluessel: string, wert: string) {
		const u = kinderdienstTauschen(aktionId, schluessel, wert === '' ? null : wert);
		if (u) melden(wert ? 'Dienst getauscht.' : 'Wieder reihum.', { rueckgaengig: u });
	}

	// Kleingruppen und Dienste der Kinder
	let neuGruppe = $state('');
	let neuDienst = $state('');
	function gruppeDazu(e: SubmitEvent) {
		e.preventDefault();
		if (!neuGruppe.trim()) return;
		const u = kleingruppenSetzen(aktionId, [...orga.kleingruppen, { id: '', name: neuGruppe }]);
		if (u) {
			melden('Kleingruppe dazu, die Dienste rotieren neu.', { rueckgaengig: u });
			neuGruppe = '';
		}
	}
	function dienstDazu(e: SubmitEvent) {
		e.preventDefault();
		if (!neuDienst.trim()) return;
		const u = kinderdiensteSetzen(aktionId, [
			...orga.kinderdienste,
			{ id: '', name: neuDienst, icon: 'sparkles' }
		]);
		if (u) {
			melden('Dienst dazu.', { rueckgaengig: u });
			neuDienst = '';
		}
	}

	// Leitung eintragen
	let leitungOffen = $state(false);
	let wahl = $state<{ schluessel: string; titel: string; leute: string[] }>({
		schluessel: '',
		titel: '',
		leute: []
	});
	function leitungWaehlen(tag: number, d: { id: string; name: string }) {
		if (!darf) return;
		const s = dienstSchluessel(tag, d.id);
		wahl = {
			schluessel: s,
			titel: `${tagKurz(tage[tag].datum)} · ${d.name}`,
			leute: [...(orga.leitungEinteilung[s] ?? [])]
		};
		leitungOffen = true;
	}
</script>

<OrgaKarte
	titel="Dienste der Kinder"
	icon="shuffle"
	info="Reihum in Kleingruppen. Von Hand getauscht bleibt getauscht."
>
	{#if orga.kleingruppen.length === 0 || orga.kinderdienste.length === 0}
		<p class="leise">Zuerst Kleingruppen und Dienste anlegen.</p>
	{:else if tage.length === 0}
		<p class="leise">Zuerst im Lagerprogramm die Lagertage anlegen.</p>
	{:else}
		<div class="zaehlung" aria-label="Dienste je Kleingruppe">
			{#each orga.kleingruppen as g (g.id)}
				<span class="legende" style:--g={gruppeFarbe(g.id)}
					><span class="punkt" aria-hidden="true"></span><b>{g.name}</b>
					<span class="leise">{zaehlung[g.id] ?? 0} Dienste</span></span
				>
			{/each}
		</div>
		<div class="tag-zeile kopf" aria-hidden="true">
			<span></span>
			<div class="zellen" style:--spalten={orga.kinderdienste.length}>
				{#each orga.kinderdienste as d (d.id)}
					<span class="dienst"><Icon name={d.icon} groesse={14} /> {d.name}</span>
				{/each}
			</div>
		</div>
		<ol class="tage kinder mit-kopf">
			{#each tage as t, ti (t.datum)}
				<li class="tag-zeile">
					<span class="tag-name">{tagKurz(t.datum)}</span>
					<div class="zellen" style:--spalten={orga.kinderdienste.length}>
						{#each orga.kinderdienste as d (d.id)}
							{@const s = dienstSchluessel(ti, d.id)}
							{@const getauscht = s in orga.kinderTausch}
							<div class={['zelle', { getauscht }]} style:--g={gruppeFarbe(kinderPlan[s])}>
								<span class="dienst"
									><Icon name={d.icon} groesse={14} />
									{d.name}{#if getauscht}<span class="getauscht-marke" title="Von Hand getauscht"
											><Icon name="arrow-left-right" groesse={12} /></span
										>{/if}</span
								>
								{#if darf}
									<Klappwahl
										art="feld"
										aria-label="{tagKurz(t.datum)}, {d.name}: {gruppeName(kinderPlan[s])}{getauscht
											? ' (getauscht)'
											: ''}"
										wert={getauscht ? kinderPlan[s] : 'reihum'}
										platzhalter={gruppeName(kinderPlan[s])}
										optionen={[
											...orga.kleingruppen.map((g) => ({ wert: g.id, text: g.name })),
											...(getauscht ? [{ wert: '', text: 'Wieder reihum' }] : [])
										]}
										onwahl={(w) => tauschen(s, w)}
									/>
								{:else}
									<b class="nur-lesen">{gruppeName(kinderPlan[s])}</b>
								{/if}
							</div>
						{/each}
					</div>
				</li>
			{/each}
		</ol>
	{/if}

	<div class="verwalten">
		<div>
			<h3 class="gruppenkopf">Kleingruppen <span class="zahl">{orga.kleingruppen.length}</span></h3>
			<ul class="chips">
				{#each orga.kleingruppen as g (g.id)}
					<li class="chip" style:--g={gruppeFarbe(g.id)}>
						<span class="punkt" aria-hidden="true"></span>
						{g.name}
						{#if darf}
							<button
								type="button"
								class="chip-x"
								aria-label="Kleingruppe entfernen: {g.name}"
								onclick={() => {
									const u = kleingruppenSetzen(
										aktionId,
										orga.kleingruppen.filter((x) => x.id !== g.id)
									);
									if (u) melden(`„${g.name}“ entfernt.`, { rueckgaengig: u });
								}}><Icon name="x" groesse={12} /></button
							>
						{/if}
					</li>
				{/each}
			</ul>
			{#if darf}
				<form class="neu-zeile" onsubmit={gruppeDazu}>
					<input
						type="text"
						aria-label="Neue Kleingruppe"
						placeholder="z. B. Füchse"
						maxlength="30"
						bind:value={neuGruppe}
					/>
					<button type="submit" class="knopf-klein"><Icon name="plus" groesse={16} /> Dazu</button>
				</form>
			{/if}
		</div>
		<div>
			<h3 class="gruppenkopf">Dienste <span class="zahl">{orga.kinderdienste.length}</span></h3>
			<ul class="chips">
				{#each orga.kinderdienste as d (d.id)}
					<li class="chip">
						<Icon name={d.icon} groesse={12} />
						{d.name}
						{#if darf}
							<button
								type="button"
								class="chip-x"
								aria-label="Dienst entfernen: {d.name}"
								onclick={() => {
									const u = kinderdiensteSetzen(
										aktionId,
										orga.kinderdienste.filter((x) => x.id !== d.id)
									);
									if (u) melden(`„${d.name}“ entfernt.`, { rueckgaengig: u });
								}}><Icon name="x" groesse={12} /></button
							>
						{/if}
					</li>
				{/each}
			</ul>
			{#if darf}
				<form class="neu-zeile" onsubmit={dienstDazu}>
					<input
						type="text"
						aria-label="Neuer Dienst"
						placeholder="z. B. Brennholz"
						maxlength="30"
						bind:value={neuDienst}
					/>
					<button type="submit" class="knopf-klein"><Icon name="plus" groesse={16} /> Dazu</button>
				</form>
			{/if}
		</div>
	</div>
</OrgaKarte>

<OrgaKarte
	titel="Dienste der Leitung"
	icon="users"
	info={leitungPlaetze
		? `Wer übernimmt welchen Dienst an welchem Tag. Besetzt: ${leitungBesetzt} von ${leitungPlaetze}.`
		: 'Wer übernimmt welchen Dienst an welchem Tag.'}
>
	{#if hinweise.length}
		<ul class="hinweise" aria-label="Hinweise zu den Diensten der Leitung">
			{#each hinweise as h, i (i)}
				<li><Icon name="triangle-alert" groesse={16} /><span>{h.text}</span></li>
			{/each}
		</ul>
	{/if}
	<div class="tag-zeile kopf" aria-hidden="true">
		<span></span>
		<div class="zellen" style:--spalten={orga.leitungsdienste.length}>
			{#each orga.leitungsdienste as d (d.id)}
				<span class="dienst"><Icon name={d.icon} groesse={14} /> {d.name}</span>
			{/each}
		</div>
	</div>
	<ol class="tage mit-kopf">
		{#each tage as t, ti (t.datum)}
			<li class="tag-zeile">
				<span class="tag-name">{tagKurz(t.datum)}</span>
				<div class="zellen" style:--spalten={orga.leitungsdienste.length}>
					{#each orga.leitungsdienste as d (d.id)}
						{@const leute = orga.leitungEinteilung[dienstSchluessel(ti, d.id)] ?? []}
						{@const warnt = hinweise.some((h) => h.tag === ti && h.dienst === d.id)}
						<button
							type="button"
							class={['zelle', 'leitung', { leer: leute.length === 0, warnt }]}
							disabled={!darf}
							aria-label="{tagKurz(t.datum)}, {d.name}: {leute.length
								? leute.map(werName).join(', ')
								: 'noch niemand'}"
							onclick={() => leitungWaehlen(ti, d)}
						>
							<span class="dienst"><Icon name={d.icon} groesse={14} /> {d.name}</span>
							{#if leute.length}
								<span class="leute">
									{#each leute as id (id)}
										<span class="person"
											><span class="kreis" aria-hidden="true">{kuerzel(werName(id))}</span><b
												>{werName(id)}</b
											></span
										>
									{/each}
								</span>
							{:else}
								<span class="frei"
									>{#if darf}<Icon name="plus" groesse={14} />{/if} Frei</span
								>
							{/if}
						</button>
					{/each}
				</div>
			</li>
		{/each}
	</ol>
</OrgaKarte>

<OrgaKarte
	titel="Wer trägt wie viel"
	icon="sliders-horizontal"
	info="Dienste und Programmpunkte je Person, damit niemand alles macht."
>
	{#if last.length === 0}
		<p class="leise">Noch niemand eingeteilt.</p>
	{/if}
	<ul class="liste">
		{#each last as b (b.id)}
			<li class="last">
				<span class="last-name">{werName(b.id)}</span>
				<span class="last-balken" aria-hidden="true">
					<span class="d" style:width="{(b.dienste / lastMax) * 100}%"></span>
					<span class="p" style:width="{(b.bloecke / lastMax) * 100}%"></span>
				</span>
				<span class="leise"
					>{b.dienste} {b.dienste === 1 ? 'Dienst' : 'Dienste'} · {b.bloecke} Programm</span
				>
			</li>
		{/each}
	</ul>
</OrgaKarte>

{#if darf}
	<Bestaetigung
		bind:offen={leitungOffen}
		icon="users"
		titel={wahl.titel}
		bestaetigenText="Speichern"
		rueckmeldung="speichern"
		onbestaetigen={() => {
			const u = leitungsdienstSetzen(aktionId, wahl.schluessel, wahl.leute);
			if (u) melden('Dienst eingeteilt.', { rueckgaengig: u });
		}}
	>
		<fieldset class="wer">
			<legend class="sr-nur">Wer übernimmt</legend>
			{#each lagerLeitung() as p (p.id)}
				<label class="haken">
					<input
						type="checkbox"
						name="{uid}-wer"
						checked={wahl.leute.includes(p.id)}
						onchange={(e) =>
							(wahl.leute = e.currentTarget.checked
								? [...wahl.leute, p.id]
								: wahl.leute.filter((x) => x !== p.id))}
					/>
					{p.name}
				</label>
			{/each}
		</fieldset>
	</Bestaetigung>
{/if}

<style>
	.zaehlung {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin-bottom: var(--abstand-3);
		font-size: var(--text-mittel);
	}
	.legende {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.punkt {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--g);
	}
	.tage {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.tag-zeile {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: var(--abstand-2);
		align-items: start;
		padding: 8px 0;
	}
	.tag-zeile + .tag-zeile {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
	}
	.tag-name {
		padding-top: 8px;
		font-weight: 700;
		color: var(--akzent);
		font-variant-numeric: tabular-nums;
	}
	.zellen {
		display: grid;
		grid-template-columns: repeat(var(--spalten, 4), minmax(0, 1fr));
		gap: 6px;
	}
	.getauscht-marke {
		display: inline-grid;
		margin-left: 2px;
		color: var(--akzent);
	}
	.zelle :global(.klapp.feld) {
		width: 100%;
		min-height: 36px;
	}
	.zelle {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		padding: 6px 8px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
	}
	.zelle.getauscht {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent) 6%, var(--flaeche));
	}
	button.zelle {
		cursor: pointer;
	}
	button.zelle:disabled {
		cursor: default;
	}
	button.zelle:not(:disabled):hover {
		border-color: var(--akzent);
	}
	.leute {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 10px;
	}
	.person {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
	.kreis {
		display: grid;
		flex: none;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--akzent) 16%, var(--flaeche));
		color: var(--akzent);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.02em;
	}
	.frei {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 22px;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.zelle.leer {
		border-style: dashed;
		background: transparent;
	}
	button.zelle.leer:not(:disabled):hover {
		background: color-mix(in srgb, var(--akzent) 5%, transparent);
	}
	button.zelle.leer:not(:disabled):hover .frei {
		color: var(--akzent);
	}
	.zelle.warnt {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.zelle b {
		overflow-wrap: anywhere;
		font-size: var(--text-mittel);
	}
	.dienst {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.verwalten {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: var(--abstand-3);
		margin-top: var(--abstand-3);
	}
	.chips {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 8px 0 0;
		padding: 0;
	}
	.chips .chip {
		line-height: 30px;
		font-size: var(--text-klein);
		color: var(--text);
	}
	.chip-x {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		margin-right: -4px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.chip-x:hover {
		background: color-mix(in srgb, var(--text) 10%, transparent);
	}
	.last {
		display: grid;
		grid-template-columns: minmax(90px, 160px) minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.last-name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.last-balken {
		display: flex;
		height: 10px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 6%, transparent);
		overflow: hidden;
	}
	.last-balken .d {
		background: var(--akzent);
	}
	.last-balken .p {
		background: color-mix(in srgb, var(--akzent) 45%, var(--flaeche));
	}
	.kopf {
		padding: 0 0 2px;
	}
	.kinder .zelle {
		padding: 0;
		border: 0;
		background: none;
	}
	/* Farbe der Kleingruppe: zarte Fläche, kräftiger Rand links, Text bleibt Textfarbe. */
	.kinder .zelle :global(.klapp.feld),
	.kinder .zelle .nur-lesen {
		border-color: color-mix(in srgb, var(--g) 35%, var(--farbe-linie));
		border-left: 4px solid var(--g);
		background: color-mix(in srgb, var(--g) 11%, var(--flaeche));
		font-weight: 700;
	}
	.kinder .zelle .nur-lesen {
		display: block;
		min-height: 36px;
		padding: 7px 10px;
		border-width: 1px 1px 1px 4px;
		border-style: solid;
		border-radius: var(--radius-klein, 8px);
	}
	.kinder .zelle.getauscht :global(.klapp.feld) {
		border-style: dashed;
		border-left-style: solid;
	}
	.mit-kopf .tag-zeile {
		padding: 4px 0;
		align-items: center;
	}
	.mit-kopf .tag-name {
		padding-top: 0;
	}
	@media (min-width: 600px) {
		.mit-kopf .zelle > .dienst {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
	@media (max-width: 599px) {
		.kopf {
			display: none;
		}
		.kinder .getauscht-marke {
			display: inline-grid;
		}
	}
	@media (max-width: 599px) {
		.tag-zeile {
			grid-template-columns: minmax(0, 1fr);
		}
		.tag-name {
			padding-top: 0;
		}
		.zellen {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.last {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.last-balken {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
	.wer {
		display: grid;
		gap: 2px;
		margin: 0;
		padding: 0;
		border: 0;
	}
	.sr-nur {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.haken {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		cursor: pointer;
	}
	.haken input {
		width: 18px;
		height: 18px;
		accent-color: var(--akzent);
	}
</style>
