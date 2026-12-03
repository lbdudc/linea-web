// One animation loop for the landing. Everything here is extra: without `html.motion`
// (reduced motion, no JavaScript, or a failure below) the plain page is complete.
import { mountField } from './field/mount';

declare global {
	interface Window { motionWatchdog?: number }
}

const root = document.documentElement;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

function start() {
	const sections = [...document.querySelectorAll<HTMLElement>('main > section.sec')];
	const field = mountField();
	const written = new Map<HTMLElement, string>();
	let tops: number[] = [];
	const measure = () => { tops = sections.map((s) => s.getBoundingClientRect().top + scrollY); };
	new ResizeObserver(measure).observe(document.body);
	measure();
	let y = scrollY, before = 0;

	const frame = (now: number) => {
		if (!root.classList.contains('motion')) return;
		try {
			const dt = Math.min((now - (before || now)) / 1000, 0.1);
			before = now;
			y += (scrollY - y) * (1 - Math.exp(-9 * dt));
			// 0 while a section is below the screen, 1 once most of it is in
			sections.forEach((s, i) => {
				const p = clamp((innerHeight - (tops[i] - y)) / (innerHeight * 0.75)).toFixed(3);
				if (written.get(s) !== p) {
					s.style.setProperty('--in', p);
					written.set(s, p);
				}
			});
			field?.(dt, now / 1000);
			requestAnimationFrame(frame);
		} catch (error) {
			console.error(error);
			fallback();
		}
	};
	requestAnimationFrame(frame);

	// cards light up under the pointer
	document.querySelectorAll<HTMLElement>('.cfg, .bf, .dgwrap, .points li, .lt__tabs button, .lt__dia').forEach((card) => {
		card.classList.add('glow');
		card.addEventListener('pointermove', (e) => {
			const box = card.getBoundingClientRect();
			card.style.setProperty('--mx', `${((e.clientX - box.left) / box.width) * 100}%`);
			card.style.setProperty('--my', `${((e.clientY - box.top) / box.height) * 100}%`);
		});
	});
}

function fallback() {
	root.classList.remove('motion');
	document.querySelectorAll('canvas.field').forEach((c) => c.remove());
}

clearTimeout(window.motionWatchdog);
if (root.classList.contains('motion')) {
	try {
		start();
	} catch (error) {
		console.error(error);
		fallback();
	}
}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) fallback(); });
