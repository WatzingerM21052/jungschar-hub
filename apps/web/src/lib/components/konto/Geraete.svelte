<script lang="ts">
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { fehlerText, sitzungBeenden, sitzungenHolen, type Sitzung } from '#lib/testraum/konto.ts';

	/* Wo dieses Konto eingeloggt ist. Ausloggen wirkt sofort und lässt sich durch neues Einloggen beheben. */
	let liste = $state<Sitzung[] | null>();
	let fehler = $state('');
	let beschaeftigt = $state(false);

	export const laden = async () => void (liste = await sitzungenHolen());
	onMount(() => void laden());

	const name = (s: Sitzung) => s.geraet || 'Unbekanntes Gerät';
	const wann = (ms: number) =>
		new Date(ms).toLocaleString('de-AT', { dateStyle: 'medium', timeStyle: 'short' });
	const mobil = (s: Sitzung) => /iPhone|iPad|Android/.test(s.geraet);

	async function beenden(s?: Sitzung) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		fehler = '';
		const e = await sitzungBeenden(s?.id);
		beschaeftigt = false;
		if (e.art === 'ok') {
			liste = e.daten.sitzungen;
			melden(s ? `Ausgeloggt: ${name(s)}.` : 'Alle anderen Geräte sind ausgeloggt.');
		} else fehler = fehlerText(e);
	}
</script>

<div class="geraete">
	<div class="inhalt">
		<span class="etikett">Deine Geräte</span>
		<span class="leise" role="status">
			{#if liste === undefined}
				<Ladegeruest zeile />
			{:else if liste === null}
				Deine Geräte lassen sich gerade nicht laden. Prüfe deine Verbindung oder logg dich neu ein.
			{:else if liste.length > 1}
				Kennst du eines nicht? Logg es aus und ändere dein Passwort.
			{:else}
				Du bist nur hier eingeloggt.
			{/if}
		</span>
	</div>
	{#if liste === null}
		<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
	{:else if liste && liste.length > 2}
		<Knopf disabled={beschaeftigt} onclick={() => void beenden()}>Alle anderen ausloggen</Knopf>
	{/if}
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
	{#if liste?.length}
		<ul>
			{#each liste as s (s.id)}
				<li>
					<span class="zeichen" aria-hidden="true"
						><Icon name={mobil(s) ? 'smartphone' : 'monitor'} groesse={20} /></span
					>
					<div class="inhalt">
						<span class="etikett"
							>{name(s)}
							{#if s.hier}<span class="marke">dieses Gerät</span>{/if}</span
						>
						<span class="leise"
							>{s.hier
								? `Eingeloggt seit ${wann(s.erstellt)}`
								: `Zuletzt aktiv ${wann(s.gesehen)}`}</span
						>
					</div>
					{#if !s.hier}
						<Knopf
							disabled={beschaeftigt}
							aria-label="Ausloggen: {name(s)}, zuletzt aktiv {wann(s.gesehen)}"
							onclick={() => void beenden(s)}>Ausloggen</Knopf
						>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.geraete {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		width: 100%;
	}
	.inhalt {
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.etikett {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		white-space: nowrap;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	ul {
		flex: 1 0 100%;
		margin: var(--abstand-2) 0 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: var(--abstand-2);
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	li .inhalt {
		flex-basis: 0;
	}
	.zeichen {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.fehler {
		flex: 1 0 100%;
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
</style>
