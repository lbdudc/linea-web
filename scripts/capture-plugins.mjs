// The pages the plugins add to LINEA, captured into public/plugin-demo/ (a static, clickable copy for the landing).
// Needs a dev stack with the plugins on (GIT_HOSTS=local,gitlab, PLUGINS_DIR, the three LINEA_PLUGINS), flamapy on :8000, the client,
// and a simple SPL with annotated code in src/platform/code/src/main.js:
//   APP=http://localhost:9000 LINE=OnlineStore PLAYWRIGHT=<path to playwright-core/index.mjs> node scripts/capture-plugins.mjs
// The agents' service is not needed: its pages are answered with the sample data below.
import { snapshot, stylesNow, writeDemo } from './capture-lib.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const APP = process.env.APP ?? 'http://localhost:9000';
const LINE = process.env.LINE ?? 'OnlineStore';

const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const where = (kind, id, name) => ({ kind, id, name, line: { id: 'l1', name: 'FieldService' } });
const issue = (number, title, handler, stage, w, h) => ({ number, title, handler, openedBy: handler, stage, where: w, updatedAt: ago(h), createdAt: ago(h + 30), webUrl: '#', labels: [] });
const L = where('line', 'l1', 'FieldService'), N = where('product', 'p1', 'NorthRegion'), So = where('product', 'p2', 'SouthRegion'), C = where('product', 'p3', 'Coastal');
const issues = [
	issue(18, 'Offline maps from NorthRegion belong in the line', 'harvester', 'waiting', L, 2),
	issue(7, 'SouthRegion: the map viewer update does not apply', 'product-updater', 'waiting', So, 5),
	issue(16, 'Add export to CSV in the data browser', 'spl-evolver', 'waiting', L, 9),
	issue(15, 'Cache map tiles', 'spl-evolver', 'working', L, 1),
	issue(4, 'Coastal needs tide layers', 'product-evolver', 'review', C, 20),
	issue(12, 'Remember the signed-in user', 'harvester', 'queued', L, 26),
	issue(3, 'NorthRegion: larger map labels', 'product-evolver', 'queued', N, 30),
];
const run = (i, agentType, status, h, { productId, input = {}, result = {} } = {}) => ({ _id: `r${i}`, agentType, status, createdAt: ago(h), finishedAt: ago(h - 0.1), trigger: { kind: 'merge' }, scope: { lineId: 'l1', ...(productId ? { productId } : {}) }, input, result, steps: [] });
const runs = [
	run(1, 'harvester', 'done', 2, { productId: 'p1', input: { mrNumber: 31, mrTitle: 'Offline maps' }, result: { issue: { number: 18 } } }),
	run(2, 'product-updater', 'done', 5, { input: { mrNumber: 40, mrTitle: 'Map viewer 2.0' }, result: { clean: ['NorthRegion', 'Coastal'], broken: ['SouthRegion'] } }),
	run(3, 'spl-evolver', 'done', 9, { input: { mode: 'plan', issueNumber: 16, issueTitle: 'Add export to CSV' } }),
	run(4, 'spl-evolver', 'running', 1, { input: { mode: 'implement', issueNumber: 15, issueTitle: 'Cache map tiles' } }),
	run(5, 'product-evolver', 'done', 20, { productId: 'p3', input: { mode: 'implement', issueNumber: 4, issueTitle: 'Tide layers' }, result: { mergeRequest: { number: 5, webUrl: '#' } } }),
	run(6, 'harvester', 'done', 50, { productId: 'p2', input: { mrNumber: 12, mrTitle: 'Local branding' } }),
];
const names = [{ _id: 'p1', name: 'NorthRegion' }, { _id: 'p2', name: 'SouthRegion' }, { _id: 'p3', name: 'Coastal' }];
const answer = (path) =>
	path.endsWith('/agents/issues') ? { issues }
	: path.endsWith('/agents/runs') ? runs
	: path.endsWith('/agents/lines') ? [{ _id: 'l1', id: 'l1', name: 'FieldService' }]
	: path.endsWith('/agents/products/enrolled') ? names
	: path.endsWith('/agents/setup') ? { ready: true, missing: [] }
	: {};

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1387, height: 640 }, colorScheme: 'dark' });
await context.addInitScript(() => localStorage.setItem('linea.locale', 'en'));
const page = await context.newPage();
await page.route('**/api/plugins/agents-plugin/api/**', (r) => r.fulfill({ json: answer(new URL(r.request().url()).pathname) }));
await page.goto(`${APP}/login`);
await page.getByPlaceholder(/user/i).fill('dev');
await page.getByPlaceholder(/password/i).fill('devdevdev'); // the dev stack's account (apps/server/dev/up.sh)
await page.getByRole('button', { name: /sign in/i }).click();
await page.waitForURL((u) => !u.pathname.startsWith('/login'));
const lines = await page.evaluate(async () => (await fetch('/api/lines/enrolled', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).json());
const line = (Array.isArray(lines) ? lines : lines.items ?? lines.data).find((l) => l.name === LINE);

const views = [], sheets = new Set();
// only what the plugin draws: its element fills the page, LINEA around it is hidden (dialogs stay)
const SELECTORS = { analysis: '.fm-analysis-panel', code: '[data-test="spl-code-editor"]', agents: '.agents-shell' };
const isolate = (selector) => page.evaluate((selector) => {
	const target = document.querySelector(selector);
	const keep = (el) => el.matches('.p-dialog-mask, [role=dialog], style, script') || el.querySelector(':scope > [role=dialog]');
	const change = (el, css) => { el.dataset.was = el.getAttribute('style') ?? ''; el.style.cssText += css; };
	change(target, ';position:fixed;inset:0;width:100vw;max-width:none;height:100vh;max-height:none;margin:0;z-index:500;overflow:auto;background:var(--p-content-background)');
	for (let n = target; n && n !== document.body; n = n.parentElement) {
		// (a transform or a containment above would hold the fixed element inside it)
		if (n !== target) change(n, ';transform:none;contain:none;filter:none;container-type:normal');
		for (const sib of n.parentElement.children) if (sib !== n && !keep(sib)) change(sib, ';display:none');
	}
	dispatchEvent(new Event('resize'));
}, selector);
const restore = () => page.evaluate(() => {
	for (const el of document.querySelectorAll('[data-was]')) { el.setAttribute('style', el.dataset.was); delete el.dataset.was; }
	dispatchEvent(new Event('resize'));
});
const take = async (key) => {
	await page.mouse.move(0, 0);
	await isolate(SELECTORS[key.split(':')[0]]);
	await page.waitForTimeout(1500);
	if (process.env.PEEK) await page.screenshot({ path: `${process.env.PEEK}/${key.replace(/[: ]/g, '-')}.png` });
	const html = await snapshot(page);
	await restore();
	await page.waitForTimeout(700);
	views.push({ key, html });
	for (const t of await stylesNow(page)) sheets.add(t);
	console.log(key, html.length);
};
const go = async (path) => { await page.goto(APP + path); await page.waitForTimeout(4000); };
const press = async (target, ms = 1500) => { await target.first().click(); await page.waitForTimeout(ms); };
const text = (t) => page.getByText(t, { exact: true });

// feature model analysis
await go(`/lines/${line._id}`);
await press(text('Models'), 2500);
await press(page.getByText(/^Analysis$/).last(), 5000).catch(() => {});
await take('analysis');
for (const tab of ['Features', 'Relations']) {
	await press(page.getByRole('tab', { name: tab }).or(text(tab)).last(), 3000);
	await take(`analysis:${tab}`);
}
// code editor
await go(`/lines/${line._id}`);
await press(text('Code'), 2500);
for (const n of ['platform', 'code', 'src']) {
	if (await text('main.js').count()) break;
	await text(n).last().click();
	await page.waitForTimeout(700);
}
await press(text('main.js'), 2500);
if (await text('Derivation').count()) await press(page.locator('button:has-text("Result")'));
await take('code');
await press(page.getByRole('button', { name: 'Result' }), 2000);
await press(page.getByRole('button', { name: /Configuration/ }));
const dialog = page.getByRole('dialog');
// the saved selection is toggled, so 'Save' is live when captured
for (const f of ['Account', 'Maps', 'Payments']) await press(dialog.getByText(f, { exact: true }), 500);
await take('code:configuration');
await press(dialog.getByText('Payments', { exact: true }), 500);
await dialog.getByRole('button', { name: /Save configuration/ }).click().catch(() => {});
await page.waitForTimeout(1500);
if (await dialog.count()) await press(dialog.getByText('Close', { exact: true }), 500);
await press(page.locator('button:has(.pi-play)'), 7000); // long enough for the 'saved' notice to go
await take('code:result');
// AI agents
await go('/agents');
await take('agents');
for (const [id, name] of [['harvester', 'Harvester'], ['product-updater', 'Product updater'], ['spl-evolver', 'SPL evolver'], ['product-evolver', 'Product evolver']]) {
	await go(`/agents/${id}`);
	await take(`agents:${name}`);
}

const agentLinks = { Overview: 'agents', Harvester: 'agents:Harvester', 'Product updater': 'agents:Product updater', 'SPL evolver': 'agents:SPL evolver', 'Product evolver': 'agents:Product evolver' };
const analysisLinks = { 'Model Information': 'analysis', Features: 'analysis:Features', Relations: 'analysis:Relations', Code: 'code' };
await writeDemo({
	out: new URL('../public/plugin-demo/', import.meta.url), app: APP, page, context, browser, views, sheets,
	data: {
		START: 'analysis',
		LINKS: {
			'*': { Agents: 'agents' },
			analysis: analysisLinks, 'analysis:Features': analysisLinks, 'analysis:Relations': analysisLinks,
			code: { Result: 'code:result', Configuration: 'code:configuration', Models: 'analysis' },
			'code:result': { Result: 'code', Configuration: 'code:configuration', Models: 'analysis' },
			'code:configuration': { Close: 'code:result', 'Discard and close': 'code:result', 'Save configuration': 'code:result' },
			...Object.fromEntries(['agents', ...Object.values(agentLinks)].map((k) => [k, agentLinks])),
		},
	},
});
