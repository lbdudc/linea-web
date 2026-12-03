// The detail dialog of the `linea` window (packages/cli/src/core/detail.ts), in the browser: a thing with tabs, lines that open
// an item, and the actions of that item. Everything in it is sample data; nothing is sent anywhere.
export type Kind = 'spl' | 'product' | 'module' | 'metamodel';

type Tone = '' | 'ok' | 'warn' | 'bad' | 'm';
type Row = [label: string, value: string, tone?: Tone];
interface Action { label: string; done: string; state?: string }
interface Item { id: string; title: string; note: string; tone: Tone; rows: Row[]; lines?: string[]; actions?: Action[] }
interface Tab { label: string; rows?: Row[]; items?: Item[]; lines?: string[] }

const issue = (n: number, title: string, author: string): Item => ({
	id: `#${n}`, title, note: 'opened', tone: 'ok',
	rows: [['state', 'opened', 'ok'], ['author', author], ['labels', 'bug']],
	actions: [{ label: 'Comment', done: `Commented on #${n}.` }, { label: 'Close', done: `Closed #${n}.`, state: 'closed' }],
});
const request = (n: number, title: string, from: string, pipeline: string, conflicts = false): Item => ({
	id: `!${n}`, title, note: conflicts ? 'conflicts' : pipeline, tone: conflicts ? 'bad' : pipeline === 'success' ? 'ok' : 'warn',
	rows: [['state', 'opened', 'ok'], ['branches', `${from} → main`], ['author', 'LINEA'], ['pipeline', pipeline, pipeline === 'success' ? 'ok' : 'warn'], ...(conflicts ? [['conflicts', 'yes: solve them on the host', 'bad'] as Row] : [])],
	lines: ['--- src/main.js', '+++ src/main.js', "-app.use(SignIn)", "+app.use(SignIn, { remember: true })"],
	actions: [{ label: 'Approve', done: `Approved !${n}.` }, ...(conflicts ? [] : [{ label: 'Merge', done: `Merged !${n}.`, state: 'merged' }]), { label: 'Comment', done: `Commented on !${n}.` }],
});
const run = (id: string, status: string, ref: string, when: string): Item => ({
	id, title: ref, note: `${status} · ${when}`, tone: status === 'success' ? 'ok' : status === 'failed' ? 'bad' : 'warn',
	rows: [['pipeline', status, status === 'success' ? 'ok' : 'bad'], ['ref', ref], ['started', when], ['jobs', `build success · test ${status}`]],
	actions: [{ label: 'Retry', done: 'Pipeline restarted.', state: 'running' }],
});
const server = (name: string): Tab[] => [
	{ label: 'Issues', items: [issue(14, 'Map does not load on small screens', 'ana'), issue(11, 'Export misses the last row', 'marco')] },
	{ label: 'Merge requests', items: [request(32, `Generation 1.4.0 of ${name}`, 'bigbang', 'success'), request(29, 'Remember the signed-in user', 'login-remember', 'running'), request(27, `Generation 1.3.0 of ${name}`, 'bigbang', 'success', true)] },
	{ label: 'CI/CD', items: [run('#881', 'success', 'main', '2 h ago'), run('#874', 'failed', 'bigbang', 'yesterday'), run('#860', 'success', 'main', '3 days ago')] },
];
const syncs: Tab = { label: 'Syncs', items: [
	{ id: 'v1.4.0', title: 'scheduled', note: 'success · 2 h ago', tone: 'ok', rows: [['status', 'success', 'ok'], ['how', 'schedule · merge request'], ['files', '12']] },
	{ id: 'v1.3.0', title: 'manual', note: 'conflicts · 6 days ago', tone: 'warn', rows: [['status', 'conflicts', 'warn'], ['how', 'manual · merge request'], ['files', '31']] },
] };

function view(kind: Kind, name: string): { title: string; command: string; tabs: Tab[] } {
	if (kind === 'spl')
		return { title: `SPL ${name}`, command: `spl show ${name}`, tabs: [
			{ label: 'Overview', rows: [['made of', 'modules and metamodels'], ['folder', `~/my/${name}`], ['products', 'north, south, coastal'], ['LINEA', 'up to date', 'ok']] },
			{ label: 'Products', items: ['north', 'south', 'coastal'].map((p, i) => ({ id: p, title: `v1.${4 - i}.0`, note: `${6 - i} features`, tone: 'm' as Tone, rows: [['SPL', name], ['version', `v1.${4 - i}.0`], ['features', `${6 - i}`]] as Row[] })) },
			{ label: 'Modules', lines: [`■ ${name}`, '├─ ● auth v0.1.0', '│  └─ ○ common v1.1.0', '├─ ● maps v0.1.0', '└─ ○ featuremodel v1.1.6'] },
			{ label: 'Feature model', lines: ['features', '■ FieldService', '├─ ● Auth', '├─ ○ Maps', '└─ ○ Reports'] },
			...server(name), syncs,
		] };
	if (kind === 'product')
		return { title: `product ${name}`, command: `product show ${name}`, tabs: [
			{ label: 'Overview', rows: [['version', 'v1.4.0'], ['folder', `~/my/…/${name}`], ['languages', 'en'], ['features', 'Auth, Maps'], ['LINEA', 'up to date', 'ok']] },
			{ label: 'Models', rows: [['featureselection', 'ok', 'ok']] },
			...server(name), syncs,
		] };
	return { title: `${kind} ${name}`, command: `${kind} show ${name}`, tabs: [
		{ label: 'Overview', rows: [['version', 'v0.1.0'], ['folder', `~/my/${kind}s/${name}`], ['needs', 'nothing', 'm']] },
		...server(name).slice(0, 2),
	] };
}

const el = (tag: string, cls = '', text = '') => {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (text) e.textContent = text;
	return e;
};
const button = (cls: string, text: string, press: () => void) => {
	const b = el('button', cls, text) as HTMLButtonElement;
	b.type = 'button';
	b.addEventListener('click', press);
	return b;
};

/** Opens the page of a thing over the terminal window `root`. */
export function openDetail(root: HTMLElement, kind: Kind, name: string) {
	root.querySelector('.clid__detail')?.remove();
	const back = document.activeElement as HTMLElement | null;
	const data = view(kind, name);
	let tab = 0, item: Item | undefined, said = '';
	const box = el('div', 'clid__detail');
	box.setAttribute('role', 'dialog');
	box.setAttribute('aria-label', data.title);
	box.tabIndex = -1;
	const close = () => { box.remove(); back?.focus({ preventScroll: true }); };

	const rows = (list: Row[]) => {
		const dl = el('dl');
		for (const [k, v, tone] of list) dl.append(el('dt', 'm', k), el('dd', tone ?? '', v));
		return dl;
	};
	const lines = (list: string[]) => el('pre', '', list.join('\n'));

	const draw = () => {
		const head = el('div', 'clid__dhead');
		head.append(el('b', 'clid__brand', item ? `${item.id} · ${item.title}` : data.title), el('span', 'f', item ? '' : `❯ ${data.command}`), el('span', 'f', 'sample data'));
		if (item) head.append(button('clid__btn', '← Back', () => { item = undefined; said = ''; draw(); }));
		head.append(button('clid__btn', 'Close (Esc)', close));
		const bar = el('div', 'clid__dtabs');
		data.tabs.forEach((t, i) => {
			const b = button('', t.items ? `${t.label} ${t.items.length}` : t.label, () => { tab = i; item = undefined; said = ''; draw(); });
			b.setAttribute('aria-pressed', String(i === tab));
			bar.append(b);
		});
		const body = el('div', 'clid__dbody');
		const t = data.tabs[tab];
		if (item) {
			body.append(rows(item.rows));
			if (item.lines) body.append(lines(item.lines));
		} else {
			if (t.rows) body.append(rows(t.rows));
			if (t.lines) body.append(lines(t.lines));
			for (const it of t.items ?? []) {
				const b = button('clid__line', '', () => { item = it; said = ''; draw(); box.focus({ preventScroll: true }); });
				b.append(el('code', '', it.id), el('span', '', it.title), el('span', it.tone, it.note));
				body.append(b);
			}
		}
		const foot = el('div', 'clid__dfoot');
		for (const a of item?.actions ?? []) {
			foot.append(button('clid__btn', a.label, () => {
				said = `✓ ${a.done}`;
				// what the action changes is seen in the item
				if (a.state) {
					item!.rows[0][1] = a.state;
					item!.note = a.state;
					item!.actions = item!.actions!.filter((x) => !x.state);
				}
				draw();
				box.focus({ preventScroll: true });
			}));
		}
		foot.append(el('span', said ? 'ok' : 'f', said || (item ? '' : t.items ? 'Click a line to open it' : '')));
		box.replaceChildren(head, bar, body, foot);
	};

	box.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape') return;
		e.preventDefault();
		if (item) { item = undefined; said = ''; draw(); box.focus({ preventScroll: true }); } else close();
	});
	draw();
	root.append(box);
	box.focus({ preventScroll: true });
}
