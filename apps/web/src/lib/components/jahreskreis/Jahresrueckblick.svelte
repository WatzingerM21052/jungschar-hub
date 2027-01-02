<script lang="ts">
	import { onMount } from 'svelte';
	import { abzeichenSrc } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { echtHeute } from '#lib/festtage.ts';
	import { ohneTrenner, wessenVon } from '#lib/pass/blaetter.ts';
	import {
		blickZeit,
		jahresBlicke,
		rueckblickLaden,
		type JahresBlick
	} from '#lib/rueckblick.svelte.ts';

	/* „Euer Jahr“ (0053) als Dialog: zum Jahreswechsel eine Zeile auf der Startseite, sonst ein Knopf im Pass. */
	let { ort }: { ort: 'start' | 'pass' } = $props();
	let offen = $state(false);
	const gefragt = $derived(ort === 'pass' || blickZeit(echtHeute()));
	onMount(() => {
		if (gefragt) void rueckblickLaden(ort === 'start');
	});
	const blick = $derived(gefragt ? jahresBlicke() : null);
	const zahlen = (k: JahresBlick) =>
		[
			{ zahl: k.stunden, ein: 'Gruppenstunde', mehr: 'Gruppenstunden' },
			{ zahl: k.aktionen.length, ein: 'Aktion', mehr: 'Aktionen' },
			{ zahl: k.dienste, ein: 'Mini-Dienst', mehr: 'Mini-Dienste' },
			{ zahl: k.abzeichen.length, ein: 'Abzeichen', mehr: 'Abzeichen' }
		].filter((z) => z.zahl);
	const BILDER = 6;
	const titel = $derived(
		blick
			? `${blick.kinder.length === 1 ? wessenVon(blick.kinder[0].vorname) : 'Euer'} Jahr ${blick.jahr}`
			: ''
	);
</script>

{#if blick?.kinder.length}
	{#if ort === 'start'}
		<button
			type="button"
			class="weg theme-karte"
			aria-haspopup="dialog"
			onclick={() => (offen = true)}
		>
			<Icon name="sparkles" groesse={22} />
			<span>{titel}</span>
			<Icon name="chevron-right" groesse={20} />
		</button>
	{:else}
		<Knopf
			class="nur-symbol-schmal"
			aria-label={titel}
			title={titel}
			aria-haspopup="dialog"
			onclick={() => (offen = true)}
			><Icon name="sparkles" groesse={18} /><span class="knopf-text">{titel}</span></Knopf
		>
	{/if}
	<Bestaetigung
		bind:offen
		{titel}
		icon="sparkles"
		groesse="mittel"
		abbrechen={false}
		bestaetigenText="Schließen"
	>
		<ul class="kinder">
			{#each blick.kinder as k (k.id)}
				<li style:--kind={k.farbe}>
					<h3>{wessenVon(k.vorname)} Jahr</h3>
					<dl>
						{#each zahlen(k) as z (z.mehr)}
							<div>
								<dt>{z.zahl === 1 ? z.ein : z.mehr}</dt>
								<dd>{z.zahl}</dd>
							</div>
						{/each}
					</dl>
					{#if k.abzeichen.length}
						<div class="abzeichen">
							{#each k.abzeichen.slice(-BILDER) as a (a.id)}
								<img
									src={abzeichenSrc(a.motiv ?? a.id)}
									alt={ohneTrenner(a.titel)}
									width="52"
									height="52"
								/>
							{/each}
						</div>
					{/if}
					{#if k.aktionen.length}<p>{k.aktionen.join(' · ')}</p>{/if}
				</li>
			{/each}
		</ul>
	</Bestaetigung>
{/if}

<style>
	.weg {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text);
		border: 0;
		width: 100%;
		font: inherit;
		font-weight: 700;
		text-align: left;
		cursor: pointer;
	}
	.weg span {
		flex: 1;
	}
	.kinder {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-4);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		align-content: start;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-top: 6px solid var(--kind);
		border-radius: var(--radius-gross);
		background: var(--flaeche-zart);
	}
	h3,
	p,
	dl,
	dd {
		margin: 0;
	}
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3) var(--abstand-5);
	}
	dl div {
		display: flex;
		flex-direction: column-reverse;
	}
	dd {
		font-family: var(--schrift-anzeige);
		font-size: 2.4rem;
		line-height: 1;
	}
	dt,
	p {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.abzeichen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
</style>
