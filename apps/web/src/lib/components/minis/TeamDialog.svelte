<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import { formatTag } from '#lib/format.ts';
	import { minisZahl, wochenEnde } from '#lib/minis/dienstwochen.ts';

	/*
	 * Dialog „Team N“ aus dem Überblick im Reiter „Minis“ (P9f2c, Issue #145):
	 * die Mitglieder (Obermini → Minis → Neulinge, sortiert vom Aufrufer) und
	 * die nächsten Dienstwochen dieses Teams in derselben Ausgabe. Eine
	 * Ansicht: nur „Fertig“ und das Kreuz. Verschieben kommt mit „Plan
	 * nachträglich ändern“.
	 */
	let {
		offen = $bindable(false),
		nr,
		farbe,
		mitglieder,
		wochen
	}: {
		offen?: boolean;
		nr: number;
		farbe: string;
		mitglieder: readonly { id: string; name: string; obermini: boolean; neu: boolean }[];
		/** Beginn (Sonntag) der nächsten Dienstwochen, die erste kann laufen. */
		wochen: readonly { beginn: string; laeuft: boolean }[];
	} = $props();

	const uid = $props.id();
	// Datum nie mitten durch („So.,“ / „22. Nov.“).
	const tag = (iso: string) => formatTag(`${iso}T12:00`).replaceAll(' ', ' ');
</script>

<Bestaetigung
	bind:offen
	titel="Team {nr}"
	groesse="mittel"
	icon="users"
	erklaerung={minisZahl(mitglieder.length)}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
>
	<div class="inhalt">
		<section aria-labelledby="mitglieder-{uid}">
			<h3 class="titel" id="mitglieder-{uid}">Mitglieder</h3>
			<ul class="marken">
				{#each mitglieder as m (m.id)}
					<li>
						<Namensmarke vorname={m.name} {farbe} groesse={28} obermini={m.obermini} />
						{#if m.neu}<span class="leise">in Vorbereitung</span>{/if}
					</li>
				{/each}
			</ul>
		</section>
		<section aria-labelledby="wochen-{uid}">
			<h3 class="titel" id="wochen-{uid}">Nächste Dienstwochen</h3>
			{#if wochen.length}
				<ul class="wochen">
					{#each wochen as w (w.beginn)}
						<li class:jetzt={w.laeuft}>
							<span>{tag(w.beginn)} bis {tag(wochenEnde(w.beginn))}</span>
							{#if w.laeuft}<b>diese Woche</b>{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="leise">Im veröffentlichten Plan ist keine Woche mehr eingeteilt.</p>
			{/if}
		</section>
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-4);
	}
	.titel {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.marken li {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.wochen {
		display: grid;
		gap: var(--abstand-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.wochen li {
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-klein);
		background: var(--hintergrund);
	}
	.wochen li.jetzt {
		background: var(--akzent-hell);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
