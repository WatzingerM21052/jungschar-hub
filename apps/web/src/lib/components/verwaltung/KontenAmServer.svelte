<script lang="ts">
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		istAdmin,
		LEITUNG,
		ROLLE_TEXT,
		type Konto,
		type Uebersicht
	} from '#lib/testraum/einladungen.ts';
	import type { RollenArt } from '#lib/testraum/konto.ts';
	import { serverUebergabe } from '#lib/echt/uebergabe.svelte.ts';
	import { entzogenTitel } from '#lib/echt/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import RechteMarken from './RechteMarken.svelte';
	import KontoDialog, { type KontoAktion } from './KontoDialog.svelte';

	/*
	 * Personen mit echtem Konto: alle (nur Admin) oder nur, wer mitleitet. Aufbau
	 * wie „Leitung“ in der Testversion. Das ⋯-Menü zeigt nur, was der Server
	 * dieser Person erlaubt (Entscheidung 0021).
	 */
	let {
		daten,
		laden,
		nurLeitung = false
	}: { daten: Uebersicht; laden: () => Promise<void>; nurLeitung?: boolean } = $props();
	const uid = $props.id();

	const hat = (k: Konto, art: RollenArt) => k.rollen.some((r) => r.art === art);
	const konten = $derived(
		nurLeitung
			? daten.konten.filter((k) => k.rollen.some((r) => LEITUNG.includes(r.art)))
			: daten.konten
	);
	const gruppenVon = (k: Konto) =>
		k.rollen.flatMap((r) =>
			r.art === 'gl' ? (daten.gruppen.find((g) => g.id === r.gruppe)?.name ?? []) : []
		);

	type Filter = 'alle' | 'gl' | 'verantwortlich' | 'minis' | 'admin';
	const FILTER: Record<Filter, string> = {
		alle: 'Alle',
		gl: 'GL',
		verantwortlich: 'Verantwortliche',
		minis: 'Minis',
		admin: 'Admin'
	};
	let filter = $state<Filter>('alle');
	const passt = (k: Konto, f: Filter) => f === 'alle' || hat(k, f);
	const optionen = $derived(
		(Object.keys(FILTER) as Filter[]).map((id) => ({
			id,
			label: `${FILTER[id]} (${konten.filter((k) => passt(k, id)).length})`
		}))
	);

	const SEITE = 60;
	let mehr = $state(SEITE);
	let suche = $state('');
	const klein = (t: string) => t.trim().toLocaleLowerCase('de-AT');
	const treffer = $derived(
		konten.filter(
			(k) =>
				passt(k, filter) &&
				klein([k.name, k.email, ...gruppenVon(k)].join(' ')).includes(klein(suche))
		)
	);

	/** Rolle in Worten. Ein Admin steht über allem, darum genügt dort das eine Wort. */
	function rolle(k: Konto): string {
		if (istAdmin(k)) return ROLLE_TEXT.admin;
		const arten = (['verantwortlich', 'gl', 'eltern', 'jugend'] as const).filter((a) => hat(k, a));
		const texte = arten.map((a) => ROLLE_TEXT[a]);
		if (!arten.length && hat(k, 'minis')) texte.push(ROLLE_TEXT.minis);
		if (k.kinder.length) texte.push(`Verbunden mit ${k.kinder.join(', ')}`);
		return texte.join(' · ') || 'Noch keine Rolle';
	}

	let dialog = $state<KontoDialog>();
	const weitererUrsprung = $derived(daten.konten.some((k) => !k.ich && k.ursprung));
	function menue(k: Konto): { text: string; aktion: () => void; gefahr?: boolean }[] {
		const punkt = (text: string, was: KontoAktion, gefahr = false) => ({
			text,
			aktion: () => void dialog?.oeffnen(k, was),
			gefahr
		});
		const vorschlag =
			!daten.admin &&
			!k.testkonto &&
			hat(k, 'verantwortlich') &&
			!istAdmin(k) &&
			k.geschuetzt &&
			!serverUebergabe().antrag
				? [punkt('Als Admin vorschlagen…', 'uebergabe')]
				: [];
		if (k.ich)
			return [
				...vorschlag,
				...(istAdmin(k) && !k.testkonto ? [punkt('Meine Gruppen…', 'rollen')] : []),
				...(k.ursprung && weitererUrsprung
					? [punkt('Ursprungs-Rolle abgeben…', 'abgeben', true)]
					: [])
			];
		// An einen Ursprungs-Admin kommt niemand heran, an andere Admins nur er.
		if (k.testkonto || k.ursprung || (istAdmin(k) && !daten.ursprung)) return [];
		if (!daten.admin)
			return hat(k, 'verantwortlich') ? vorschlag : [punkt('Rollen und Gruppen…', 'rollen')];
		return [
			punkt('Rollen und Gruppen…', 'rollen'),
			...(hat(k, 'gl') && !hat(k, 'verantwortlich') && !istAdmin(k)
				? [punkt('Rechte einschränken…', 'rechte')]
				: []),
			...(daten.ursprung && k.geschuetzt
				? istAdmin(k)
					? [punkt('Ursprungs-Rolle weitergeben…', 'ursprung')]
					: hat(k, 'verantwortlich')
						? [punkt('Zum Admin machen…', 'admin')]
						: []
				: []),
			punkt('Passwort vergessen…', 'link'),
			...(istAdmin(k) ? [punkt('Admin-Rechte nehmen…', 'admin-weg', true)] : []),
			punkt('Konto löschen…', 'loeschen', true)
		];
	}
</script>

<div class="konten">
	<div class="filter">
		{#if konten.length > 10}
			<div class="suche">
				<label class="unsichtbar" for="k-suche-{uid}">Personen durchsuchen</label>
				<Icon name="search" groesse={18} />
				<input
					id="k-suche-{uid}"
					type="search"
					placeholder={nurLeitung ? 'Name oder Gruppe' : 'Name oder E-Mail'}
					autocomplete="off"
					bind:value={() => suche, (w) => ((suche = w), (mehr = SEITE))}
				/>
			</div>
		{/if}
		{#if nurLeitung}
			<div class="rollen-filter">
				<Erklaerung begriff="rollen">
					<dl class="rollen">
						{#each ['rolleGl', 'rolleMinis', 'rolleVerantwortlich', 'rolleAdmin', 'ursprungsAdmin'] as const as s (s)}
							<div>
								<dt>{wortschatz[s].name}</dt>
								<dd>{wortschatz[s].erklaerung}</dd>
							</div>
						{/each}
					</dl>
				</Erklaerung>
				<Umschalter bezeichnung="Rolle" {optionen} bind:wert={filter} />
			</div>
		{/if}
	</div>

	{#if !treffer.length}
		<p class="keine" role="status">Niemand gefunden.</p>
	{:else}
		<ul class="personen">
			{#each treffer.slice(0, mehr) as k (k.id)}
				{@const punkte = menue(k)}
				<li class="person">
					<div class="text">
						<strong>{k.name}{k.ich ? ' (du)' : ''}</strong>
						{#if k.ursprung}
							<span class="stufe ursprung"
								>{rolle(k)} · Ursprungs-Admin <Erklaerung begriff="ursprungsAdmin" /></span
							>
						{:else}
							<span class="stufe">{rolle(k)}</span>
						{/if}
						{#if !nurLeitung && k.email}<span class="stufe breit">{k.email}</span>{/if}
						{#if gruppenVon(k).length || (hat(k, 'minis') && rolle(k) !== ROLLE_TEXT.minis)}
							<div class="marken">
								{#if hat(k, 'minis')}<span class="marke minis">Minis</span>{/if}
								{#each gruppenVon(k) as g (g)}<span class="marke">{g}</span>{/each}
							</div>
						{/if}
						<RechteMarken titel={entzogenTitel(k.entzogen)} />
						{#if daten.ursprung && !istAdmin(k) && hat(k, 'verantwortlich') && !k.geschuetzt}
							<span class="stufe breit"
								>Kann Admin werden, sobald ein Passkey oder die Code-App eingerichtet ist.</span
							>
						{/if}
					</div>
					{#if punkte.length}<MehrMenue bezeichnung={k.name} eintraege={punkte} />{/if}
				</li>
			{/each}
		</ul>
		{#if treffer.length > mehr}
			<div><Knopf onclick={() => (mehr += SEITE)}>Mehr anzeigen</Knopf></div>
		{/if}
	{/if}
</div>

<KontoDialog bind:this={dialog} {daten} {laden} />

<style>
	.konten {
		display: grid;
		gap: var(--abstand-3);
		width: 100%;
		min-width: 0;
		max-width: 760px;
	}
	.filter {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.filter:not(:has(> *)) {
		display: none;
	}
	.rollen-filter {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.keine {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.personen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.person {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.stufe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.stufe.ursprung {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-weight: 700;
	}
	.rollen {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	.rollen dt {
		font-weight: 700;
		color: var(--text);
	}
	.rollen dd {
		margin: 0;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-1);
		min-width: 0;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.minis {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		box-shadow: inset 3px 0 0 var(--gruppe-minis);
	}
	.person {
		position: relative;
	}
	/* Offenes ⋯-Menü liegt über der nächsten Zeile. */
	.person:focus-within {
		z-index: 2;
	}
	.text {
		overflow-wrap: anywhere;
	}
	.breit {
		flex-basis: 100%;
	}
</style>
