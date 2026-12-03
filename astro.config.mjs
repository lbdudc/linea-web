// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import { links } from './src/data/links.ts';

// https://astro.build/config
// GitHub Pages serves a project site from https://<owner>.github.io/<repo>/. The workflow sets BASE_PATH=/linea-web;
// locally it is empty and the site is served from the root. scripts/apply-base.mjs fixes the links written by hand.
const base = (process.env.BASE_PATH ?? '').trim();

export default defineConfig({
	site: process.env.SITE_URL || 'https://lbdudc.github.io',
	base: base && base !== '/' ? '/' + base.replace(/^\/+|\/+$/g, '') : '/',
	redirects: {
		'/fundamentals/what-is-linea': '/concepts/what-is-linea/',
		'/fundamentals/metamodels': '/concepts/metamodels/',
		'/fundamentals/modules': '/concepts/modules/',
		'/setup/installation-and-configuration': '/install/overview/',
		'/setup/plugins': '/configure/plugins/',
		'/usage/getting-started': '/guides/getting-started/',
	},
	integrations: [
		// Debe ir antes de Starlight para transformar los bloques ```mermaid
		mermaid({
			theme: 'default',
			autoTheme: true,
			// a system font is always loaded when Mermaid measures the text, so labels are never clipped
			mermaidConfig: {
				fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif',
				themeVariables: {
					fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif',
					fontSize: '15px',
					// git graph: main green, bigbang cyan, extra branches violet and amber
					git0: '#059669', git1: '#0891b2', git2: '#7c3aed', git3: '#d97706',
					gitBranchLabel0: '#ffffff', gitBranchLabel1: '#ffffff', gitBranchLabel2: '#ffffff', gitBranchLabel3: '#ffffff',
					commitLabelColor: '#64748b', commitLabelBackground: 'transparent',
					tagLabelColor: '#ffffff', tagLabelBackground: '#0891b2', tagLabelBorder: '#0891b2',
				},
				gitGraph: { showCommitLabel: true, mainBranchName: 'main' },
				flowchart: { padding: 16, nodeSpacing: 40, rankSpacing: 48, htmlLabels: true },
			},
		}),
		starlight({
			title: 'LINEA',
			logo: { src: './src/assets/logo.svg' },
			description:
				'Lifecycle management for software product lines (SPL) and the products derived from them.',
			defaultLocale: 'root',
			locales: { root: { label: 'English', lang: 'en' } },
			social: [
				{ icon: 'github', label: 'GitHub', href: links.repo.linea },
			],
			editLink: { baseUrl: 'https://github.com/lbdudc/linea-web/edit/main/' },
			lastUpdated: true,
			// short inline code in table cells must not break mid-word (`splalm-mongo`, `local`); long values may wrap
			head: [
				// the docs start dark too, until the reader picks a theme
				{
					tag: 'script',
					content:
						"try{if(localStorage.getItem('starlight-theme')===null){localStorage.setItem('starlight-theme','dark');document.documentElement.dataset.theme='dark'}}catch(e){}",
				},
				{
					tag: 'script',
					content:
						"document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('.sl-markdown-content :not(pre)>code').forEach(function(c){var t=c.textContent.trim();var cell=c.closest('td,th');if(t.length<=30&&(cell||!/\s/.test(t)))c.classList.add('nw')})})",
				},
			],
			components: { SocialIcons: './src/components/HeaderLinks.astro' },
			tableOfContents: false,
			customCss: ['./src/styles/starlight.css'],
			sidebar: [
				{ label: 'Welcome', slug: 'introduction' },
				{ label: 'Get started', items: [{ autogenerate: { directory: 'get-started' } }] },
				{ label: 'Concepts', items: [{ autogenerate: { directory: 'concepts' } }] },
				{ label: 'Guides', items: [{ autogenerate: { directory: 'guides' } }] },
				{ label: 'Install', items: [{ autogenerate: { directory: 'install' } }] },
				{ label: 'Configure', items: [{ autogenerate: { directory: 'configure' } }] },
				{ label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
				{ label: 'Internals', collapsed: true, items: [{ autogenerate: { directory: 'internals' } }] },
			],
		}),
	],
});
