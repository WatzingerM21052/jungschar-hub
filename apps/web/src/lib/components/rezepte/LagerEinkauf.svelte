<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { aktionen } from '#lib/demo/aktionen.ts';
	import { einkaufRezeptDazu, lagerPortionen } from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { rezeptGeplantIn } from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * „Auf Lager-Einkauf“ (E2c): Zutaten für N Personen als eigene Posten in die
	 * Einkaufsliste eines Lagers, etwa für ein Fest. Ist das Rezept dort schon
	 * im Essensplan, steht es bereits auf der Liste: dann ein Hinweis.
	 */
	let {
		offen = $bindable(false),
		rezept,
		personenStart
	}: { offen?: boolean; rezept: Rezept | null; personenStart: number } = $props();
	const uid = $props.id();

	const lager = $derived(
		aktionen.filter((a) => a.art === 'lager' && a.id in demo.lagerorga)
	);
	let lagerId = $state('');
	let personen = $state(10);
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			lagerId = lager[0]?.id ?? '';
			personen = personenStart;
		}
		warOffen = offen;
	});
	const geplant = $derived(
		rezept ? rezeptGeplantIn(rezept.id).filter((g) => g.aktionId === lagerId).length : 0
	);
	const lagerName = $derived(lager.find((a) => a.id === lagerId)?.titel ?? '');

	function dazu() {
		if (!rezept || !lagerId) return;
		const r = einkaufRezeptDazu(lagerId, rezept.id, personen);
		if (!r) {
			melden('Nichts dazugekommen: Die Liste ist voll oder alle Zutaten sind „nach Bedarf“.');
			return;
		}
		melden(
			`${r.anzahl} Posten auf der Einkaufsliste von „${lagerName}“.`,
			{ rueckgaengig: r.umkehr }
		);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="klein"
	icon="clipboard-list"
	titel="Auf Lager-Einkauf"
	erklaerung="Die Zutaten kommen als eigene Posten auf die Einkaufsliste."
	bestaetigenText="Auf die Liste"
	pruefen={() => !!lagerId}
	onbestaetigen={dazu}
>
	{#if lager.length === 0}
		<p>Es gibt noch kein Lager mit Organisation.</p>
	{:else}
		<div class="form">
			<div class="zeile">
				<label class="etikett" for="{uid}-lager">Lager</label>
				<Klappwahl
					id="{uid}-lager"
					art="feld"
					wert={lagerId}
					optionen={lager.map((a) => ({ wert: a.id, text: a.titel }))}
					onwahl={(w) => {
						lagerId = w;
						personen = lagerPortionen(w) || personen;
					}}
				/>
			</div>
			<div class="zeile">
				<label class="etikett" for="{uid}-personen">Für</label>
				<span class="personen">
					<Stepper
						id="{uid}-personen"
						bezeichnung="Personen"
						min={1}
						max={500}
						bind:wert={() => personen, (v) => (personen = v ?? 1)}
					/>
					Personen
				</span>
			</div>
			{#if lagerId}
				<p class="leise">Im Lager essen {lagerPortionen(lagerId)} mit (Kinder und Leitung).</p>
			{/if}
			{#if geplant}
				<InfoBox art="auskunft" titel="Schon im Essensplan">
					„{rezept?.name}“ ist in diesem Lager {geplant}-mal geplant; die Zutaten dafür rechnet die
					Einkaufsliste schon. Nur für zusätzliche Portionen hinzufügen.
				</InfoBox>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	.form {
		display: grid;
		gap: var(--abstand-3);
	}
	.zeile {
		display: grid;
		gap: 6px;
	}
	.etikett {
		font-weight: 700;
	}
	.personen {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-weight: 700;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
</style>
