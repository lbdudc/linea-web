// The latest GitHub Release, read when the site is built; the landing refreshes it in the browser, so a new release shows without a rebuild.
export const releaseApi = 'https://api.github.com/repos/lbdudc/linea/releases/latest';

export async function latestRelease(): Promise<{ tag: string; url: string } | null> {
	try {
		const res = await fetch(releaseApi, { signal: AbortSignal.timeout(5000) });
		if (!res.ok) return null;
		const { tag_name, html_url } = await res.json();
		return { tag: tag_name, url: html_url };
	} catch {
		return null;
	}
}
