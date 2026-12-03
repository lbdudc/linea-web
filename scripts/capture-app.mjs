// Takes the real LINEA client's HTML and CSS, view by view, and writes public/app-demo/ (a static, clickable copy for the landing).
// Needs a running dev stack with demo data and the client:  APP=http://localhost:9000 PLAYWRIGHT=<path to playwright-core/index.mjs> node scripts/capture-app.mjs
import { writeFile, mkdir, readFile } from 'node:fs/promises';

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

// the style sheets' own text: re-serialised rules lose shorthands that use var()
const stylesNow = () => page.evaluate(async () => {
	const parts = [];
	for (const el of document.querySelectorAll('style,link[rel=stylesheet]')) {
		if (el.tagName === 'LINK') parts.push(await (await fetch(el.href)).text());
		else if (el.textContent.trim()) parts.push(el.textContent);
		else parts.push([...(el.sheet?.cssRules ?? [])].map((r) => r.cssText).join('\n'));
	}
	for (const s of document.adoptedStyleSheets) parts.push([...s.cssRules].map((r) => r.cssText).join('\n'));
	return parts.map((t) => t.replace(/\/\*# sourceMappingURL=[^*]*\*\//g, ''));
});

const sheets = new Set();
for (const v of views) {
	await page.goto(APP + v.path);
	await page.waitForTimeout(4500);
	v.html = await page.evaluate(() => {
		for (const i of document.querySelectorAll('input')) {
			if (i.type === 'checkbox' || i.type === 'radio') i.toggleAttribute('checked', i.checked);
			else i.setAttribute('value', i.value);
		}
		for (const c of document.querySelectorAll('canvas')) {
			const img = new Image();
			img.src = c.toDataURL();
			img.style.cssText = `width:${c.clientWidth}px;height:${c.clientHeight}px`;
			c.replaceWith(img);
		}
		const body = document.body.cloneNode(true);
		body.querySelectorAll('script,noscript,iframe,vite-error-overlay').forEach((e) => e.remove());
		return body.innerHTML;
	});
	for (const t of await stylesNow()) sheets.add(t);
	console.log(v.key, v.html.length);
}

const shell = await page.evaluate(() => ({
	html: [...document.documentElement.attributes].map((a) => [a.name, a.value]),
	body: [...document.body.attributes].map((a) => [a.name, a.value]),
}));
let css = [...sheets].join('\n');

// fonts and images the styles and views point at are copied next to the page
await mkdir(OUT, { recursive: true });
const copied = new Map();
const copy = async (url) => {
	if (url.startsWith('data:') || url.startsWith('#')) return url;
	if (!copied.has(url)) {
		const res = await context.request.get(new URL(url, `${APP}/`).href);
		if (!res.ok()) return url;
		const name = `${copied.size}-${new URL(url, APP).pathname.split('/').pop()}`;
		await writeFile(new URL(name, OUT), await res.body());
		copied.set(url, name);
	}
	return copied.get(url);
};
// only the font files a modern browser takes: woff2, latin
css = css.replace(/@font-face\s*\{[^}]*\}/g, (f) => (/cyrillic|greek|vietnamese|latin-ext/.test(f) ? '' : f.replace(/,\s*url\([^)]*\.(woff(?!2)|ttf|eot)[^)]*\)(\s*format\([^)]*\))?/g, '')));
for (const url of new Set([...css.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]))) css = css.split(url).join(await copy(url));
for (const v of views)
	for (const src of new Set([...v.html.matchAll(/<img[^>]+src="(\/[^"]+)"/g)].map((m) => m[1]))) v.html = v.html.split(`"${src}"`).join(`"${await copy(src)}"`);
await browser.close();

const attrs = (a) => a.map(([k, v]) => `${k}="${v.replace(/"/g, '&quot;')}"`).join(' ');
const routes = Object.fromEntries(views.map((v) => [v.path, v.key]));
const router = await readFile(new URL('./app-demo-router.js', import.meta.url), 'utf8');
await writeFile(new URL('index.html', OUT), `<!doctype html>
<html ${attrs(shell.html)}>
<head><meta charset="utf-8"><meta name="robots" content="noindex"><title>LINEA demo</title>
<style>${css}</style>
<style>.demo-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99999;max-width:80%;padding:12px 18px;border-radius:10px;background:#2563eb;color:#fff;font:500 14px/1.4 system-ui,sans-serif;box-shadow:0 18px 40px -16px #000}a,button,[role=tab]{cursor:pointer}</style>
</head>
<body ${attrs(shell.body)}>
<div id="demo"></div>
${views.map((v) => `<template data-view="${v.key}">${v.html}</template>`).join('\n')}
<script>const ROUTES=${JSON.stringify(routes)};const LINES=${JSON.stringify(lines.map(nameOf))};const PRODUCTS=${JSON.stringify(products.map(nameOf))};
${router}</script>
</body></html>`);
console.log(`${views.length} views, ${copied.size} files`);
