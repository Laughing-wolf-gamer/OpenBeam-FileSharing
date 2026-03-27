import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBlogBySlug, incrementMetric, updateBookMark, fetchComments, addComment, likeCommentRemote, clearSelected } from '../store-slice/blog-slice';
import logger from '../utils/logger.utils';
import { BlogSEO } from '../hooks/BlogSeo';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/overlays/LoadingSpinner';

// New components
import { AuthorBioCard } from '../components/blog/AuthorBioCard';
import { ShareMenu } from '../components/blog/ShareMenu';
import { FeaturedMedia } from '../components/blog/FeaturedMedia';
import { ArticleContent } from '../components/blog/ArticleContent';
import { MediaGallery } from '../components/blog/MediaGallery';
import { TagsList } from '../components/blog/TagsList';
import { StatsStrip } from '../components/blog/StatsStrip';
import { CommentsSection } from '../components/blog/CommentsSection';
import { RelatedPostsGrid } from '../components/blog/RelatedPostsGrid';
import { FloatingActions } from '../components/blog/FloatingActions';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Share2, Heart, Bookmark } from 'lucide-react';
import { isBrowser } from '../utils/browser';

// Helper: inject Cloudinary transformations after `/upload/`
const cld = (url, { w, q = 'auto', fmt = 'auto', dpr = 'auto' } = {}) => {
    if (!url || typeof url !== 'string') return url;
    try {
        const u = new URL(url);
        // Only transform Cloudinary URLs with `/image/upload/`
        const idx = u.pathname.indexOf('/image/upload/');
        if (idx === -1) return url;

        const before = u.pathname.slice(0, idx + '/image/upload/'.length);
        const after = u.pathname.slice(idx + '/image/upload/'.length);
        const parts = [];
        if (fmt) parts.push(`f_${fmt}`);
        if (q) parts.push(`q_${q}`);
        if (w) parts.push(`w_${w}`);
        if (dpr) parts.push(`dpr_${dpr}`);
        u.pathname = `${before}${parts.join(',')}/${after}`;
        return u.toString();
    } catch {
        return url;
    }
};

export const BlogDetailsPage = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const { isLoading: loading, selectedBlog: post, relatedBlogs: relatedPosts } = useSelector(s => s.blogs);
    const commentsState = useSelector(s => (post ? s.blogs.comments[post._id] : null));
    const rootComments = commentsState?.root?.items || [];
    const rootLoading = commentsState?.root?.loading;
    const byParent = commentsState?.byParent || {};

    const dispatch = useDispatch();
    const navigate = useNavigate();

    // UI local state
    const [categories, setCategories] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isLiked, setIsLiked] = useState(false);
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [isSharing, setIsSharing] = useState(false);
    const [copied, setCopied] = useState(false);
    const [readingProgress, setReadingProgress] = useState(0);
    const [replyBoxOpen, setReplyBoxOpen] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [openReplies, setOpenReplies] = useState({});

    // New: table of contents + scroll spy
    const [toc, setToc] = useState([]);
    const [activeHeading, setActiveHeading] = useState(null);

    const slugify = useCallback((t) => {
        return (t || '')
            .toString()
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-');
    }, []);

    // Build TOC and ensure headings have IDs
    useEffect(() => {
        const container = document.querySelector('#article-content');
        if (!container) return;

        const headings = Array.from(container.querySelectorAll('h2, h3'));
        const items = headings.map((h) => {
            const text = h.textContent || '';
            const id = h.id || slugify(text);
            if (!h.id) h.id = id;
            return {
                id,
                text,
                level: h.tagName.toLowerCase(), // h2 | h3
            };
        });
        setToc(items);
    }, [post?.content, slugify]);

    // Scroll spy
    useEffect(() => {
		if(!isBrowser) return;
        const onScroll = () => {
            const headings = Array.from(document.querySelectorAll('#article-content h2, #article-content h3'));
            let current = null;
            for (const h of headings) {
                const rect = h.getBoundingClientRect();
                if (rect.top <= 120) current = h.id;
                else break;
            }
            setActiveHeading(current);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener('scroll', onScroll);
    }, [post?.content]);

    // Fetch post + root comments
    useEffect(() => {
        dispatch(fetchBlogBySlug(id));
    }, [id, dispatch]);

    useEffect(() => {
        if (post?._id) {
            dispatch(fetchComments({ blogId: post._id, page: 1, limit: 20 }));
        }
    }, [post?._id, dispatch]);

    // Reading progress
    useEffect(() => {
        const handleScroll = () => {
            const article = document.getElementById('article-content');
            if (!article) return;
            const articleTop = article.offsetTop;
            const articleHeight = article.offsetHeight;
            const windowHeight = window.innerHeight;
            const scrollTop = window.scrollY;
            const articleStart = articleTop - windowHeight / 3;
            const articleEnd = articleTop + articleHeight - windowHeight / 3;
            if (scrollTop < articleStart) setReadingProgress(0);
            else if (scrollTop > articleEnd) setReadingProgress(100);
            else {
                const progress = ((scrollTop - articleStart) / (articleEnd - articleStart)) * 100;
                setReadingProgress(Math.max(0, Math.min(100, progress)));
            }
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Derived helpers
    const getCategoryColor = useCallback((color) => {
        const colors = {
            pink: 'text-pink-600 bg-pink-100 dark:bg-pink-900/20',
            purple: 'text-purple-600 bg-purple-100 dark:bg-purple-900/20',
            blue: 'text-blue-600 bg-blue-100 dark:bg-blue-900/20',
            green: 'text-green-600 bg-green-100 dark:bg-green-900/20',
            emerald: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/20',
            orange: 'text-orange-600 bg-orange-100 dark:bg-orange-900/20',
            indigo: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/20'
        };
        return colors[color] || colors.indigo;
    }, []);

    // Sync bookmark state from post
    useEffect(() => {
        if (post) setIsBookmarked(!!post.isBookmarked);
    }, [post]);

    // Actions
    const handleLike = useCallback(() => {
        if (!post) return;
        dispatch(incrementMetric({ id: post._id, field: 'likes' }));
        setIsLiked(v => !v);
    }, [dispatch, post]);

    const handleBookmark = useCallback(() => {
        if (!post) return;
        setIsBookmarked(v => !v);
        dispatch(updateBookMark(post._id));
    }, [dispatch, post]);

    const handleShare = useCallback(async (platform) => {
		if(!isBrowser) return;
        if (!post) return;
        const url = window.location.href;
        const title = post.title;
        const text = post.excerpt;

        try {
            if (platform === 'twitter') {
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`);
            } else if (platform === 'facebook') {
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`);
            } else if (platform === 'linkedin') {
                window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`);
            } else if (platform === 'copy') {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } else if (navigator.share) {
                await navigator.share({ title, text, url });
            }
            dispatch(incrementMetric({ id: post._id, field: 'shares' }));
        } catch {
            logger.error('Share cancelled');
        }
    }, [dispatch, post,isBrowser]);

    // Comments handlers
    const handleCommentSubmit = useCallback(() => {
        if (!newComment.trim() || !post) return;
        dispatch(addComment({
            blogId: post._id,
            content: newComment.trim(),
            authorName: 'Guest',
            authorAvatar: 'https://placehold.co/64',
            parent: null
        }));
        setNewComment('');
    }, [dispatch, newComment, post]);

    const handleCommentLike = useCallback((commentId) => {
        dispatch(likeCommentRemote(commentId));
    }, [dispatch]);

    const loadReplies = useCallback((commentId) => {
        if (openReplies[commentId]) {
            setOpenReplies(o => ({ ...o, [commentId]: false }));
            return;
        }
        dispatch(fetchComments({ blogId: post._id, parent: commentId, page: 1, limit: 50 }))
            .then(() => setOpenReplies(o => ({ ...o, [commentId]: true })));
    }, [dispatch, openReplies, post?._id]);

    const submitReply = useCallback((parentId) => {
        if (!replyText.trim() || !post) return;
        dispatch(addComment({
            blogId: post._id,
            parent: parentId,
            content: replyText.trim(),
            authorName: 'Guest',
            authorAvatar: 'https://placehold.co/48'
        }));
        setReplyText('');
        setReplyBoxOpen(null);
    }, [dispatch, replyText, post]);

    // Category list maintain
    useEffect(() => {
        if (post?.category && !categories.some(c => c.id === post.category)) {
            setCategories(prev => [...prev, { id: post.category, color: 'pink' }]);
        }
    }, [post?.category, categories]);

    if (loading) return <LoadingSpinner />;
    if (!post) {
        return (
            <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Post Not Found</h1>
                <p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
                    The blog post you're looking for doesn't exist or has been removed.
                </p>
                <div className="mt-8">
                    <Button onClick={() => navigate('/blog')}>Back to Blog</Button>
                </div>
            </div>
        );
    }

    const publishDate = post.publishedAt || post.createdAt;
    const author = post.author || {};
    const cover = post.coverImage;

    // Build responsive srcsets for the LCP image
    const widths = [640, 960, 1280, 1600];
    const avifSrcSet = widths.map(w => `${cld(cover, { w, fmt: 'avif', q: 'auto' })} ${w}w`).join(', ');
    const webpSrcSet = widths.map(w => `${cld(cover, { w, fmt: 'webp', q: 'auto' })} ${w}w`).join(', ');
    const jpegFallback = cld(cover, { w: 1280, fmt: 'jpg', q: 'auto' });
	const pngFallback = cld(cover, { w: 1280, fmt: 'png', q: 'auto' });
	const finalFallback = cover.endsWith('.png') ? pngFallback : jpegFallback;
	logger.info("Cover image URLs", post?.content);

    return (
        <div className="bg-gray-50 dark:bg-gray-900 relative min-h-screen">
            <BlogSEO post={post} />

            {/* Reading Progress Bar */}
            <div className="fixed top-0 left-0 w-full h-1 bg-gray-200 dark:bg-gray-700 z-50">
                <div className="h-full bg-primary-600 transition-all duration-150" style={{ width: `${readingProgress}%` }} />
            </div>

            {/* Back Button */}
            <div className="absolute left-0 top-0 w-full flex justify-start px-2 pt-2 z-30">
                <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2 rounded-full shadow bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    onClick={() => { navigate('/blog'); dispatch(clearSelected()); }}
                    leftIcon={<ArrowLeft className="h-5 w-5" />}
                >
                    <span className="hidden sm:inline">Back to Blog</span>
                    <span className="sm:hidden">Back</span>
                </Button>
            </div>

            {/* Hero Header */}
            <section className="relative">
                <div
                    className="absolute inset-0 bg-cover bg-center blur-[2px] opacity-30"
                    style={{ backgroundImage: cover ? `url(${cld(cover, { w: 800, q: 'auto:low' })})` : 'none' }}
                    aria-hidden="true"
                />
                <div className="relative bg-gradient-to-b from-white/80 to-transparent dark:from-gray-900/80">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            {post.tags?.slice(0, 3).map((t, i) => (
                                <span key={i} className="px-2.5 py-1 rounded-full text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300">
                                    {t}
                                </span>
                            ))}
                        </div>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                            {post.title}
                        </h1>

                        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
                            <div className="flex items-center gap-3">
                                <img
                                    alt={author.name || 'Author'}
                                    src={cld(author.avatar || 'https://placehold.co/64', { w: 64, q: 'auto', fmt: 'auto' })}
                                    width={32}
                                    height={32}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-8 w-8 rounded-full object-cover"
                                />
                                <div className="flex flex-col">
                                    <span className="font-medium text-gray-900 dark:text-white">{author.name || 'Unknown'}</span>
                                    <span className="text-xs">{publishDate ? new Date(publishDate).toLocaleDateString() : ''}</span>
                                </div>
                            </div>
                            <span aria-hidden="true">•</span>
                            <span>{post.views || 0} views</span>
                            <span aria-hidden="true">•</span>
                            <span>{post.readTime || '—'} read</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content + Sidebar */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Main */}
                    <div className="lg:col-span-8">
                        {/* Featured media optimized for LCP */}
                        {cover && (
                            <div className="rounded-xl overflow-hidden shadow mb-6">
                                <picture>
                                    <source type="image/avif" srcSet={avifSrcSet} />
                                    <source type="image/webp" srcSet={webpSrcSet} />
                                    <img
                                        src={jpegFallback}
                                        alt={post.title}
                                        width={1280}
                                        height={720}
                                        className="w-full h-auto"
                                        loading="eager"
                                        fetchpriority="high"
                                        decoding="async"
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 800px"
                                    />
                                </picture>
                            </div>
                        )}

                        <div id="article-content" className="prose prose-lg dark:prose-invert max-w-none">
                            <ArticleContent html={post.content} />
                        </div>

                        <div className="mt-8">
                            <MediaGallery gallery={post.gallery} />
                        </div>

                        <div className="mt-6">
                            <TagsList tags={post.tags} />
                        </div>

                        <div className="mt-6">
                            <StatsStrip views={post.views} likes={post.likes} shares={post.shares} comments={(commentsState?.root?.items || []).length} />
                        </div>

                        <div className="mt-10">
                            <AuthorBioCard author={author} />
                        </div>

                        <div className="mt-10">
                            <CommentsSection
                                user={user}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                onSubmit={handleCommentSubmit}
                                rootComments={rootComments}
                                rootLoading={rootLoading}
                                byParent={byParent}
                                openReplies={openReplies}
                                onToggleReplies={loadReplies}
                                onLikeComment={handleCommentLike}
                                replyBoxOpen={replyBoxOpen}
                                setReplyBoxOpen={setReplyBoxOpen}
                                replyText={replyText}
                                setReplyText={setReplyText}
                                onSubmitReply={submitReply}
                            />
                        </div>

                        <div className="mt-10">
                            <RelatedPostsGrid
                                posts={relatedPosts}
                                categories={categories}
                                getCategoryColor={getCategoryColor}
                                onOpen={(slug) => { navigate(`/blog/${slug}`); dispatch(fetchBlogBySlug(slug)); }}
                            />
                        </div>
                    </div>

                    {/* Sidebar */}
                    <aside className="lg:col-span-4">
                        <div className="lg:sticky lg:top-24 space-y-6">
                            {/* Quick Actions */}
                            <div className="rounded-xl border bg-white dark:bg-gray-800 shadow p-4">
                                <div className="flex items-center justify-between">
                                    <div className="font-semibold text-gray-900 dark:text-white">Quick actions</div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handleLike}
                                            className={`p-2 rounded-full border ${isLiked ? 'bg-red-50 text-red-600 border-red-200' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'}`}
                                            title="Like"
                                        >
                                            <Heart className={`h-5 w-5 ${isLiked ? 'fill-red-500' : ''}`} />
                                        </button>
                                        <button
                                            onClick={handleBookmark}
                                            className={`p-2 rounded-full border ${isBookmarked ? 'bg-amber-50 text-amber-600 border-amber-200' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'}`}
                                            title="Bookmark"
                                        >
                                            <Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-amber-500' : ''}`} />
                                        </button>
                                        <button
                                            onClick={() => setIsSharing((v) => !v)}
                                            className="p-2 rounded-full border text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700"
                                            title="Share"
                                        >
                                            <Share2 className="h-5 w-5" />
                                        </button>
                                    </div>
                                </div>
                                <div className="mt-3">
                                    <ShareMenu visible={isSharing} onShare={handleShare} copied={copied} />
                                </div>
                            </div>

                            {/* Table of Contents */}
                            {toc.length > 0 && (
                                <div className="rounded-xl border bg-white dark:bg-gray-800 shadow p-4">
                                    <div className="font-semibold text-gray-900 dark:text-white mb-3">On this page</div>
                                    <nav className="space-y-1">
                                        {toc.map((item) => (
                                            <a
                                                key={item.id}
                                                href={`#${item.id}`}
                                                className={`block text-sm rounded px-2 py-1 transition-colors ${
                                                    activeHeading === item.id
                                                        ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                                                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
                                                } ${item.level === 'h3' ? 'ml-3' : ''}`}
                                            >
                                                {item.text}
                                            </a>
                                        ))}
                                    </nav>
                                </div>
                            )}
                        </div>
                    </aside>
                </div>
            </div>

            {/* FloatingActions retained if you still want it */}
            <FloatingActions
                isLiked={isLiked}
                isBookmarked={isBookmarked}
                onLike={handleLike}
                onBookmark={handleBookmark}
                onShare={() => setIsSharing(true)}
            />
        </div>
    );
};