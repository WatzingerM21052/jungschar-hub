<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import GruppenBild from '#lib/components/GruppenBild.svelte';
	import { abzeichenVorlagen, gruppenBild } from '#lib/bilder.ts';
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';
	import { minisLaden } from '#lib/echt/minis.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText, gruppeSpeichern, type Gruppe } from '#lib/testraum/kinder.ts';
	import { minisGruppeSetzen } from '#lib/testraum/minis.ts';

	/* Gruppe am Server anlegen oder bearbeiten, für „Gruppe“ und „Verwaltung“. */
	let {
		gruppen,
		verwaltet,
		laden,
		onfertig
	}: {
		/** Gruppen, die dieses Konto leitet. */
		gruppen: Gruppe[];
		verwaltet: boolean;
		laden: () => Promise<void>;
		onfertig?: (id: string, neu: boolean) => void;
	} = $props();

	let offen = $state(false);
	let bearbeitet = $state<Gruppe>();
	let gName = $state('');
	let gSymbol = $state('');
	/** Ohne Bild steht der erste Buchstabe da. */
	const vorlagen = $derived([
		{ id: '', name: gruppenEmoji(bearbeitet?.symbol) ? 'Emoji' : 'Buchstabe', bild: '' },
		...abzeichenVorlagen().map((v) => ({ ...v, id: `motiv:${v.id}` }))
	]);
	let istMinis = $state(false);
	const andereMinis = $derived(gruppen.find((g) => g.minis && g.id !== bearbeitet?.id));
	let von = $state<number | null>(6);
	let bis = $state<number | null>(14);
	export function oeffnen(g?: Gruppe) {
		bearbeitet = g;
		gName = g?.name ?? '';
		gSymbol = gruppenBild(g?.symbol ?? '') ? g!.symbol : '';
		istMinis = !!g?.minis;
		von = g?.alterVon ?? 6;
		bis = g?.alterBis ?? 14;
		gVersucht = false;
		offen = true;
	}
	let gVersucht = $state(false);
	const gFehler = $derived.by(() => {
		if (!gVersucht) return {};
		const passt = (n: number | null) => typeof n === 'number' && n >= 0 && n <= 18;
		return {
			name: gName.trim() ? undefined : 'Bitte gib einen Namen ein.',
			von: passt(von) ? undefined : 'Bitte ein Alter von 0 bis 18.',
			bis: !passt(bis)
				? 'Bitte ein Alter von 0 bis 18.'
				: passt(von) && von! > bis!
					? 'Das ist jünger als „Alter von“.'
					: undefined
		};
	});
	function gruppePruefen() {
		gVersucht = true;
		return !gFehler.name && !gFehler.von && !gFehler.bis;
	}
	async function gruppeSenden() {
		if (von === null || bis === null) return;
		const e = await gruppeSpeichern({
			id: bearbeitet?.id,
			stand: bearbeitet?.stand,
			name: gName,
			symbol: gSymbol || gruppenEmoji(bearbeitet?.symbol),
			alterVon: von,
			alterBis: bis
		});
		if (e.art !== 'ok') {
			if (e.art === 'inzwischen-geaendert') await laden();
			return absageText(e);
		}
		if (verwaltet && istMinis !== !!bearbeitet?.minis) {
			const m = await minisGruppeSetzen(istMinis ? e.daten.id : null);
			if (m.art !== 'ok') {
				await laden();
				// Die Gruppe selbst ist schon gespeichert, ein neuer Versuch braucht ihren neuen Stand.
				bearbeitet = gruppen.find((g) => g.id === e.daten.id) ?? bearbeitet;
				return absageText(m);
			}
			void minisLaden();
		}
		melden(bearbeitet ? 'Gruppe gespeichert.' : 'Gruppe angelegt.');
		await laden();
		onfertig?.(e.daten.id, !bearbeitet);
	}
</script>

<Bestaetigung
	bind:offen
	titel={bearbeitet ? 'Gruppe bearbeiten' : 'Neue Gruppe'}
	bestaetigenText={bearbeitet ? 'Speichern' : 'Anlegen'}
	pruefen={gruppePruefen}
	absenden={gruppeSenden}
>
	<div class="formular">
		<Feld id="g-name" label="Name" pflicht fehler={gFehler.name}>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" maxlength="30" bind:value={gName} />
			{/snippet}
		</Feld>
		<BildAuswahl bind:wert={gSymbol} {vorlagen} bezeichnung="Bild" quadrat>
			{#snippet gemalt(id)}
				{#if id}
					<img src={gruppenBild(id)} alt="" width="200" height="200" loading="lazy" />
				{:else}
					<span class="ohne"
						><GruppenBild
							name={gName.trim() || '?'}
							symbol={gruppenEmoji(bearbeitet?.symbol)}
							groesse={64}
						/></span
					>
				{/if}
			{/snippet}
		</BildAuswahl>
		<div class="zwei">
			<Feld id="g-von" label="Alter von" pflicht fehler={gFehler.von}>
				{#snippet children(a)}
					<input {...a} type="number" min="0" max="18" bind:value={von} />
				{/snippet}
			</Feld>
			<Feld id="g-bis" label="Alter bis" pflicht fehler={gFehler.bis}>
				{#snippet children(a)}
					<input {...a} type="number" min="0" max="18" bind:value={bis} />
				{/snippet}
			</Feld>
		</div>
		{#if verwaltet}
			<label class="haken">
				<input type="checkbox" bind:checked={istMinis} />
				<span>Das sind die Minis (mit Dienstplan)</span>
			</label>
			{#if istMinis && andereMinis}
				<p class="leise">Bisher war das „{andereMinis.name}“. Es kann nur eine Gruppe sein.</p>
			{/if}
		{/if}
	</div>
</Bestaetigung>

<style>
	p {
		margin: 0;
		line-height: 1.5;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.ohne {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
	}
	.formular img {
		display: block;
		width: 100%;
		height: auto;
	}
	.zwei {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	.haken {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
	}
	.haken input {
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
</style>
