// A diagram is a timeline of `length` beats that the reader's scroll plays, forwards and back. Nothing loops.
// In the plain page nothing runs and the diagram stays complete.
export const span = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
export const state = (el: Element, value: 'idle' | 'active' | 'done') => {
	if (el.getAttribute('data-state') !== value) el.setAttribute('data-state', value);
};
export const phase = (el: Element, t: number, from: number, to: number) => state(el, t < from ? 'idle' : t < to ? 'active' : 'done');

/** moves the dot along the path, and draws the path behind it when it is a solid one */
const lengths = new WeakMap<SVGPathElement, number>();
export function travel(path: SVGPathElement, dot: SVGElement | null, k: number, draw = true) {
	let length = lengths.get(path);
	if (length === undefined) lengths.set(path, (length = path.getTotalLength()));
	if (draw) {
		path.style.strokeDasharray = `${length}`;
		path.style.strokeDashoffset = `${length * (1 - k)}`;
		path.style.visibility = k > 0 ? '' : 'hidden';
	}
	if (!dot) return;
	const at = path.getPointAtLength(length * k);
	dot.setAttribute('transform', `translate(${at.x} ${at.y})`);
	dot.style.opacity = k > 0 && k < 1 ? '1' : '0';
}

export function scrub(svg: Element, length: number, frame: (t: number) => void) {
	const root = document.documentElement;
	if (!root.classList.contains('motion')) return;
	const section = svg.closest('section')!;
	const progress = () => {
		const box = section.getBoundingClientRect();
		// pinned: the extra height of the section is the timeline
		const room = box.height - (innerHeight - 64);
		if (room > innerHeight / 2) return (64 - box.top) / room;
		// otherwise: while the drawing travels up the screen
		const own = svg.parentElement!.getBoundingClientRect();
		return (innerHeight - own.top) / (own.height + innerHeight * 0.15);
	};
	let shown = -1, request = 0;
	const tick = () => {
		request = 0;
		if (!root.classList.contains('motion')) return frame(length - 0.01);
		const near = section.getBoundingClientRect();
		// far from the screen: nothing to draw (but settle on the right end once)
		if (shown >= 0 && (near.top > innerHeight * 1.5 || near.bottom < -innerHeight * 0.5) && (shown === 0 || shown === 1)) return;
		// complete a little before the section lets go
		const goal = Math.min(1, Math.max(0, progress() / 0.88));
		const before = shown;
		shown = shown < 0 || Math.abs(goal - shown) < 0.002 ? goal : shown + (goal - shown) * 0.2;
		if (shown !== before) frame(shown * (length - 0.01));
		if (shown !== goal) wake();
	};
	const wake = () => { request ||= requestAnimationFrame(tick); };
	addEventListener('scroll', wake, { passive: true });
	addEventListener('resize', () => { shown = -1; wake(); });
	wake();
}
