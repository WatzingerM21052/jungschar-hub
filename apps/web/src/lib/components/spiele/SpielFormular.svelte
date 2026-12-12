<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import type { Spiel } from '#lib/demo/spiele.ts';
	import { spielSpeichern } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { ORTE, klassikerOrte, klassikerText, ordneOrte } from '#lib/demo/orte.ts';

	/*
	 * Spiel anlegen oder bearbeiten (User 30.11.). Ein großer Dialog in zwei
	 * Spalten: links, worum es geht (Name, Satz, Ablauf), rechts die Eckdaten
	 * (Alter, Dauer, Ort, Gruppe, Material). Material eine Zeile je Sache.
	 * Regeln bleiben beim Bearbeiten, wie sie sind. Klassiker je Ort (12.12.):
	 * ausgewählte Orte als Chips, weitere über „Ort hinzufügen …“.
	 */
	let {
		offen = $bindable(false),
		spiel,
		ongespeichert
	}: {
		offen?: boolean;
		/** Vorhanden: bearbeiten, sonst neu anlegen. */
		spiel?: Spiel;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	type Form = {
		titel: string;
		kurz: string;
		ablauf: string;
		alterVon: number;
		alterBis: number;
		dauer: number;
		ort: Spiel['ort'];
		gruppe: string;
		material: string;
		varianten: string;
		abends: boolean;
		motiv: '' | NonNullable<Spiel['motiv']>;
		klassiker: string[];
	};
	const leer = (): Form => ({
		titel: '',
		kurz: '',
		ablauf: '',
		alterVon: 6,
		alterBis: 12,
		dauer: 15,
		ort: 'drinnen',
		gruppe: '',
		material: '',
		varianten: '',
		abends: false,
		motiv: '',
		klassiker: []
	});
	let form = $state<Form>(leer());
	let fehler = $state<{ titel?: string; ablauf?: string }>({});

	// Beim Öffnen mit den Werten des Spiels (oder leer) füllen.
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			form = spiel
				? {
						titel: spiel.titel,
						kurz: spiel.kurz,
						ablauf: spiel.ablauf,
						alterVon: spiel.alterVon,
						alterBis: spiel.alterBis,
						dauer: spiel.dauer,
						ort: spiel.ort,
						gruppe: spiel.gruppe,
						material: spiel.material.join('\n'),
						varianten: (spiel.varianten ?? []).join('\n'),
						abends: !!spiel.abends,
						motiv: spiel.motiv ?? '',
						klassiker: klassikerOrte(spiel.klassiker)
					}
				: leer();
			fehler = {};
		}
		warOffen = offen;
	});

	function pruefen() {
		fehler = {
			titel: form.titel.trim() ? undefined : 'Wie heißt das Spiel?',
			ablauf: form.ablauf.trim() ? undefined : 'Beschreib kurz, wie es geht.'
		};
		return !fehler.titel && !fehler.ablauf;
	}
	function speichern() {
		const id = spielSpeichern(
			{
				titel: form.titel,
				kurz: form.kurz,
				ablauf: form.ablauf,
				alterVon: Number(form.alterVon),
				alterBis: Number(form.alterBis),
				dauer: Number(form.dauer),
				ort: form.ort,
				gruppe: form.gruppe,
				material: form.material.split('\n'),
				varianten: form.varianten.split('\n'),
				abends: form.abends,
				motiv: form.motiv || undefined,
				klassikerOrte: form.klassiker
			},
			spiel?.id
		);
		if (!id) return;
		melden(spiel ? 'Spiel gespeichert.' : `„${form.titel.trim()}“ steht jetzt in der Sammlung.`);
		ongespeichert?.(id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	titel={spiel ? 'Spiel bearbeiten' : 'Neues Spiel'}
	bestaetigenText={spiel ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="dialog-spalten">
		<div class="spalte">
			<Feld id="sp-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="40" bind:value={form.titel} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld
				id="sp-kurz-{uid}"
				label="In einem Satz"
				hilfe="Steht auf der Karte, z. B. „Platzwechselspiel im Sesselkreis“."
			>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="70" bind:value={form.kurz} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld
				id="sp-ablauf-{uid}"
				label="So geht’s"
				pflicht
				fehler={fehler.ablauf}
				hilfe="Jeder Satz wird ein Schritt."
			>
				{#snippet children(a)}
					<textarea {...a} rows="7" maxlength="1500" bind:value={form.ablauf}></textarea>
				{/snippet}
			</Feld>
		</div>
		<div class="spalte">
			<div class="zwei">
				<Feld id="sp-von-{uid}" label="Alter von" pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							min="3"
							max="99"
							inputmode="numeric"
							bind:value={form.alterVon}
						/>
					{/snippet}
				</Feld>
				<Feld id="sp-bis-{uid}" label="bis" pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							min="3"
							max="99"
							inputmode="numeric"
							bind:value={form.alterBis}
						/>
					{/snippet}
				</Feld>
			</div>
			<div class="zwei">
				<Feld id="sp-dauer-{uid}" label="Dauer (Min.)" pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							min="1"
							max="600"
							inputmode="numeric"
							bind:value={form.dauer}
						/>
					{/snippet}
				</Feld>
				<Feld id="sp-ort-{uid}" label="Wo?" pflicht>
					{#snippet children(a)}
						<Klappwahl
							{...a}
							art="feld"
							wert={form.ort}
							optionen={[
								{ wert: 'drinnen', text: 'drinnen' },
								{ wert: 'draussen', text: 'draußen' },
								{ wert: 'beides', text: 'drinnen & draußen' }
							]}
							onwahl={(w) => (form.ort = w as typeof form.ort)}
						/>
					{/snippet}
				</Feld>
			</div>
			<Feld id="sp-gruppe-{uid}" label="Wie viele?" hilfe="z. B. „8–20 Kinder“">
				{#snippet children(a)}
					<input {...a} type="text" maxlength="30" bind:value={form.gruppe} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld id="sp-material-{uid}" label="Material" hilfe="Eine Sache je Zeile.">
				{#snippet children(a)}
					<textarea {...a} rows="4" maxlength="600" bind:value={form.material}></textarea>
				{/snippet}
			</Feld>
			<Feld
				id="sp-varianten-{uid}"
				label="Varianten"
				hilfe="Eine Abwandlung je Zeile, z. B. „Für Kleine: ohne Ausscheiden“."
			>
				{#snippet children(a)}
					<textarea {...a} rows="3" maxlength="800" bind:value={form.varianten}></textarea>
				{/snippet}
			</Feld>
			<Feld id="sp-motiv-{uid}" label="Bild">
				{#snippet children(a)}
					<Klappwahl
						{...a}
						art="feld"
						wert={form.motiv}
						optionen={[
							{ wert: '', text: 'Passend zum Spiel' },
							{ wert: 'ball', text: 'Ball' },
							{ wert: 'zeichnen', text: 'Zeichnen' },
							{ wert: 'karten', text: 'Karten' },
							{ wert: 'sessel', text: 'Sesselkreis' }
						]}
						onwahl={(w) => (form.motiv = w as typeof form.motiv)}
					/>
				{/snippet}
			</Feld>
			<label class="haken">
				<input type="checkbox" bind:checked={form.abends} />
				Wird abends gespielt (Bild in der Dämmerung)
			</label>
			<div class="klassiker" role="group" aria-labelledby="sp-klassiker-{uid}">
				<span class="titel" id="sp-klassiker-{uid}"
					>Klassiker <span class="freiwillig">(freiwillig)</span></span
				>
				{#if form.klassiker.length}
					<ul class="chips">
						{#each form.klassiker as ort (ort)}
							<li>
								<Icon name="star" groesse={14} />{klassikerText(ort)}<button
									type="button"
									aria-label="{klassikerText(ort)} entfernen"
									onclick={() => (form.klassiker = form.klassiker.filter((o) => o !== ort))}
									><Icon name="x" groesse={14} /></button
								>
							</li>
						{/each}
					</ul>
				{/if}
				{#if ORTE.some((o) => !form.klassiker.includes(o.id))}
					<Klappwahl
						art="feld"
						aria-label="Klassiker eines Ortes hinzufügen"
						wert=""
						platzhalter="Ort hinzufügen …"
						optionen={ORTE.filter((o) => !form.klassiker.includes(o.id)).map((o) => ({
							wert: o.id,
							text: `${o.wort} Klassiker`
						}))}
						onwahl={(w) => (form.klassiker = ordneOrte([...form.klassiker, w]))}
					/>
				{/if}
			</div>
		</div>
	</div>
</Bestaetigung>

<style>
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.zwei {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	.haken {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		font-size: var(--text-klein);
	}
	.haken input {
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--akzent);
	}
	textarea {
		resize: vertical;
	}
	.klassiker {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.klassiker .titel {
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.freiwillig {
		font-weight: 400;
		color: var(--text-leise);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.chips li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding-left: 12px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.chips button {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border: 0;
		border-radius: var(--radius-pille);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.chips button:hover {
		background: color-mix(in oklab, currentColor 14%, transparent);
	}
</style>
