<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { todoGruppe, type Lagerorga, type Todo, type TodoGruppe } from '#lib/demo/lagerorga.ts';
	import {
		todoHaken,
		todoSpeichern,
		todoWeg,
		todosAusVorlage
	} from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import type { Lagerplan } from '#lib/demo/lagerplan.ts';
	import { lagerLeitung, werName } from '#lib/demo/lagerplanAktionen.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import OrgaKarte from './OrgaKarte.svelte';

	/*
	 * To-dos vor dem Lager (Block E2): gruppiert nach überfällig, in den
	 * nächsten 14 Tagen, später und erledigt. Die Vorlage rechnet die
	 * Fälligkeit vom Lagerbeginn zurück.
	 */
	let {
		aktionId,
		orga,
		plan,
		darf
	}: { aktionId: string; orga: Lagerorga; plan: Lagerplan | null; darf: boolean } = $props();
	const uid = $props.id();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const beginn = $derived(plan?.tage[0]?.datum ?? '');

	const GRUPPEN: { id: TodoGruppe; titel: string; warn?: boolean }[] = [
		{ id: 'ueberfaellig', titel: 'Überfällig', warn: true },
		{ id: 'bald', titel: 'In den nächsten 14 Tagen' },
		{ id: 'spaeter', titel: 'Später' },
		{ id: 'erledigt', titel: 'Erledigt' }
	];
	const gruppen = $derived(
		GRUPPEN.map((g) => ({
			...g,
			todos: orga.todos
				.filter((t) => todoGruppe(t, heute) === g.id)
				.sort((a, b) => a.faellig.localeCompare(b.faellig))
		})).filter((g) => g.todos.length)
	);
	const offen = $derived(orga.todos.filter((t) => !t.erledigt).length);

	let zeigeErledigt = $state(false);

	// Bearbeiten
	let dialog = $state(false);
	let entwurf = $state<{ id?: string; text: string; faellig: string; wer: string }>({
		text: '',
		faellig: '',
		wer: ''
	});
	let fehler = $state<{ text?: string; faellig?: string }>({});
	function oeffnen(t?: Todo) {
		entwurf = t
			? { id: t.id, text: t.text, faellig: t.faellig, wer: t.wer ?? '' }
			: { text: '', faellig: heute, wer: '' };
		fehler = {};
		dialog = true;
	}
	function pruefen() {
		fehler = {
			text: entwurf.text.trim() ? undefined : 'Bitte kurz beschreiben, was zu tun ist.',
			faellig: /^\d{4}-\d{2}-\d{2}$/.test(entwurf.faellig) ? undefined : 'Bitte ein Datum wählen.'
		};
		return !fehler.text && !fehler.faellig;
	}
	function speichern() {
		const u = todoSpeichern(aktionId, {
			id: entwurf.id,
			text: entwurf.text,
			faellig: entwurf.faellig,
			wer: entwurf.wer || undefined
		});
		if (u) melden(entwurf.id ? 'Aufgabe gespeichert.' : 'Aufgabe angelegt.', { rueckgaengig: u });
	}
	const leitung = $derived([
		{ wert: '', text: 'Noch niemand' },
		...lagerLeitung().map((p) => ({ wert: p.id, text: p.name }))
	]);
</script>

<OrgaKarte
	titel="To-dos vor dem Lager"
	icon="list-checks"
	info="{offen} offen{beginn ? `, Lagerbeginn ${formatTag(beginn)}` : ''}."
>
	{#snippet aktion()}
		{#if darf}
			{#if beginn}
				<button
					type="button"
					class="knopf-klein"
					onclick={() => {
						const u = todosAusVorlage(aktionId, beginn);
						melden(u ? 'Vorlage übernommen.' : 'Alle Aufgaben der Vorlage sind schon da.', {
							rueckgaengig: u ?? undefined
						});
					}}><Icon name="clipboard-list" groesse={16} /> Vorlage</button
				>
			{/if}
			<button type="button" class="knopf-klein voll" onclick={() => oeffnen()}
				><Icon name="plus" groesse={16} /> Aufgabe</button
			>
		{/if}
	{/snippet}

	{#if orga.todos.length === 0}
		<p class="leise">
			Noch keine Aufgaben. Die Vorlage bringt die üblichen Schritte bis zum Lager.
		</p>
	{/if}
	{#each gruppen as g (g.id)}
		{#if g.id !== 'erledigt' || zeigeErledigt}
			<h3 class={['gruppenkopf', { warn: g.warn }]}>
				{g.titel} <span class="zahl">{g.todos.length}</span>
			</h3>
			<ul class="liste">
				{#each g.todos.slice(0, 60) as t (t.id)}
					<li class={['todo', { erledigt: t.erledigt, warn: g.warn }]}>
						<input
							type="checkbox"
							aria-label="Erledigt: {t.text}"
							checked={t.erledigt}
							disabled={!darf}
							onchange={(e) => {
								const u = todoHaken(aktionId, t.id, e.currentTarget.checked);
								if (u && e.currentTarget.checked) melden('Erledigt.', { rueckgaengig: u });
							}}
						/>
						<span class="text">
							{t.text}
							<span class="meta">
								<span class="chip" class:warn={g.warn}
									><Icon name="calendar-days" groesse={12} /> {formatTag(t.faellig)}</span
								>
								{#if t.wer}<span class="chip akzent"
										><Icon name="person" groesse={12} /> {werName(t.wer)}</span
									>{/if}
							</span>
						</span>
						{#if darf}
							<button
								type="button"
								class="icon-knopf"
								aria-label="Bearbeiten: {t.text}"
								onclick={() => oeffnen(t)}><Icon name="pencil" groesse={16} /></button
							>
							<button
								type="button"
								class="icon-knopf"
								aria-label="Löschen: {t.text}"
								onclick={() => {
									const u = todoWeg(aktionId, t.id);
									if (u) melden('Aufgabe gelöscht.', { rueckgaengig: u });
								}}><Icon name="trash" groesse={16} /></button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	{/each}
	{#if gruppen.some((g) => g.id === 'erledigt')}
		<button type="button" class="knopf-klein mehr" onclick={() => (zeigeErledigt = !zeigeErledigt)}>
			<Icon name={zeigeErledigt ? 'chevron-up' : 'chevron-down'} groesse={16} />
			{zeigeErledigt ? 'Erledigte ausblenden' : 'Erledigte zeigen'}
		</button>
	{/if}
</OrgaKarte>

{#if darf}
	<Bestaetigung
		bind:offen={dialog}
		groesse="mittel"
		icon="list-checks"
		titel={entwurf.id ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
		bestaetigenText="Speichern"
		rueckmeldung="speichern"
		{pruefen}
		onbestaetigen={speichern}
	>
		<div class="form">
			<Feld id="{uid}-text" label="Was" pflicht fehler={fehler.text}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="120" autocomplete="off" bind:value={entwurf.text} />
				{/snippet}
			</Feld>
			<Feld id="{uid}-faellig" label="Fällig am" pflicht fehler={fehler.faellig}>
				{#snippet children(a)}
					<input {...a} type="date" bind:value={entwurf.faellig} />
				{/snippet}
			</Feld>
			<div class="feld">
				<span class="etikett">Wer kümmert sich</span>
				<Klappwahl
					art="feld"
					aria-label="Wer kümmert sich"
					wert={entwurf.wer}
					optionen={leitung}
					onwahl={(w) => (entwurf.wer = w)}
				/>
			</div>
		</div>
	</Bestaetigung>
{/if}

<style>
	.todo {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 56px;
		padding: 4px 4px 4px 10px;
	}
	.todo input {
		flex: none;
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
		overflow-wrap: anywhere;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.erledigt .text {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.mehr {
		margin-top: var(--abstand-3);
	}
	.form {
		display: grid;
		gap: var(--abstand-3);
	}
	.feld {
		display: grid;
		gap: 6px;
	}
	.etikett {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
</style>
