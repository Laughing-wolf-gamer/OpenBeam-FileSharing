import React, { useState, useEffect, useMemo } from 'react'; // ensure useMemo imported
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
	ArrowLeft,
	Eye,
	Heart,
	Share2,
	Bookmark,
	Tag,
	MessageCircle,
	Copy,
	Check,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBlogBySlug, incrementMetric, updateBookMark, fetchComments, addComment, likeCommentRemote, clearSelected } from '../store-slice/blog-slice';
import logger from '../utils/logger.utils';
import { BlogSEO } from '../hooks/BlogSeo';
import { useAuth } from '../contexts/AuthContext';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import LoadingSpinner from '../components/overlays/LoadingSpinner';



export const BlogDetailsPage = () => {
	const { id } = useParams();
	const{user} = useAuth();
	const {
		isLoading:loading,
		selectedBlog:post,
		relatedBlogs:relatedPosts,
	} = useSelector(state => state.blogs);
	const commentsState = useSelector(s => post? s.blogs.comments[post._id]: null);
	const rootComments = commentsState?.root?.items || [];
	const rootLoading = commentsState?.root?.loading;

	
	const dispatch = useDispatch();
	const navigate = useNavigate();
	const [categories, setCategories] = useState([]);
	const [newComment, setNewComment] = useState('');
	const [isLiked, setIsLiked] = useState(false);
	const [isBookmarked, setIsBookmarked] = useState(false);
	const [isSharing, setIsSharing] = useState(false);
	const [copied, setCopied] = useState(false);
	const [readingProgress, setReadingProgress] = useState(0);
	const [replyBoxOpen, setReplyBoxOpen] = useState(null);              // commentId | null
	const [replyText, setReplyText] = useState('');
	const [openReplies, setOpenReplies] = useState({});                  // { commentId: true }
	const byParent = commentsState?.byParent || {};

	// Mock API call to fetch blog post details
	useEffect(() => {
		dispatch(fetchBlogBySlug(id))
	}, []);
	useEffect(()=>{
		if(post?._id){
			dispatch(fetchComments({ blogId: post._id, page:1, limit:20 }));
		}
	},[post?._id, dispatch]);
	// Open social media profile in new tab (normalizes handle-only inputs)
	const openSocial = (platform) => {
		if(!post?.author?.socialLinks) return;
		let raw = post.author.socialLinks[platform];
		if(!raw) return;
		// Trim
		raw = raw.trim();
		const isFull = /^https?:\/\//i.test(raw);
		let url = raw;
		if(!isFull){
			if(platform === 'twitter'){
				// Accept @handle or handle
				const handle = raw.replace(/^@/,'')
				url = `https://twitter.com/${handle}`;
			}else if(platform === 'instagram'){
				const handle = raw.replace(/^@/,'')
				url = `https://instagram.com/${handle}`;
			}else if(platform === 'linkedin'){
				// Accept company/ or in/ paths or plain handle
				if(/^in\//i.test(raw) || /^company\//i.test(raw)){
					url = `https://www.linkedin.com/${raw}`;
				}else{
					url = `https://www.linkedin.com/in/${raw}`;
				}
			}
		}
		window.open(url, '_blank', 'noopener,noreferrer');
	};

	// Reading progress tracking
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
			
			if (scrollTop < articleStart) {
				setReadingProgress(0);
			} else if (scrollTop > articleEnd) {
				setReadingProgress(100);
			} else {
				const progress = ((scrollTop - articleStart) / (articleEnd - articleStart)) * 100;
				setReadingProgress(Math.max(0, Math.min(100, progress)));
			}
		};

		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	const getCategoryColor = (color) => {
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
	};

	const handleLike = () => {
		if (!post) return;
		dispatch(incrementMetric({ id: post._id, field: 'likes' }));
		setIsLiked(!isLiked);
	};
	useEffect(()=>{
		if(post){
			setIsBookmarked(post.isBookmarked);
		}
	},[post])

	const handleBookmark = () => {
		setIsBookmarked(!isBookmarked);
		dispatch(updateBookMark(post._id));
	};

	const handleShare = async (platform) => {
		if (!post) return;
		
		const url = window.location.href;
		const title = post.title;
		const text = post.excerpt;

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
			try {
				await navigator.share({ title, text, url });
			} catch (error) {
				logger.error('Share cancelled');
			}
		}

		// Increment share count
		dispatch(incrementMetric({ id: post._id, field: 'shares' }));
	};

	

	const handleCommentSubmit = () => {
		if(!newComment.trim() || !post) return;
		dispatch(addComment({
			blogId: post._id,
			content: newComment.trim(),
			authorName: 'Guest',
			authorAvatar: 'https://placehold.co/64',
			parent: null
		}));
		setNewComment('');
	};

	const handleCommentLike = (commentId) => {
		dispatch(likeCommentRemote(commentId));
	};

	// Load replies on demand
	const loadReplies = (commentId) => {
		if(openReplies[commentId]) {
			// collapse
			setOpenReplies(o=>({ ...o, [commentId]: false }));
			return;
		}
		dispatch(fetchComments({ blogId: post._id, parent: commentId, page:1, limit:50 }))
			.then(()=> setOpenReplies(o=>({ ...o, [commentId]: true })));
	};

	// Submit reply
	const submitReply = (parentId) => {
		if(!replyText.trim()) return;
		dispatch(addComment({
			blogId: post._id,
			parent: parentId,
			content: replyText.trim(),
			authorName: 'Guest',
			authorAvatar: 'https://placehold.co/48'
		}));
		setReplyText('');
		setReplyBoxOpen(null);
	};

	// Helper to derive a short readable title from a raw URL
	const deriveLinkTitle = (raw) => {
		try {
			const u = new URL(raw);
			const host = u.hostname.replace(/^www\./,'')
			const seg = u.pathname.split('/').filter(Boolean)[0]
			if (seg && seg.length <= 20) return `${host}/${seg}`;
			return host;
		} catch {
			return raw;
		}
	};

	// Process post.content so:
	// 1. Plain text URLs become clickable links with a derived short title (bold + blue)
	// 2. <a> tags whose text is exactly the URL (or starts with it) get their text replaced by a short title
	const processedContent = useMemo(() => {
		if (!post?.content) return '';
		// Avoid running in non-browser environments
		if (typeof window === 'undefined') return post.content;

		const URL_REGEX = /https?:\/\/[^\s<>")']+/gi;
		const SKIP_TAGS = new Set(['CODE','PRE','SCRIPT','STYLE']);

		const wrapper = document.createElement('div');
		wrapper.innerHTML = post.content;

		const walk = (node) => {
			if (node.nodeType === Node.TEXT_NODE) {
				const text = node.textContent;
				if (!text || !URL_REGEX.test(text)) {
					URL_REGEX.lastIndex = 0;
					return;
				}
				URL_REGEX.lastIndex = 0;
				const frag = document.createDocumentFragment();
				let last = 0;
				let m;
				while ((m = URL_REGEX.exec(text)) !== null) {
					const url = m[0];
					if (m.index > last) {
						frag.appendChild(document.createTextNode(text.slice(last, m.index)));
					}
					const a = document.createElement('a');
					a.href = url;
					a.target = '_blank';
					a.rel = 'noopener noreferrer';
					a.className = 'font-semibold text-blue-600 px-1 rounded hover:underline';
					a.textContent = deriveLinkTitle(url);
					frag.appendChild(a);
					last = m.index + url.length;
				}
				if (last < text.length) {
					frag.appendChild(document.createTextNode(text.slice(last)));
				}
				node.parentNode.replaceChild(frag, node);
				return;
			}
			if (node.nodeType === Node.ELEMENT_NODE) {
				if (SKIP_TAGS.has(node.tagName)) return;
				if (node.tagName === 'A') {
					const href = node.getAttribute('href');
					if (href) {
						const text = node.textContent.trim();
						// If the text is the raw URL (or begins with it), replace with title
						if (text === href || text.startsWith(href.slice(0, 20))) {
							node.textContent = node.getAttribute('data-link-title')
								|| deriveLinkTitle(href);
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
	}, [post?.content]);

	// Responsive: Adjust categories and layout for mobile
	useEffect(() => {
		if (post?.category && !categories.some(c => c.id === post.category)) {
			setCategories(prev => [...prev, { id: post.category, color: 'pink' }]);
		}
	}, [post?.category]);

	if (loading) {
		return<LoadingSpinner/>
	}

	if (!post) {
		return (
			<div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
				<h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Post Not Found</h1>
				<p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
					The blog post you're looking for doesn't exist or has been removed.
				</p>
				<div className="mt-8">
					<Button onClick={() => navigate('/blog')}>
						Back to Blog
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="bg-gray-50 dark:bg-gray-900 relative min-h-screen">
			<BlogSEO post={post}/>
			{/* Reading Progress Bar */}
			<div className="fixed top-0 left-0 w-full h-1 bg-gray-200 dark:bg-gray-700 z-50">
				<div
					className="h-full bg-primary-600 transition-all duration-150"
					style={{ width: `${readingProgress}%` }}
				/>
			</div>

			{/* Back Button - Responsive */}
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
				{/* Article Header */}
				<header className="mb-8">
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-center mb-8"
					>
						{/* Category and Meta Info */}
						<div className="flex flex-wrap items-center justify-center space-x-2 sm:space-x-4 mb-4">
							<span className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${
								getCategoryColor(categories.find(c => c.id === post.category)?.color || 'pink')
							}`}>
								{post.category}
							</span>
							<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">•</span>
							<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
								{post.readTime} min read
							</span>
							<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">•</span>
							<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
								{new Date(post.createdAt).toLocaleDateString()}
							</span>
						</div>

						{/* Title */}
						<h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white leading-tight mb-4 sm:mb-6 break-words">
							{post.title}
						</h1>

						{/* Excerpt */}
						<p className="text-base sm:text-xl text-gray-600 dark:text-gray-300 leading-relaxed max-w-3xl mx-auto break-words">
							{post.excerpt}
						</p>
					</motion.div>

					{/* Author Info */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4"
					>
						<div className="flex items-center space-x-3 sm:space-x-4">
							<LazyLoadImage
								effect='blur'
								src={post.author.avatar}
								alt={post.author.name}
								className="h-10 w-10 sm:h-12 sm:w-12 rounded-full"
							/>
							<div>
								<p className="text-base sm:text-lg font-medium text-gray-900 dark:text-white">
									{post.author.name}
								</p>
								<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
									{post?.author?.bio?.slice(0, 60)}{post?.author?.bio?.length > 60 ? '...' : ''}
								</p>
								<div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 mt-1">
									<span>{post.author.totalPosts} posts</span>
									<span>•</span>
									<span>{post.author.followers.toLocaleString()} followers</span>
								</div>
							</div>
						</div>

						{/* Social Actions - Responsive */}
						<div className="flex items-center space-x-2">
							<Button
								variant="ghost"
								size="sm"
								onClick={handleLike}
								className={isLiked ? 'text-red-600' : ''}
							>
								<Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
								<span className="ml-1">{post.likes}</span>
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={handleBookmark}
								className={isBookmarked ? 'text-primary-600' : ''}
							>
								<Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-current' : ''}`} />
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={() => setIsSharing(!isSharing)}
							>
								<Share2 className="h-5 w-5" />
								<span className="ml-1">{post.shares}</span>
							</Button>
						</div>
					</motion.div>

					{/* Share Menu */}
					{isSharing && (
						<motion.div
							initial={{ opacity: 0, y: -10 }}
							animate={{ opacity: 1, y: 0 }}
							className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700"
						>
							<h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Share this article</h3>
							<div className="flex flex-wrap gap-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() => handleShare('twitter')}
									leftIcon={<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>}
								>
									Twitter
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => handleShare('instagram')}
									leftIcon={<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>}
								>
									Instagram
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => handleShare('linkedin')}
									leftIcon={<svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-linkedin-icon lucide-linkedin"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>}
								>
									LinkedIn
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => handleShare('copy')}
									leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
								>
									{copied ? 'Copied!' : 'Copy Link'}
								</Button>
							</div>
						</motion.div>
					)}

					{/* Featured Image - Responsive */}
					<motion.div
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ delay: 0.2 }}
						className="mb-8 w-full flex justify-center"
					>
						<LazyLoadImage
							src={post.coverImage}
							alt={post.title}
							className="w-full h-max sm:h-64 md:h-96 lg:h-max object-cover rounded-lg shadow-lg border border-gray-200 dark:border-gray-700"
							effect='blur'
						/>
					</motion.div>
				</header>

				{/* Article Content */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.3 }}
					id="article-content"
					className="prose prose-base sm:prose-lg prose-gray dark:prose-invert max-w-none dark:text-white mb-12 break-words"
					dangerouslySetInnerHTML={{ __html: processedContent }}
				/>

				{/* Gallery - Responsive grid and horizontal scroll for mobile */}
				{Array.isArray(post.gallery) && post.gallery.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.35 }}
						className="mb-12"
					>
						<h1 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
							Gallery
						</h1>
						<div className="md:grid gap-4 grid-cols-1 sm:grid-cols-2 hidden lg:grid-cols-3 w-full">
							{post.gallery.map((media, i) => {
								const url = typeof media === 'string' ? media : media.url;
								const isVideo = url.match(/\.(mp4|webm|ogg)$/i) || (media.type && media.type.startsWith('video'));
								return (
									<div
										key={i}
										className="relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800"
									>
										{isVideo ? (
											<video
												src={url}
												controls
												className="h-40 sm:h-56 w-full object-cover group-hover:scale-105 transition-transform duration-300"
											/>
										) : (
											<LazyLoadImage
												src={url}
												alt={typeof media === 'string' ? `Blog Gallery image ${i+1}` : (media.alt || `Gallery image ${i+1}`)}
												className="h-40 sm:h-56 w-full object-cover group-hover:scale-105 transition-transform duration-300"
												effect='blur'
											/>
										)}
										{(typeof media !== 'string' && media.caption) && (
											<div className="absolute bottom-0 inset-x-0 bg-black/50 backdrop-blur-sm text-xs text-gray-100 px-2 py-1">
												{media.caption}
											</div>
										)}
									</div>
								);
							})}
						</div>
						{/* Mobile horizontal scroll */}
						<div className="mt-4 -mx-2 px-2 overflow-x-auto flex gap-4 sm:hidden w-full">
							{post.gallery.map((img, i) => {
								const url = typeof img === 'string' ? img : img.url;
								const isVideo = url.match(/\.(mp4|webm|ogg)$/i) || (img.type && img.type.startsWith('video'));
								return (
									<div key={`h-${i}`} className="min-w-[180px] relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
										{isVideo ? (
											<video
												src={url}
												controls
												className="h-32 w-full object-cover"
											/>
										) : (
											<LazyLoadImage
												src={url}
												alt={typeof img === 'string' ? `Gallery image ${i+1}` : (img.alt || `Gallery image ${i+1}`)}
												className="h-32 w-full object-cover"
												effect='blur'
											/>
										)}
									</div>
								);
							})}
						</div>
					</motion.div>
				)}

				{/* Tags - Responsive */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.4 }}
					className="mb-8"
				>
					<h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Tags</h3>
					<div className="flex flex-wrap gap-2">
						{post.tags.map((tag, index) => (
							<span
								key={index}
								className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer transition-colors"
							>
								<Tag className="h-3 w-3 mr-1" />
								{tag}
							</span>
						))}
					</div>
				</motion.div>

				{/* Article Stats - Responsive grid */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.5 }}
					className="mb-12 p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
				>
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
						<div>
							<Eye className="h-6 w-6 text-gray-400 mx-auto mb-2" />
							<p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{post.views.toLocaleString()}</p>
							<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Views</p>
						</div>
						<div>
							<Heart className="h-6 w-6 text-gray-400 mx-auto mb-2" />
							<p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{post.likes}</p>
							<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Likes</p>
						</div>
						<div>
							<Share2 className="h-6 w-6 text-gray-400 mx-auto mb-2" />
							<p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{post.shares}</p>
							<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Shares</p>
						</div>
						<div>
							<MessageCircle className="h-6 w-6 text-gray-400 mx-auto mb-2" />
							<p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{rootComments?.length}</p>
							<p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Comments</p>
						</div>
					</div>
				</motion.div>

				{/* Author Bio - Responsive */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.6 }}
					className="mb-12"
				>
					<Card>
						<CardContent className="p-4 sm:p-6">
							<div className="flex flex-col sm:flex-row items-start space-y-3 sm:space-y-0 sm:space-x-4">
								<LazyLoadImage
									src={post?.author?.avatar}
									alt={post?.author?.name}
									className="h-12 w-12 sm:h-16 sm:w-16 rounded-full"
									effect='blur'
								/>
								<div className="flex-1">
									<h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2">
										About {post.author.name}
									</h3>
									<p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mb-4">
										{post.author.bio}
									</p>
									<div className="flex items-center space-x-3">
										{post?.author?.socialLinks?.twitter && (
											<button
												type="button"
												onClick={()=>openSocial('twitter')}
												className="text-gray-500 hover:text-blue-500 transition-colors"
												aria-label="Open Twitter profile"
											>
												<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-twitter-icon lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
											</button>
										)}
										{post?.author?.socialLinks?.instagram && (
											<button
												type="button"
												onClick={()=>openSocial('instagram')}
												className="text-gray-500 hover:text-pink-500 transition-colors"
												aria-label="Open Instagram profile"
											>
												<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-instagram-icon lucide-instagram"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
											</button>
										)}
										{post?.author?.socialLinks?.linkedin && (
											<button
												type="button"
												onClick={()=>openSocial('linkedin')}
												className="text-gray-500 hover:text-blue-600 transition-colors"
												aria-label="Open LinkedIn profile"
											>
												<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-linkedin-icon lucide-linkedin"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
											</button>
										)}
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</motion.div>

				{/* Comments Section - Responsive */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.7 }}
					className="mb-12"
				>
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center">
								<MessageCircle className="h-6 w-6 mr-2" />
								Comments ({rootComments?.length})
							</CardTitle>
						</CardHeader>
						<CardContent>
							{/* Add Comment */}
							<div className="mb-6">
								<div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
									<LazyLoadImage
										src={user?.profileImage || 'https://placehold.co/40'}
										alt="Your avatar"
										className="h-8 w-8 sm:h-10 sm:w-10 rounded-full"
										effect='blur'
									/>
									<div className="flex-1">
										<textarea
											value={newComment}
											onChange={(e) => setNewComment(e.target.value)}
											placeholder="Share your thoughts..."
											rows={3}
											className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white"
										/>
										<div className="mt-2 flex justify-end">
											<Button
												onClick={handleCommentSubmit}
												disabled={!newComment.trim()}
												leftIcon={<MessageCircle className="h-4 w-4" />}
											>
												Post Comment
											</Button>
										</div>
									</div>
								</div>
							</div>

							{/* Comments List */}
							<div className="space-y-6">
								{rootLoading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading comments...</p>}
								{!rootLoading && rootComments.length === 0 && (
									<p className="text-sm text-gray-500 dark:text-gray-400">No comments yet. Be the first.</p>
								)}
								{rootComments.map((comment, index) => {
									const repliesBucket = byParent[comment._id];
									const replies = repliesBucket?.items || [];
									const repliesLoading = repliesBucket?.loading;
									const isOpen = !!openReplies[comment._id];
									return (
										<motion.div
											key={comment._id}
											initial={{ opacity: 0, y: 20 }}
											animate={{ opacity: 1, y: 0 }}
											transition={{ delay: index * 0.05 }}
											className="border-b border-gray-200 dark:border-gray-700 pb-6 last:border-b-0"
										>
											<div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
												<LazyLoadImage
													src={comment.authorAvatar || 'https://placehold.co/40'}
													alt={comment.authorName}
													className="h-8 w-8 sm:h-10 sm:w-10 rounded-full"
													effect='blur'
												/>
												<div className="flex-1">
													<div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2">
														<p className="font-medium text-gray-900 dark:text-white">
															{comment.authorName}
														</p>
														<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
															{new Date(comment.createdAt).toLocaleDateString()
															}
														</span>
													</div>
													<p className="text-gray-700 dark:text-gray-300 mb-3 text-sm sm:text-base">
														{comment.content}
													</p>
													<div className="flex items-center space-x-4 text-xs sm:text-sm">
														<button
															onClick={() => handleCommentLike(comment._id)}
															className="flex items-center space-x-1 text-gray-500 hover:text-red-600 transition"
														>
															<Heart className="h-4 w-4" />
															<span>{comment.likes}</span>
														</button>
														<button
															onClick={()=> setReplyBoxOpen(replyBoxOpen===comment._id? null : comment._id)}
															className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
														>
															Reply
														</button>
														{(comment.repliesCount || 0) > 0 && (
															<button
																onClick={()=> loadReplies(comment._id)}
																className="text-primary-600 hover:underline"
															>
																{isOpen ? 'Hide' : 'View'} {comment.repliesCount} repl{comment.repliesCount===1?'y':'ies'}
															</button>
														)}
													</div>

													{/* Reply box */}
													{replyBoxOpen === comment._id && (
														<div className="mt-4">
															<textarea
																value={replyText}
																onChange={e=>setReplyText(e.target.value)}
																rows={2}
																className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-xs sm:text-sm"
																placeholder="Write a reply..."
															/>
															<div className="mt-2 flex gap-2 justify-end">
																<Button
																	variant="outline"
																	size="sm"
																	onClick={()=> { setReplyBoxOpen(null); setReplyText(''); }}
																>Cancel</Button>
																<Button
																	size="sm"
																	disabled={!replyText.trim()}
																	onClick={()=> submitReply(comment._id)}
																>Reply</Button>
															</div>
														</div>
													)}

													{/* Replies */}
													{isOpen && (
														<div className="mt-4 ml-4 sm:ml-6 border-l border-gray-200 dark:border-gray-700 pl-2 sm:pl-4 space-y-4">
															{repliesLoading && (
																<p className="text-xs text-gray-500 dark:text-gray-400">Loading replies...</p>
															)}
															{!repliesLoading && replies.length === 0 && (
																<p className="text-xs text-gray-500 dark:text-gray-400">No replies yet.</p>
															)}
															{replies.map(r=>(
																<div key={r._id} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
																	<LazyLoadImage
																		src={r.authorAvatar || 'https://placehold.co/32'}
																		alt={r.authorName}
																		className="h-7 w-7 sm:h-8 sm:w-8 rounded-full"
																		effect='blur'
																	/>
																	<div className="flex-1">
																		<div className="flex items-center gap-x-2 mb-1">
																			<p className="font-medium text-gray-900 dark:text-white text-xs sm:text-sm">
																				{r.authorName}
																			</p>
																			<span className="text-xs text-gray-500 dark:text-gray-400">
																				{new Date(r.createdAt).toLocaleDateString()}
																			</span>
																		</div>
																		<p className="text-gray-700 dark:text-gray-300 text-xs sm:text-sm mb-2">
																			{r.content}
																		</p>
																		<button
																			onClick={()=> handleCommentLike(r._id)}
																			className="flex items-center space-x-1 text-xs text-gray-500 hover:text-red-600 transition"
																		>
																			<Heart className="h-3 w-3" />
																			<span>{r.likes}</span>
																		</button>
																	</div>
																</div>
															))}
														</div>
													)}
												</div>
											</div>
										</motion.div>
									);
								})}
							</div>
						</CardContent>
					</Card>
				</motion.div>

				{relatedPosts.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.8 }}
					>
						<h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-6">Related Blogs</h2>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
							{relatedPosts.map((relatedPost, index) => (
								<motion.div
									key={relatedPost._id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ delay: 0.1 * index }}
									className="group cursor-pointer"
									onClick={() => (navigate(`/blog/${relatedPost.slug}`),dispatch(fetchBlogBySlug(relatedPost.slug)))}
								>
									<Card className="overflow-hidden hover:shadow-lg transition-shadow">
										<div className="relative aspect-video">
											<LazyLoadImage
												src={relatedPost.coverImage}
												alt={relatedPost.title}
												className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
												effect='blur'
											/>
										</div>
										<CardContent className="p-4 sm:p-6">
											<div className="flex items-center space-x-2 mb-3">
												<span className={`px-2 py-1 rounded-full text-xs font-medium ${
													getCategoryColor(categories.find(c => c.id === relatedPost.category)?.color || 'pink')
												}`}>
													{relatedPost.category}
												</span>
												<span className="text-xs text-gray-500">•</span>
												<span className="text-xs text-gray-500">{relatedPost.readTime} min read</span>
											</div>
											<h1 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">
												{relatedPost.title}
											</h1>
											<p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm line-clamp-3 mb-4">
												{relatedPost.excerpt}
											</p>
											<div className="flex items-center justify-between">
												<div className="flex items-center space-x-2">
													<LazyLoadImage
														src={relatedPost.author.avatar}
														alt={relatedPost.author.name}
														className="h-5 w-5 sm:h-6 sm:w-6 rounded-full"
														effect='blur'
													/>
													<span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
														{relatedPost.author.name}
													</span>
												</div>
												<div className="flex items-center space-x-3 text-xs text-gray-500">
													<span className="flex items-center">
														<Eye className="h-3 w-3 mr-1" />
														{relatedPost.views}
													</span>
													<span className="flex items-center">
														<Heart className="h-3 w-3 mr-1" />
														{relatedPost.likes}
													</span>
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							))}
						</div>
					</motion.div>
				)}
			</article>

			{/* Floating Action Bar - Responsive */}
			<div className="fixed bottom-4 right-2 sm:bottom-6 sm:right-6 flex flex-col space-y-2 z-40 w-auto">
				<Button
					variant="primary"
					className="rounded-full shadow-lg"
					onClick={handleLike}
					aria-label={isLiked ? "Unlike" : "Like"}
				>
					<Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
				</Button>

				<Button
					variant="outline"
					className="rounded-full shadow-lg bg-white dark:bg-gray-800"
					onClick={handleBookmark}
					aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
				>
					<Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-current text-primary-600' : ''}`} />
				</Button>

				<Button
					variant="outline"
					className="rounded-full shadow-lg bg-white dark:bg-gray-800"
					onClick={() => handleShare()}
					aria-label="Share"
				>
					<Share2 className="h-5 w-5" />
				</Button>
			</div>
		</div>
	);
};