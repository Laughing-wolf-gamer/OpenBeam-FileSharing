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
import { BlogHeader } from '../components/blog/BlogHeader';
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
import { ArrowLeft } from 'lucide-react';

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
    }, [dispatch, post]);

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

            <article className="max-w-4xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-8 w-full">
                <BlogHeader
                    post={post}
                    categories={categories}
                    getCategoryColor={getCategoryColor}
                    isLiked={isLiked}
                    isBookmarked={isBookmarked}
                    onLike={handleLike}
                    onBookmark={handleBookmark}
                    onToggleShare={() => setIsSharing(v => !v)}
                />

                <ShareMenu visible={isSharing} onShare={handleShare} copied={copied} />

                <FeaturedMedia src={post.coverImage} alt={post.title} />

                <ArticleContent html={post.content} />

                <MediaGallery gallery={post.gallery} />

                <TagsList tags={post.tags} />

                <StatsStrip views={post.views} likes={post.likes} shares={post.shares} comments={rootComments?.length} />

                <AuthorBioCard author={post.author} />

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

                <RelatedPostsGrid
                    posts={relatedPosts}
                    categories={categories}
                    getCategoryColor={getCategoryColor}
                    onOpen={(slug) => { navigate(`/blog/${slug}`); dispatch(fetchBlogBySlug(slug)); }}
                />
            </article>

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