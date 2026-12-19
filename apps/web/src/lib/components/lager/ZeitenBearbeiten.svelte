<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import {
		GERUEST,
		istZeit,
		zeitenAm,
		zeitenInReihe,
		type GeruestId
	} from '#lib/demo/lagerplan.ts';
	import { lagerTagTitelSetzen, lagerZeitenSetzen } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Tag bearbeiten (Block E1): Name des Tages und das Tagesgerüst, entweder
	 * für alle Tage oder nur für diesen. Zeiten müssen in der Reihenfolge
	 * Wecken → Frühstück → Mittag → Abendessen → Nachtruhe stehen.
	 */
	let {
		offen = $bindable(false),
		aktionId,
		tag
	}: { offen?: boolean; aktionId: string; tag: number } = $props();

	const uid = $props.id();
	const lagerTag = $derived(demo.lagerplaene[aktionId]?.tage[tag]);
	let titel = $state('');
	let fuer = $state<'tag' | 'alle'>('tag');
	let zeiten = $state<Record<GeruestId, string>>({
		wecken: '',
		fruehstueck: '',
		mittag: '',
		abendessen: '',
		nachtruhe: ''
	});
	let geprueft = $state(false);
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			const plan = demo.lagerplaene[aktionId];
			const t = plan?.tage[tag];
			if (plan && t) {
				titel = t.titel ?? '';
				zeiten = { ...zeitenAm(plan, t) };
				fuer = t.zeiten ? 'tag' : 'alle';
			}
			geprueft = false;
		}
		warOffen = offen;
	});

	const fehler = $derived(
		!GERUEST.every((g) => istZeit(zeiten[g.id]))
			? 'Bitte alle Zeiten ausfüllen.'
			: !zeitenInReihe(zeiten)
				? 'Die Zeiten müssen der Reihe nach kommen: Wecken, Frühstück, Mittag, Abendessen, Nachtruhe.'
				: ''
	);

	function pruefen() {
		geprueft = true;
		return !fehler;
	}
	function speichern() {
		const umkehrZeit = lagerZeitenSetzen(aktionId, { ...zeiten }, fuer === 'alle' ? null : tag);
		// „Alle Tage“: auch dieser Tag folgt dann dem Gerüst (seine Abweichung fällt weg).
		const umkehrTag =
			fuer === 'alle' && umkehrZeit ? lagerZeitenSetzen(aktionId, { ...zeiten }, tag) : null;
		const umkehrTitel = lagerTagTitelSetzen(aktionId, tag, titel);
		if (!umkehrZeit && !umkehrTitel) return;
		melden(fuer === 'alle' ? 'Zeiten für alle Tage gespeichert.' : 'Tag gespeichert.', {
			rueckgaengig: () => {
				umkehrTitel?.();
				umkehrTag?.();
				umkehrZeit?.();
			}
		});
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="clock"
	titel={lagerTag ? formatTag(`${lagerTag.datum}T12:00`) : 'Tag'}
	erklaerung="Name des Tages und feste Zeiten. Die Blöcke dazwischen richten sich danach."
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="zeiten-form">
		<Feld id="lt-titel-{uid}" label="Name des Tages" hilfe="z. B. Badetag, Wandertag.">
			{#snippet children(a)}
				<input {...a} type="text" maxlength="40" autocomplete="off" bind:value={titel} />
			{/snippet}
		</Feld>
		<Umschalter
			bezeichnung="Zeiten gelten für"
			bind:wert={fuer}
			optionen={[
				{ id: 'tag', label: 'Nur diesen Tag' },
				{ id: 'alle', label: 'Alle Tage' }
			]}
		/>
		<div class="raster">
			{#each GERUEST as g (g.id)}
				<Feld id="lt-{g.id}-{uid}" label={g.text} pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="time"
							step="300"
							bind:value={zeiten[g.id]}
							aria-invalid={geprueft && !!fehler ? 'true' : undefined}
						/>
					{/snippet}
				</Feld>
			{/each}
		</div>
		{#if geprueft && fehler}
			<p class="fehler" role="alert">{fehler}</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.zeiten-form {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		color: var(--text);
	}
	.raster {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
		gap: var(--abstand-3);
	}
	.fehler {
		margin: 0;
		font-size: 14px;
		color: var(--warnung-dunkel);
	}
</style>
