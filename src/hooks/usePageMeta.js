import { useEffect } from 'react';
import { fullTitle, PAGE_META, pageUrl } from '../lib/pages';

const set = (selector, attribute, value) => document.head.querySelector(selector)?.setAttribute(attribute, value);

/** Keeps the tab title and page description right while moving between pages. */
export function usePageMeta(page = '') {
    useEffect(() => {
        const [, description] = PAGE_META[page];
        document.title = fullTitle(page);
        set('meta[name="description"]', 'content', description);
        set('meta[property="og:title"]', 'content', fullTitle(page));
        set('meta[property="og:description"]', 'content', description);
        set('meta[property="og:url"]', 'content', pageUrl(page));
        set('link[rel="canonical"]', 'href', pageUrl(page));
    }, [page]);
}
