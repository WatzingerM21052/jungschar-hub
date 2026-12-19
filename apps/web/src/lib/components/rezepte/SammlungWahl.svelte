<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		REZEPT_MAX,
		sammlungSpeichern,
		sammlungUmschalten
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import type { Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * „Zu Sammlung“ (E2c): je Sammlung ein Haken, wirkt sofort (leicht
	 * umkehrbar, darum ohne Bestätigen). Unten eine neue Sammlung anlegen, in
	 * die das Rezept gleich hineinkommt.
	 */
	let { offen = $bindable(false), rezept }: { offen?: boolean; rezept: Rezept | null } = $props();
	const uid = $props.id();
	let neuName = $state('');

	function umschalten(id: string, an: boolean) {
		if (!rezept) return;
		const u = sammlungUmschalten(id, rezept.id, an);
		const name = demo.rezeptSammlungen.find((s) => s.id === id)?.name ?? '';
		if (u) melden(an ? `In „${name}“ gelegt.` : `Aus „${name}“ genommen.`, { rueckgaengig: u });
	}
	function neu(e: SubmitEvent) {
		e.preventDefault();
		if (!rezept || !neuName.trim()) return;
		const s = sammlungSpeichern({ name: neuName });
		if (!s) return;
		const u = sammlungUmschalten(s.id, rezept.id, true);
		neuName = '';
		melden('Sammlung angelegt.', {
			rueckgaengig: () => {
				u?.();
				s.umkehr();
			}
		});
	}
</script>

<Bestaetigung
	bind:offen
	groesse="klein"
	icon="bookmark"
	titel="Zu Sammlung"
	erklaerung={rezept ? `„${rezept.name}“ in Sammlungen legen.` : undefined}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	{#if rezept}
		{#if demo.rezeptSammlungen.length}
			<ul class="liste">
				{#each demo.rezeptSammlungen as s (s.id)}
					<li>
						<label class="zeile">
							<input
								type="checkbox"
								checked={s.rezepte.includes(rezept.id)}
								onchange={(e) => umschalten(s.id, e.currentTarget.checked)}
							/>
							<span class="name">{s.name}</span>
							<span class="zahl">{s.rezepte.length}</span>
						</label>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leise">Noch keine Sammlung.</p>
		{/if}
		<form class="neu" onsubmit={neu}>
			<label class="unsichtbar" for="{uid}-neu">Neue Sammlung</label>
			<input
				id="{uid}-neu"
				type="text"
				maxlength={REZEPT_MAX.sammlungName}
				placeholder="Neue Sammlung, z. B. Schnell am Abend"
				autocomplete="off"
				bind:value={neuName}
			/>
			<button type="submit" class="knopf-klein" disabled={!neuName.trim()}
				><Icon name="plus" groesse={16} /> Anlegen</button
			>
		</form>
	{/if}
</Bestaetigung>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 50vh;
		overflow: auto;
	}
	.zeile {
		display: grid;
		grid-template-columns: 24px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 4px;
		border-bottom: 1px solid var(--farbe-linie);
		cursor: pointer;
	}
	.zeile input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.name {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.zahl,
	.leise {
		color: var(--text-leise);
		font-size: 14px;
	}
	.neu {
		display: flex;
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	.neu input {
		flex: 1;
		min-width: 0;
		min-height: 44px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 14px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
