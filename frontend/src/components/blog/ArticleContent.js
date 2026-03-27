import React, { memo, useMemo } from 'react';

export const ArticleContent = memo(function ArticleContent({ html }) {
    const processedContent = useMemo(() => {
        if (!html) return '';
        if (typeof window === 'undefined') return html;

        const URL_REGEX = /https?:\/\/[^\s<>")']+/gi;
        const SKIP_TAGS = new Set(['CODE','PRE','SCRIPT','STYLE']);
        const deriveLinkTitle = (raw) => {
            try {
                const u = new URL(raw);
                const host = u.hostname.replace(/^www\./,'');
                const seg = u.pathname.split('/').filter(Boolean)[0];
                return seg && seg.length <= 20 ? `${host}/${seg}` : host;
            } catch { return raw; }
        };

        const wrapper = document.createElement('div');
        wrapper.innerHTML = html;

        const walk = (node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent;
                if (!text || !URL_REGEX.test(text)) { URL_REGEX.lastIndex = 0; return; }
                URL_REGEX.lastIndex = 0;
                const frag = document.createDocumentFragment();
                let last = 0, m;
                while ((m = URL_REGEX.exec(text)) !== null) {
                    const url = m[0];
                    if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
                    const a = document.createElement('a');
                    a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
                    a.className = 'font-semibold text-blue-600 px-1 rounded hover:underline';
                    a.textContent = deriveLinkTitle(url);
                    frag.appendChild(a);
                    last = m.index + url.length;
                }
                if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
                node.parentNode.replaceChild(frag, node);
                return;
            }
            if (node.nodeType === Node.ELEMENT_NODE) {
                if (SKIP_TAGS.has(node.tagName)) return;
                if (node.tagName === 'A') {
                    const href = node.getAttribute('href');
                    if (href) {
                        const text = node.textContent.trim();
                        if (text === href || text.startsWith(href.slice(0, 20))) {
                            node.textContent = node.getAttribute('data-link-title') || deriveLinkTitle(href);
                        }
                    }
                    node.classList.add('font-semibold','text-blue-600','px-1','rounded','hover:underline');
                    node.setAttribute('target', '_blank');
                    node.setAttribute('rel', 'noopener noreferrer');
                    return;
                }
                Array.from(node.childNodes).forEach(walk);
            }
        };
        Array.from(wrapper.childNodes).forEach(walk);
        return wrapper.innerHTML;
    }, [html]);
	const hasImage = useMemo(() => {
        if (!html) return false;
        return /<img\s/i.test(html);
    }, [html]);

    return (
		<div>
			{hasImage && (
                <div className="mb-4 p-2 bg-blue-50 text-blue-700 rounded">
                    This article contains images.
                </div>
            )}
			<div
				id="article-content"
				className="prose prose-base sm:prose-lg prose-gray dark:prose-invert max-w-none dark:text-white mb-12 break-words"
				dangerouslySetInnerHTML={{ __html: processedContent }}
			/>
		</div>
    );
});