/*
 * Schwebender Scrollstrich (Design-Audit, H-SCR-01): Der Balken des Browsers
 * nimmt der Seite rechts 6 px weg, dort endeten Himmel, Kopfleiste und Kulisse
 * vor einem hellen Streifen. Darum blendet `tokens.css` ihn aus, solange
 * `data-scroll-strich` am <html> steht, und dieses Modul legt einen eigenen
 * schmalen Strich über den Inhalt: einen für die Seite, einen (je Richtung)
 * für die Fläche, über der die Maus steht oder in der gerade gescrollt wird.
 *
 * Gescrollt wird weiter ganz normal vom Browser (Rad, Tasten, Finger,
 * Bildschirmleser); der Strich zeigt nur die Lage und lässt sich mit der Maus
 * ziehen. Flächen mit `scrollbar-width: none` (Reiter, Chips) bleiben ohne.
 * Bei erzwungenen Farben bleibt der Balken des Browsers. In Browsern ohne
 * `::-webkit-scrollbar` (Firefox) behalten innere Flächen ihren schmalen.
 */

type Achse = 'y' | 'x';

const MIN_LAENGE = 36;
const RUHE_MS = 1200;

/** Länge und Lage des Strichs; `null`, wenn es nichts zu scrollen gibt. */
export function strichMasse(
	sichtbar: number,
	gesamt: number,
	stand: number,
	spur: number
): { laenge: number; lage: number } | null {
	const weg = gesamt - sichtbar;
	if (weg <= 1 || spur < MIN_LAENGE + 12) return null;
	const laenge = Math.max(MIN_LAENGE, (spur * sichtbar) / gesamt);
	const anteil = Math.min(1, Math.max(0, stand / weg));
	return { laenge, lage: anteil * (spur - laenge) };
}

const wurzel = () => document.scrollingElement ?? document.documentElement;

function scrollbar(el: Element, achse: Achse): boolean {
	const weg = achse === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
	if (weg <= 1) return false;
	const stil = getComputedStyle(el);
	const ueber = achse === 'y' ? stil.overflowY : stil.overflowX;
	return (ueber === 'auto' || ueber === 'scroll') && stil.scrollbarWidth !== 'none';
}

/** Nächste scrollbare Fläche ab `el` nach oben, ohne die Seite selbst. */
function flaecheVon(el: Element | null): Element | null {
	for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement)
		if (scrollbar(e, 'y') || scrollbar(e, 'x')) return e;
	return null;
}

class Strich {
	readonly el = document.createElement('div');
	ziel: Element | null = null;
	#ruhe: ReturnType<typeof setTimeout> | undefined;
	#zieht = false;
	#spur = 0;
	#laenge = 0;

	constructor(
		readonly achse: Achse,
		readonly seite: boolean
	) {
		this.el.className = `scroll-strich ${achse}${seite ? ' seite' : ''}`;
		this.el.setAttribute('aria-hidden', 'true');
		this.el.hidden = true;
		this.el.addEventListener('pointerdown', this.#ziehen);
	}

	/** Kurz deutlich zeigen, danach wieder leise. */
	wecken() {
		this.el.classList.add('wach');
		clearTimeout(this.#ruhe);
		this.#ruhe = setTimeout(() => {
			if (!this.#zieht) this.el.classList.remove('wach');
		}, RUHE_MS);
	}

	zeichnen() {
		const z = this.ziel;
		if (this.#zieht && !z?.isConnected) this.#zieht = false;
		if (!z?.isConnected || (!this.seite && !scrollbar(z, this.achse))) return this.weg();
		const y = this.achse === 'y';
		const r = this.seite ? this.#seitenRahmen() : this.#innenRahmen(z);
		if (!r) return this.weg();
		this.#spur = (y ? r.unten - r.oben : r.rechts - r.links) - 6;
		const m = strichMasse(
			y ? z.clientHeight : z.clientWidth,
			y ? z.scrollHeight : z.scrollWidth,
			y ? z.scrollTop : z.scrollLeft,
			this.#spur
		);
		if (!m) return this.weg();
		this.#laenge = m.laenge;

		// Ein modaler Dialog macht alles außerhalb untätig: Der Strich zieht mit hinein.
		const halter = z.closest('dialog, [popover]') ?? document.body;
		if (this.el.parentElement !== halter) halter.append(this.el);
		this.el.hidden = false;
		const stil = this.el.style;
		stil.setProperty('--strich-farbe', getComputedStyle(z).getPropertyValue('--scroll-daumen'));
		stil[y ? 'height' : 'width'] = `${m.laenge}px`;
		// `fixed` zählt in verschobenen Dialogen ab dem Dialog: messen statt annehmen.
		stil.translate = '0 0';
		const null0 = this.el.getBoundingClientRect();
		const links = y ? r.rechts - null0.width : r.links + 3 + m.lage;
		const oben = y ? r.oben + 3 + m.lage : r.unten - null0.height;
		stil.translate = `${links - null0.left}px ${oben - null0.top}px`;
	}

	weg() {
		if (!this.el.hidden) this.el.hidden = true;
	}

	ende() {
		clearTimeout(this.#ruhe);
		this.el.remove();
	}

	/** Zwischen Kopfleiste und unterer Leiste, damit der Strich nie auf ihnen liegt. */
	#seitenRahmen() {
		if (document.querySelector('dialog:modal')) return null;
		if (getComputedStyle(document.documentElement).overflowY === 'hidden') return null;
		if (getComputedStyle(document.body).overflowY === 'hidden') return null;
		let oben = 0;
		let unten = window.innerHeight;
		for (const k of document.querySelectorAll('[data-kopfleiste]')) {
			const r = k.getBoundingClientRect();
			if (r.height) oben = Math.max(oben, r.bottom);
		}
		for (const n of document.querySelectorAll('[data-untere-leiste]')) {
			const r = n.getBoundingClientRect();
			if (r.height && r.top > unten / 2) unten = Math.min(unten, r.top);
		}
		return { oben, unten, links: 0, rechts: document.documentElement.clientWidth };
	}

	#innenRahmen(z: Element) {
		const r = z.getBoundingClientRect();
		const links = r.left + z.clientLeft;
		const oben = r.top + z.clientTop;
		const rahmen = {
			oben: Math.max(0, oben),
			unten: Math.min(window.innerHeight, oben + z.clientHeight),
			links: Math.max(0, links),
			rechts: Math.min(window.innerWidth, links + z.clientWidth)
		};
		return rahmen.unten > rahmen.oben && rahmen.rechts > rahmen.links ? rahmen : null;
	}

	#ziehen = (e: PointerEvent) => {
		const z = this.ziel;
		if (e.button !== 0 || !z) return;
		e.preventDefault();
		const y = this.achse === 'y';
		const start = y ? e.clientY : e.clientX;
		const stand = y ? z.scrollTop : z.scrollLeft;
		const weg = y ? z.scrollHeight - z.clientHeight : z.scrollWidth - z.clientWidth;
		const jePixel = weg / Math.max(1, this.#spur - this.#laenge);
		this.#zieht = true;
		this.el.classList.add('zieht');
		this.el.setPointerCapture(e.pointerId);
		const bewegt = (b: PointerEvent) => {
			const neu = stand + ((y ? b.clientY : b.clientX) - start) * jePixel;
			z.scrollTo({ [y ? 'top' : 'left']: neu, behavior: 'instant' });
		};
		const los = () => {
			this.#zieht = false;
			this.el.classList.remove('zieht');
			this.wecken();
			this.el.removeEventListener('pointermove', bewegt);
			this.el.removeEventListener('lostpointercapture', los);
		};
		this.el.addEventListener('pointermove', bewegt);
		this.el.addEventListener('lostpointercapture', los);
	};

	get zieht() {
		return this.#zieht;
	}
}

/** Startet den Strich für die ganze App; gibt das Aufräumen zurück. */
export function scrollStrichStarten(): () => void {
	if (matchMedia('(forced-colors: active)').matches) return () => {};
	const html = document.documentElement;
	html.dataset.scrollStrich = '';
	const mitInnen = CSS.supports('selector(::-webkit-scrollbar)');

	const seite = new Strich('y', true);
	const innen = [new Strich('y', false), new Strich('x', false)];
	const alle = [seite, ...innen];

	let bild = 0;
	const planen = () => {
		bild ||= requestAnimationFrame(() => {
			bild = 0;
			seite.ziel = wurzel();
			for (const s of alle) s.zeichnen();
		});
	};
	const waehlen = (z: Element | null) => {
		if (!mitInnen || innen.some((s) => s.zieht)) return;
		for (const s of innen) s.ziel = z;
	};

	const gescrollt = (e: Event) => {
		const z = e.target;
		if (z === document) seite.wecken();
		else if (z instanceof Element && (scrollbar(z, 'y') || scrollbar(z, 'x'))) {
			waehlen(z);
			for (const s of innen) if (s.ziel === z) s.wecken();
		}
		planen();
	};
	const drueber = (e: PointerEvent) => {
		const el = e.target;
		// Über dem Strich selbst bleibt die Fläche gewählt.
		if (!(el instanceof Element) || el.closest('.scroll-strich')) return;
		if (e.pointerType === 'mouse') waehlen(flaecheVon(el));
		planen();
	};

	document.addEventListener('scroll', gescrollt, { capture: true, passive: true });
	document.addEventListener('pointerover', drueber, { passive: true });
	document.addEventListener('toggle', planen, true);
	document.addEventListener('close', planen, true);
	window.addEventListener('resize', planen);
	const groesse = new ResizeObserver(planen);
	groesse.observe(html);
	groesse.observe(document.body);
	planen();

	return () => {
		cancelAnimationFrame(bild);
		groesse.disconnect();
		window.removeEventListener('resize', planen);
		document.removeEventListener('close', planen, true);
		document.removeEventListener('toggle', planen, true);
		document.removeEventListener('pointerover', drueber);
		document.removeEventListener('scroll', gescrollt, { capture: true });
		for (const s of alle) s.ende();
		delete html.dataset.scrollStrich;
	};
}
