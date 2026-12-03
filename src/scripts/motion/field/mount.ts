// One glyph field behind the whole page: slow wandering sources, plus the pointer stirs it.
import { CYAN, Field, INDIGO } from './field';
import type { Colour } from './field';

const WALKERS = [
	{ a: 0.17, b: 0.12, phase: 0.4, colour: INDIGO },
	{ a: 0.12, b: 0.2, phase: 1.9, colour: CYAN },
	{ a: 0.22, b: 0.15, phase: 3.1, colour: INDIGO },
	{ a: 0.1, b: 0.23, phase: 4.6, colour: CYAN },
];
const scaled = (c: Colour, k: number): Colour => [c[0] * k, c[1] * k, c[2] * k];

export function mountField(): ((dt: number, time: number) => void) | null {
	const canvas = document.createElement('canvas');
	canvas.className = 'field';
	canvas.setAttribute('aria-hidden', 'true');
	const field = Field.start(canvas);
	if (!field) return null;
	document.body.prepend(canvas);
	field.gain = 0.9;
	field.glow = 0.35;
	const root = document.documentElement;
	const theme = () => { field.paper = root.dataset.theme === 'light' ? 1 : 0; };
	new MutationObserver(theme).observe(root, { attributeFilter: ['data-theme'] });
	theme();

	let width = 0, height = 0, lost = false, slow = 0;
	const resize = () => {
		width = innerWidth;
		height = innerHeight;
		field.resize(width, height, 1);
	};
	addEventListener('resize', resize);
	document.fonts.load("16px 'IBM Plex Mono'").then(resize);

	let last: [number, number] | null = null;
	addEventListener('pointermove', (e) => {
		const u = e.clientX / innerWidth, v = 1 - e.clientY / innerHeight;
		if (last) {
			const dx = u - last[0], dy = v - last[1];
			const amount = Math.min(0.1, 0.03 + Math.hypot(dx, dy) * 0.9);
			field.splat(u, v, dx * 5200, dy * 5200, scaled(CYAN, amount), 0.0018);
		}
		last = [u, v];
	});
	document.documentElement.addEventListener('pointerleave', () => { last = null; });
	canvas.addEventListener('webglcontextlost', () => { canvas.remove(); lost = true; });

	// scrolling drags the field along
	let scrolled = scrollY;
	return (dt, time) => {
		if (lost || !width) return;
		field.driftY = Math.max(-1.4, Math.min(1.4, ((scrollY - scrolled) / Math.max(dt, 0.001) / height) * 0.4));
		scrolled = scrollY;
		for (const w of WALKERS) {
			const ax = time * w.a + w.phase, ay = time * w.b + w.phase * 2.1;
			field.splat(0.5 + 0.46 * Math.sin(ax), 0.5 + 0.44 * Math.sin(ay), Math.cos(ax) * 120, Math.cos(ay) * 120, scaled(w.colour, 0.035 * Math.min(dt * 60, 2)), 0.0026);
		}
		field.frame(dt, time);
		// slower than 38 fps for a while: spend less on it
		slow = dt > 1 / 38 ? slow + 1 : Math.max(0, slow - 1);
		if (slow > 90 && field.iterations > 4) {
			field.iterations = 4;
			slow = 0;
			width = 0;
			resize();
		}
	};
}
