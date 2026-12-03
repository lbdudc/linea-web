// Takes the real LINEA client's HTML and CSS, view by view, and writes public/app-demo/ (a static, clickable copy for the landing).
// Needs a running dev stack with demo data and the client:  APP=http://localhost:9000 PLAYWRIGHT=<path to playwright-core/index.mjs> node scripts/capture-app.mjs
import { snapshot, stylesNow, writeDemo } from './capture-lib.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const APP = process.env.APP ?? 'http://localhost:9000';
const OUT = new URL('../public/app-demo/', import.meta.url);
const MAIN_LINE = 'FieldService', MAIN_PRODUCT = 'NorthRegion';

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, colorScheme: 'dark' });
await context.addInitScript(() => localStorage.setItem('linea.locale', 'en'));
const page = await context.newPage();
await page.goto(`${APP}/login`);
await page.getByPlaceholder(/user/i).fill('dev');
await page.getByPlaceholder(/password/i).fill('devdevdev'); // the dev stack's account (apps/server/dev/up.sh)
await page.getByRole('button', { name: /sign in/i }).click();
await page.waitForURL((u) => !u.pathname.startsWith('/login'));

const api = (path) => page.evaluate(async (p) => (await fetch(`/api${p}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).json(), path);
const list = (r) => (Array.isArray(r) ? r : r.items ?? r.docs ?? r.data ?? []);
const lines = list(await api('/lines/enrolled'));
const products = list(await api('/products/enrolled'));
const nameOf = (x) => x.name ?? x.spec?.basicData?.name;

const views = [
	{ key: 'home', path: '/' }, { key: 'lines', path: '/lines' }, { key: 'products', path: '/products' }, { key: 'cicd', path: '/cicd' },
	{ key: 'modules', path: '/packages/modules' }, { key: 'metamodels', path: '/packages/metamodels' },
];
for (const l of lines) {
	const base = `/lines/${l._id}`;
	views.push({ key: `line:${nameOf(l)}`, path: base });
	if (nameOf(l) === MAIN_LINE)
		for (const tab of ['products', 'modules', 'models', 'history', 'cicd']) views.push({ key: `line:${MAIN_LINE}:${tab}`, path: `${base}?tab=${tab}` });
}
for (const p of products) {
	const base = `/products/${p._id}`;
	views.push({ key: `product:${nameOf(p)}`, path: base });
	if (nameOf(p) === MAIN_PRODUCT)
		for (const tab of ['models', 'history', 'cicd']) views.push({ key: `product:${MAIN_PRODUCT}:${tab}`, path: `${base}?tab=${tab}` });
}

const sheets = new Set();
for (const v of views) {
	await page.goto(APP + v.path);
	await page.waitForTimeout(4500);
	v.html = await snapshot(page);
	for (const t of await stylesNow(page)) sheets.add(t);
	console.log(v.key, v.html.length);
}

await writeDemo({
	out: OUT, app: APP, page, context, browser, views, sheets,
	data: { ROUTES: Object.fromEntries(views.map((v) => [v.path, v.key])), LINES: lines.map(nameOf), PRODUCTS: products.map(nameOf) },
});
