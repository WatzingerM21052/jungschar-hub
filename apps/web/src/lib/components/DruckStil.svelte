<!--
	Druck-Regeln für Seiten mit eigener Druckvorlage (Lagerprogramm, Lager-
	Organisation): Ist ein Element `.druck` auf der Seite, druckt nur dieses,
	schwarz auf weiß. Am Bildschirm wirkt die Komponente nicht.
-->
<style>
	@media print {
		:global(body:has(.druck) *:not(:has(.druck)):not(.druck):not(.druck *)) {
			display: none !important;
		}
		:global(body:has(.druck) *:has(.druck)) {
			display: block !important;
			position: static !important;
			margin: 0 !important;
			padding: 0 !important;
			min-height: 0 !important;
			max-width: none !important;
			background: none !important;
			box-shadow: none !important;
		}
		:global(.druck),
		:global(.druck *) {
			color-scheme: light;
			color: #000 !important;
			background: #fff !important;
		}
	}
</style>
