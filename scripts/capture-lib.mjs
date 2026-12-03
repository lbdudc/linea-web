// Shared by the capture scripts: take a view's HTML and the style sheets, and write them as one clickable static page.
import { writeFile, mkdir, readFile } from 'node:fs/promises';

// the style sheets' own text: re-serialised rules lose shorthands that use var()
export const stylesNow = (page) => page.evaluate(async () => {
	const parts = [];
	for (const el of document.querySelectorAll('style,link[rel=stylesheet]')) {
		if (el.tagName === 'LINK') parts.push(await (await fetch(el.href)).text());
		else if (el.textContent.trim()) parts.push(el.textContent);
		else parts.push([...(el.sheet?.cssRules ?? [])].map((r) => r.cssText).join('\n'));
	}
	for (const s of document.adoptedStyleSheets) parts.push([...s.cssRules].map((r) => r.cssText).join('\n'));
	return parts.map((t) => t.replace(/\/\*# sourceMappingURL=[^*]*\*\//g, ''));
});

export const snapshot = (page) => {
	return page.evaluate(() => {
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
};

/** `data` is what the router reads (ROUTES, LINES, PRODUCTS, LINKS, START). Closes the browser. */
export async function writeDemo({ out: OUT, app: APP, page, context, browser, views, sheets, data }) {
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
<script>${Object.entries({ ROUTES: {}, LINES: [], PRODUCTS: [], LINKS: {}, START: 'home', ...data }).map(([k, v]) => `const ${k}=${JSON.stringify(v)};`).join('')}
${router}</script>
</body></html>`);
console.log(`${views.length} views, ${copied.size} files`);
}
