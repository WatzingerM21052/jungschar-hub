<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import type { Anmeldung } from '#lib/demo/anmeldungen.ts';
	import DruckBlatt from './DruckBlatt.svelte';

	/*
	 * Teilnehmerliste (H8 Runde 2): zum Abhaken unterwegs. Mit Absicht ohne
	 * Allergien, Ernährung und Telefonnummern, die stehen auf dem Notfallblatt.
	 * Gedruckt werden immer alle, egal was am Bildschirm gefiltert ist.
	 */
	let {
		aktion: a,
		liste,
		namen,
		gruppe,
		bunt
	}: {
		aktion: AktionDetail;
		liste: readonly Anmeldung[];
		namen: ReadonlyMap<string, string>;
		gruppe: (g: string) => string;
		bunt: boolean;
	} = $props();
	const name = (k: Anmeldung) => namen.get(k.id) ?? k.vorname;
	const fix = $derived(
		liste
			.filter((k) => k.status === 'angemeldet')
			.sort((x, y) => name(x).localeCompare(name(y), 'de'))
	);
	// Die Warteliste bleibt in der Reihenfolge der Anmeldung: So rückt man nach.
	const wartend = $derived(liste.filter((k) => k.status === 'warteliste'));
</script>

<DruckBlatt art="Teilnehmerliste" {bunt}>
	<h1>{a.titel}</h1>
	<p class="unter">{zeitraumText(a)} · {fix.length} von {a.plaetze} Plätzen</p>
	<table>
		<thead>
			<tr>
				<th class="nr">Nr.</th><th class="n">Name</th><th class="g">Gruppe</th><th class="k">Da</th
				><th class="k">Bezahlt</th><th class="k">Zurück</th><th>Notiz</th>
			</tr>
		</thead>
		<tbody>
			{#each fix as k, i (k.id)}
				<tr>
					<td class="nr">{i + 1}</td><td class="n">{name(k)}</td><td>{gruppe(k.gruppe)}</td>
					<td><i></i></td><td><i></i></td><td><i></i></td><td></td>
				</tr>
			{/each}
		</tbody>
	</table>
	{#if !fix.length}<p class="unter">Noch niemand angemeldet.</p>{/if}
	{#if wartend.length}<p class="warten">
			<b>Warteliste, der Reihe nach:</b>
			{wartend.map(name).join(', ')}
		</p>{/if}
	<div class="wer">
		<span>Verantwortlich:</span><span>Telefon unterwegs:</span>
	</div>
	<p class="hinweis">
		Allergien und Notfallnummern stehen nicht auf dieser Liste. Dafür gibt es das Notfallblatt der
		Gruppe.
	</p>
</DruckBlatt>

<style>
	h1 {
		margin-top: 6mm !important;
		font-size: 28pt !important;
	}
	.unter {
		margin-top: 1mm !important;
		font-size: 12pt;
	}
	table {
		width: 100%;
		margin-top: 5mm;
		border-collapse: collapse;
		table-layout: fixed;
		font-size: 11pt;
	}
	thead {
		display: table-header-group;
	}
	tr {
		break-inside: avoid;
	}
	th {
		width: 17mm;
		padding-bottom: 2mm;
		border-bottom: 0.4mm solid var(--tinte);
		font-size: 10pt;
		text-align: left;
		color: var(--ton);
	}
	th:last-child {
		width: auto;
	}
	td {
		height: 8.6mm;
		padding: 0;
		border-bottom: 0.25mm solid var(--haarlinie);
	}
	th.nr {
		width: 9mm;
	}
	td.nr {
		padding-right: 3mm;
		font-size: 10pt;
		text-align: right;
	}
	th.n {
		width: 42mm;
	}
	td.n {
		font-size: 12pt;
		font-weight: 700;
	}
	th.g {
		width: 34mm;
	}
	th.k {
		text-align: center;
	}
	td i {
		display: block;
		box-sizing: border-box;
		width: 4.6mm;
		height: 4.6mm;
		margin: 0 auto;
		border: 0.4mm solid var(--tinte);
		border-radius: 0.8mm;
	}
	.warten {
		margin-top: 5mm !important;
	}
	.wer {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 9mm;
		margin-top: 8mm;
		break-inside: avoid;
	}
	.wer span {
		height: 13mm;
		border-bottom: 0.3mm solid var(--tinte);
	}
	.hinweis {
		margin-top: 5mm !important;
		font-size: 10.5pt;
	}
</style>
