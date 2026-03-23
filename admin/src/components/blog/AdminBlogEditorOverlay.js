import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { createBlog, updateBlog } from '../../store-slice/blog-slice';
import { CustomEditor } from './CustomEditor';
import { useData } from '../../context/DataContext';
import logger from '../../utils/logger.utils';

const blogCategory = [
	{ id: 'use-cases', name: 'Use Cases', color: 'indigo' },
		{ id: 'encryption', name: 'Encryption', color: 'red' },
		{ id: 'security', name: 'Security', color: 'rose' },
		{ id: 'performance', name: 'Performance', color: 'amber' },
		{ id: 'features', name: 'Features', color: 'emerald' },
		{ id: 'changelog', name: 'Changelog', color: 'violet' },
		{ id: 'guides', name: 'Guides', color: 'blue' },
		{ id: 'quick-share', name: 'Quick Share', color: 'cyan' },
		{ id: 'retention', name: 'Retention', color: 'teal' },
		{ id: 'collaboration', name: 'Collaboration', color: 'fuchsia' },
		{ id: 'chunking', name: 'Chunking', color: 'orange' },
];



// Add BELOW imports (helper to auto-detect & wrap plain URLs):
const AUTO_LINK_SKIP_TAGS = new Set(['A','SCRIPT','STYLE','CODE','PRE']);

const AUTO_URL_REGEX = /https?:\/\/[^\s<>"')]+/gi;

// Derive a readable label from a URL (hide full address)
function deriveLabel(raw) {
    try {
        const u = new URL(raw);
        const host = u.hostname.replace(/^www\./,'')
        // If path is short, append first segment
        if(u.pathname && u.pathname !== '/' ) {
            const seg = u.pathname.split('/').filter(Boolean)[0];
            if(seg && seg.length <= 18) return `${host}/${seg}`;
        }
        return host;
    } catch {
        return raw;
    }
}

// Walk DOM, convert plain text URLs into styled anchors (bold + blue)
function autoLinkHtml(html) {
    if(!html || typeof window === 'undefined') return html;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html;

    const processNode = (node) => {
        if(node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            if(!text || !AUTO_URL_REGEX.test(text)) {
                AUTO_URL_REGEX.lastIndex = 0;
                return;
            }
            AUTO_URL_REGEX.lastIndex = 0;
            const frag = document.createDocumentFragment();
            let lastIndex = 0;
            let match;
            while((match = AUTO_URL_REGEX.exec(text)) !== null) {
                const url = match[0];
                // Append text before URL
                if(match.index > lastIndex) {
                    frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
                }
                // Create anchor
                const a = document.createElement('a');
                a.href = url;
                a.textContent = deriveLabel(url); // hide raw URL
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.className = 'auto-link font-semibold text-blue-600';
                frag.appendChild(a);
                lastIndex = match.index + url.length;
            }
            // Remaining text
            if(lastIndex < text.length) {
                frag.appendChild(document.createTextNode(text.slice(lastIndex)));
            }
            node.parentNode.replaceChild(frag, node);
            return;
        }
        if(node.nodeType === Node.ELEMENT_NODE) {
            if(AUTO_LINK_SKIP_TAGS.has(node.tagName)) return;
            // Do not process inside existing anchors
            if(node.tagName === 'A') return;
            const children = Array.from(node.childNodes);
            children.forEach(processNode);
        }
    };

    Array.from(wrapper.childNodes).forEach(processNode);
    return wrapper.innerHTML;
}

export const AdminBlogEditorOverlay = ({blogId,isLoading,singleBlog, onClose, onSaved }) => {
	const { medias } = useData();
	const dispatch = useDispatch();

	// Block scroll when open
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => { document.body.style.overflow = prev; };
	}, []);

	const [title,setTitle] = useState('');
	const [status,setStatus] = useState('draft');
	const [isFeatured,setIsFeatured] = useState(false);
	const [tags,setTags] = useState('');
	const [category,setCategory] = useState('');
	const [coverImage,setCoverImage] = useState('');
	const [excerpt,setExcerpt] = useState('');
	const [content,setContent] = useState('');
	const [metaTitle,setMetaTitle] = useState('');
	const [metaDescription,setMetaDescription] = useState('');
	const [keywords,setKeywords] = useState('');
	const [authorName,setAuthorName] = useState('');
	const [authorAvatar,setAuthorAvatar] = useState('');
	const [authorBio,setAuthorBio] = useState('');
	const [authorTwitter,setAuthorTwitter] = useState('');
	const [authorInstagram,setAuthorInstagram] = useState('');
	const [authorLinkedIn,setAuthorLinkedIn] = useState('');
	const [authorTotalPosts,setAuthorTotalPosts] = useState('');
	const [authorFollowers,setAuthorFollowers] = useState('');
	const [galleryInput,setGalleryInput] = useState([]);
	const [linkUrl,setLinkUrl] = useState('');
	const [linkTitle,setLinkTitle] = useState('');
	const [showLinkTool,setShowLinkTool] = useState(false);

	// Fetch if needed
	/* useEffect(() => {
		if (blogId) {
			dispatch(fetchBlogById(blogId));
		} 
	}, [blogId, singleBlog]); */

	// Populate when singleBlog changes OR when opening a fresh editor
	useEffect(() => {
		logger.log("Populating editor with blog data", singleBlog);
		if (singleBlog) {
			setTitle(singleBlog.title);
			setStatus(singleBlog.status);
			setIsFeatured(singleBlog.isFeatured);
			setTags(singleBlog.tags.join(','));
			setCategory(singleBlog.category || '');
			setCoverImage(singleBlog.coverImage || '');
			setExcerpt(singleBlog.excerpt || '');
			setContent(singleBlog.content);
			setMetaTitle(singleBlog.seo?.metaTitle || '');
			setMetaDescription(singleBlog.seo?.metaDescription || '');
			setKeywords(singleBlog.seo?.keywords?.join(',') || '');
			setAuthorName(singleBlog.author?.name || '');
			setAuthorAvatar(singleBlog.author?.avatar || '');
			setAuthorBio(singleBlog.author?.bio || '');
			setAuthorTwitter(singleBlog.author?.socialLinks?.twitter || '');
			setAuthorInstagram(singleBlog.author?.socialLinks?.instagram || '');
			setAuthorLinkedIn(singleBlog.author?.socialLinks?.linkedin || '');
			setAuthorTotalPosts(singleBlog.author?.totalPosts ?? '');
			setAuthorFollowers(singleBlog.author?.followers ?? '');
			setGalleryInput(Array.isArray(singleBlog.gallery) ? singleBlog.gallery : []);
		}
	}, [singleBlog]);

	// ESC close
	const isBrowser = typeof window !== "undefined";

	useEffect(() => {
		if (!isBrowser) return;

		const onKey = (e) => {
			if (e.key === "Escape") onClose?.();
		};

		window.addEventListener("keydown", onKey);

		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);

	const handleSubmit = async () => {
		if(!authorName.trim()){
			alert('Author name is required');
			return;
		}
		// Process content to auto-detect & wrap plain URLs
		const processedContent = autoLinkHtml(content);

		const author = {
			name: authorName.trim(),
			avatar: authorAvatar.trim() || undefined,
			bio: authorBio.trim() || undefined,
			socialLinks: {
				...(authorTwitter ? { twitter: authorTwitter.trim() } : {}),
				...(authorInstagram ? { instagram: authorInstagram.trim() } : {}),
				...(authorLinkedIn ? { linkedin: authorLinkedIn.trim() } : {})
			},
			...(authorTotalPosts !== '' ? { totalPosts: Number(authorTotalPosts) || 0 } : {}),
			...(authorFollowers !== '' ? { followers: Number(authorFollowers) || 0 } : {})
		};
		const payload = {
			title,
			content: processedContent,
			status,
			isFeatured,
			tags: tags.split(',').map(t=>t.trim()).filter(Boolean),
			category,
			coverImage,
			gallery: galleryInput.filter(Boolean),
			seo:{
				metaTitle,
				metaDescription,
				keywords: keywords.split(',').map(k=>k.trim()).filter(Boolean)
			},
			excerpt: excerpt || undefined,
			author
		};
		if (blogId) {
			await dispatch(updateBlog({ id: blogId, updates: payload })).unwrap();
		} else {
			await dispatch(createBlog(payload)).unwrap();
		}
		onSaved?.();
		onClose?.();
	};

	// Helper: safely replace plain-text occurrences of a specific URL with an anchor using custom title
	const replacePlainUrlWithAnchor = (html, url, title) => {
		if(!url) return html;
		try {
			const wrapper = document.createElement('div');
			wrapper.innerHTML = html;
			const normUrl = url.trim();

			const visit = node => {
				if(node.nodeType === Node.TEXT_NODE){
					const txt = node.textContent;
					if(!txt || !txt.includes(normUrl)) return;
					// Split on exact URL occurrences
					const parts = txt.split(normUrl);
					if(parts.length < 2) return;
					const frag = document.createDocumentFragment();
					parts.forEach((part, idx) => {
						if(part) frag.appendChild(document.createTextNode(part));
						if(idx < parts.length - 1){
							const a = document.createElement('a');
							a.href = normUrl;
							a.target = '_blank';
							a.rel = 'noopener noreferrer';
							a.className = 'font-semibold text-blue-600';
							a.textContent = title?.trim() || deriveLabel(normUrl);
							frag.appendChild(a);
						}
					});
					node.parentNode.replaceChild(frag, node);
					return;
				}
				if(node.nodeType === Node.ELEMENT_NODE){
					// Skip inside existing anchors / code-like skips
					if(node.tagName === 'A' || AUTO_LINK_SKIP_TAGS.has(node.tagName)) return;
					Array.from(node.childNodes).forEach(visit);
				}
			};
			Array.from(wrapper.childNodes).forEach(visit);
			return wrapper.innerHTML;
		} catch {
			return html;
		}
	};

	const insertOrReplaceLink = () => {
		if(!linkUrl.trim()) return;
		const updated = replacePlainUrlWithAnchor(content, linkUrl.trim(), linkTitle.trim());
		// If raw URL not found, append anchor at end
		let finalHtml = updated;
		if(updated === content){
			finalHtml = content + (content.endsWith('</p>') ? '' : '<p>') +
				`<a href="${linkUrl.trim()}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-600">${(linkTitle.trim() || deriveLabel(linkUrl.trim()))}</a>` +
				(content.endsWith('</p>') ? '' : '</p>');
		}
		setContent(finalHtml);
		setLinkUrl('');
		setLinkTitle('');
		setShowLinkTool(false);
	};

	return (
		<div
			className="fixed inset-0 z-[100] flex items-start justify-center p-4 md:p-8 overflow-y-auto bg-black/40 backdrop-blur-sm"
			aria-modal="true"
			role="dialog"
		>
			<div className="relative w-full max-w-6xl bg-white rounded-lg shadow-xl border border-gray-200">
				{/* Header */}
				<div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white/90 backdrop-blur">
					<h1 className="text-lg font-semibold">
						{blogId ? 'Edit Blog' : 'New Blog'}
					</h1>
					<div className="flex items-center gap-2">
						<button
							onClick={()=> setStatus(status === 'draft' ? 'published':'draft')}
							className="px-3 py-1.5 text-xs rounded bg-gray-200 hover:bg-gray-300"
						>
							Set {status === 'draft' ? 'Published' : 'Draft'}
						</button>
						<button
							disabled={!title || !content || !authorName.trim() || isLoading}
							onClick={handleSubmit}
							className="px-4 py-1.5 text-xs rounded bg-primary-600 text-white disabled:opacity-50"
						>
							{isLoading ? 'Saving...' : 'Save'}
						</button>
						<button
							onClick={onClose}
							className="px-3 py-1.5 text-xs rounded bg-red-500/90 text-white hover:bg-red-600"
						>
							Close
						</button>
					</div>
				</div>

				{/* Body */}
				<div className="grid md:grid-cols-3 gap-6 px-6 py-6">
					<div className="md:col-span-2 space-y-4">
						<input
							value={title}
							onChange={e=>setTitle(e.target.value)}
							placeholder="Title"
							className="w-full border rounded px-3 py-2 text-sm bg-white"
						/>
						<CustomEditor
							value={content}
							onChange={setContent}
							placeholder="Write your blog content..."
						/>

						{/* Link tool toggle */}
						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={()=> setShowLinkTool(s=>!s)}
								className="text-xs px-2 py-1 rounded border bg-gray-50 hover:bg-gray-100"
							>
								{showLinkTool ? 'Hide Link Tool' : 'Add Link'}
							</button>
							{showLinkTool && (
								<div className="flex flex-wrap items-end gap-2 text-xs">
									<div className="flex flex-col">
										<label className="mb-1">URL</label>
										<input
											value={linkUrl}
											onChange={e=>setLinkUrl(e.target.value)}
											placeholder="https://example.com/page"
											className="border rounded px-2 py-1 w-56"
										/>
									</div>
									<div className="flex flex-col">
										<label className="mb-1">Title (display)</label>
										<input
											value={linkTitle}
											onChange={e=>setLinkTitle(e.target.value)}
											placeholder="Friendly title"
											className="border rounded px-2 py-1 w-48"
										/>
									</div>
									<button
										type="button"
										disabled={!linkUrl.trim()}
										onClick={insertOrReplaceLink}
										className="h-8 px-3 rounded bg-primary-600 text-white disabled:opacity-40"
									>
										Insert
									</button>
								</div>
							)}
						</div>

						<textarea
							value={excerpt}
							onChange={e=>setExcerpt(e.target.value)}
							placeholder="Custom excerpt (optional)"
							rows={3}
							className="w-full border rounded px-3 py-2 text-sm bg-white"
						/>
					</div>

						{/* Sidebar */}
					<div className="space-y-6">
						{/* Author */}
						<div className="border rounded p-4 space-y-3 bg-gray-50">
							<h3 className="font-medium text-sm">Author</h3>
							<label className="text-xs uppercase">Name *</label>
							<input
								value={authorName}
								onChange={e=>setAuthorName(e.target.value)}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<label className="text-xs uppercase">Avatar URL</label>
							<input
								value={authorAvatar}
								onChange={e=>setAuthorAvatar(e.target.value)}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							{authorAvatar && <img src={authorAvatar} alt="" className="mt-2 rounded max-h-20 object-cover w-full" />}
							<label className="text-xs uppercase">Bio</label>
							<textarea
								value={authorBio}
								onChange={e=>setAuthorBio(e.target.value)}
								rows={2}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<div className="space-y-2">
								<input
									value={authorTwitter}
									onChange={e=>setAuthorTwitter(e.target.value)}
									placeholder="Twitter URL"
									className="w-full border rounded px-2 py-1 text-xs bg-white"
								/>
								<input
									value={authorInstagram}
									onChange={e=>setAuthorInstagram(e.target.value)}
									placeholder="Instagram URL"
									className="w-full border rounded px-2 py-1 text-xs bg-white"
								/>
								<input
									value={authorLinkedIn}
									onChange={e=>setAuthorLinkedIn(e.target.value)}
									placeholder="LinkedIn URL"
									className="w-full border rounded px-2 py-1 text-xs bg-white"
								/>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<input
									type="number"
									min="0"
									value={authorTotalPosts}
									onChange={e=>setAuthorTotalPosts(e.target.value)}
									placeholder="Total Posts"
									className="border rounded px-2 py-1 text-xs bg-white"
								/>
								<input
									type="number"
									min="0"
									value={authorFollowers}
									onChange={e=>setAuthorFollowers(e.target.value)}
									placeholder="Followers"
									className="border rounded px-2 py-1 text-xs bg-white"
								/>
							</div>
						</div>

						{/* Meta */}
						<div className="border rounded p-4 space-y-3 bg-gray-50">
							<h3 className="font-medium text-sm">Meta</h3>
							<select
								value={category}
								onChange={e=>setCategory(e.target.value)}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							>
								<option value="">Category</option>
								{blogCategory.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
							</select>
							<input
								value={tags}
								onChange={e=>setTags(e.target.value)}
								placeholder="tag1,tag2"
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<label className="flex items-center gap-2 text-xs">
								<input
									type="checkbox"
									checked={isFeatured}
									onChange={e=>setIsFeatured(e.target.checked)}
								/> Featured
							</label>
							<select
								value={coverImage}
								onChange={e=>setCoverImage(e.target.value)}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							>
								<option value="">Cover Image</option>
								{medias.map((m,i)=> <option key={i} value={m.url}>{m.name}</option>)}
							</select>
							{coverImage && <img src={coverImage} alt="" className="mt-2 rounded max-h-32 object-cover w-full" />}
							<label className="text-xs uppercase mt-2">Gallery (select to add)</label>
							<select
								onChange={e=>{
									const val = e.target.value;
									if(val && !galleryInput.includes(val)){
										setGalleryInput(g=>[...g,val]);
									}
								}}
								className="w-full border rounded px-2 py-1 text-xs bg-white"
								defaultValue=""
							>
								<option value="">Add image…</option>
								{medias.map((m,i)=> <option key={i} value={m.url}>{m.name}</option>)}
							</select>
							{galleryInput.length > 0 && (
								<div className="mt-2 grid grid-cols-3 gap-2">
									{galleryInput.map(url=>(
										<div key={url} className="relative group">
											<img src={url} alt="" className="h-16 w-full object-cover rounded border" />
											<button
												type="button"
												onClick={()=>setGalleryInput(g=>g.filter(x=>x!==url))}
												className="absolute top-1 right-1 bg-black/60 text-white rounded px-1 text-[10px] opacity-0 group-hover:opacity-100"
											>✕</button>
										</div>
									))}
								</div>
							)}
							{galleryInput.length > 0 && <p className="text-[10px] text-gray-500">{galleryInput.length} gallery image(s)</p>}
						</div>

						{/* SEO */}
						<div className="border rounded p-4 space-y-3 bg-gray-50">
							<h3 className="font-medium text-sm">SEO</h3>
							<input
								value={metaTitle}
								onChange={e=>setMetaTitle(e.target.value)}
								placeholder="Meta Title"
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<textarea
								value={metaDescription}
								onChange={e=>setMetaDescription(e.target.value)}
								placeholder="Meta Description"
								rows={5}
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<textarea
								rows={10}
								value={keywords}
								onChange={e=>setKeywords(e.target.value)}
								placeholder="keyword1, keyword2"
								className="w-full border rounded px-2 py-1 text-sm bg-white"
							/>
							<p className="text-[10px] text-gray-500">Read time auto on save.</p>
						</div>
					</div>
				</div>
			</div>
			{/* Click outside to close */}
			<button
				aria-hidden="true"
				onClick={onClose}
				className="absolute inset-0 -z-10"
			/>
		</div>
	);
};