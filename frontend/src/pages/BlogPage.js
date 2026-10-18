import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
	Search, Filter, Calendar, User, Clock, Eye, Heart, Bookmark, X, Grid, List,
	Shield, Zap, Layers, BookOpen, GitBranch, Activity,
	Lock,
	Compass,
	Share2,
	Archive,
	Users,
	Database
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent } from '../components/ui/Card';
import { trackClick, trackPageView } from '../utils/analytics';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllBlogs, incrementMetric, updateBookMark } from '../store-slice/blog-slice';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { useData } from '../contexts/DataContext';

const CATEGORY_META = [
	{ id: 'use-cases', name: 'Use Cases', icon: Layers, color: 'indigo' },
	{ id: 'encryption', name: 'Encryption', icon: Lock, color: 'red' },
	{ id: 'security', name: 'Security', icon: Shield, color: 'rose' },
	{ id: 'performance', name: 'Performance', icon: Zap, color: 'amber' },
	{ id: 'features', name: 'Features', icon: BookOpen, color: 'emerald' },
	{ id: 'changelog', name: 'Changelog', icon: GitBranch, color: 'violet' },
	{ id: 'guides', name: 'Guides', icon: Compass, color: 'blue' },
	{ id: 'quick-share', name: 'Quick Share', icon: Share2, color: 'cyan' },
	{ id: 'retention', name: 'Retention', icon: Archive, color: 'teal' },
	{ id: 'collaboration', name: 'Collaboration', icon: Users, color: 'fuchsia' },
	{ id: 'chunking', name: 'Chunking', icon: Database, color: 'orange' },
];
const COLOR_MAP = {
	indigo: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30',
	red: 'text-red-600 bg-red-100 dark:bg-red-900/30',
	amber: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',
	emerald: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30',
	violet: 'text-violet-600 bg-violet-100 dark:bg-violet-900/30',
	blue: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
};

export const BlogPage = () => {
	const{
		seoSettings
	} = useData();
	const {
		blogs: items,
		pagination,
	} = useSelector(state => state.blogs);

	const dispatch = useDispatch();
	const navigate = useNavigate();

	const [searchParams, setSearchParams] = useSearchParams();
	const initializedRef = useRef(false);

	// State (URL-synced)
	const [search, setSearch] = useState('');
	const [searchInput, setSearchInput] = useState('');
	const [category, setCategory] = useState('all');
	const [viewMode, setViewMode] = useState('grid');
	const [showFilters, setShowFilters] = useState(false);
	const [sortBy, setSortBy] = useState('latest');
	const [pageSize, setPageSize] = useState(10);
	const [currentPage, setCurrentPage] = useState(1);
	const [filters, setFilters] = useState({
		dateRange: { start: '', end: '' },
		author: '',
		contentTypes: [],
		minRead: '',
		maxRead: ''
	});

	// Parse query on first mount
	useEffect(() => {
		if (initializedRef.current) return;
		const qp = Object.fromEntries([...searchParams]);

		if (qp.q) setSearch(qp.q);
		if (qp.cat) setCategory(qp.cat);
		if (qp.sort) setSortBy(qp.sort);
		if (qp.view) setViewMode(qp.view === 'list' ? 'list' : 'grid');
		if (qp.p) setCurrentPage(Math.max(1, parseInt(qp.p)));
		if (qp.ps) setPageSize(Math.min(50, Math.max(5, parseInt(qp.ps))));
		setFilters(f => ({
			...f,
			author: qp.author || '',
			minRead: qp.min || '',
			maxRead: qp.max || '',
			dateRange: {
				start: qp.ds || '',
				end: qp.de || ''
			},
			contentTypes: qp.cts ? qp.cts.split(',').filter(Boolean) : []
		}));

		initializedRef.current = true;
	}, [searchParams]);

	// Build & sync URL query (all filters go into browser URL only)
	/* const syncQuery = () => {
        const qp = {};
        if (search) qp.q = search;
        if (category !== 'all') qp.cat = category;
        if (sortBy !== 'latest') qp.sort = sortBy;
        if (viewMode !== 'grid') qp.view = viewMode;
        if (currentPage !== 1) qp.p = currentPage;
        if (pageSize !== 10) qp.ps = pageSize;
        if (filters.author) qp.author = filters.author;
        if (filters.minRead) qp.min = filters.minRead;
        if (filters.maxRead) qp.max = filters.maxRead;
        if (filters.dateRange.start) qp.ds = filters.dateRange.start;
        if (filters.dateRange.end) qp.de = filters.dateRange.end;
        if (filters.contentTypes.length) qp.cts = filters.contentTypes.join(',');
        setSearchParams(qp, { replace: true });
    }; */
	const syncQuery = useCallback(() => {

		const qp = {};

		if (search) qp.q = search;
		if (category !== 'all') qp.cat = category;

		const newQuery =
			new URLSearchParams(qp).toString();

		const currentQuery =
			searchParams.toString();

		if (newQuery !== currentQuery) {
			setSearchParams(qp, { replace: true });
		}

	}, [
		search,
		category,
		searchParams,
		setSearchParams
	]);
	useEffect(() => {
		if (!initializedRef.current) return;
		syncQuery();
	}, [
		search,
		category,
		sortBy,
		viewMode,
		currentPage,
		pageSize,
		filters.author,
		filters.minRead,
		filters.maxRead,
		filters.dateRange.start,
		filters.dateRange.end,
		filters.contentTypes
	]);

	/* useEffect(() => {
		if (!initializedRef.current) return;
		dispatch(fetchAllBlogs({ page: currentPage, limit: pageSize }));
	}, [dispatch, currentPage, pageSize,searchParams]); */
	useEffect(() => {
		if (!initializedRef.current) return;

		dispatch(
			fetchAllBlogs({
				page: currentPage,
				limit: pageSize,
				search,
				category,
				sortBy,
				filters
			})
		);
	}, [
		dispatch,
		currentPage,
		pageSize,
		search,
		category,
		sortBy,
		filters
	]);

	useEffect(() => {
		trackPageView({ section: 'knowledge-center' });
	}, []);
	const featured = useMemo(() => {
		if (!items) return [];

		return items
			.filter(p => p.isFeatured)
			.slice(0, 6);

	}, [items]);

	const setFilter = (k, v) => setFilters(p => ({ ...p, [k]: v }));

	const clearFilters = () => {
		setFilters({ dateRange: { start: '', end: '' }, author: '', contentTypes: [], minRead: '', maxRead: '' });
		setCategory('all');
		setSearch('');
		setSortBy('latest');
		setCurrentPage(1);
	};
	useEffect(() => {
		const timer = setTimeout(() => {
			setSearch(searchInput);
			setCurrentPage(1);
		}, 400);

		return () => clearTimeout(timer);

	}, [searchInput]);

	const hasActiveFilters = useMemo(() => {
		return (
			category !== 'all' ||
			search ||
			filters.dateRange.start ||
			filters.dateRange.end ||
			filters.author ||
			filters.contentTypes.length ||
			filters.minRead ||
			filters.maxRead ||
			sortBy !== 'latest'
		);
	}, [category, search, filters, sortBy]);

	// Use server-provided items directly
	const data = useMemo(()=>{return items || []},[items]);

	const toggleBookmark = useCallback(
		id => dispatch(updateBookMark(id)),
		[dispatch]
	);
	const like = useCallback(
		id => {
			dispatch(
				incrementMetric({
					id,
					field: 'likes'
				})
			);

			trackClick('content.like', { id });
		},
		[dispatch]
	);

	const categoryColorMap = useMemo(() => {
		const map = {};

		CATEGORY_META.forEach(cat => {
			map[cat.id] = COLOR_MAP[cat.color];
		});

		return map;

	}, []);
	const categoryColor = id => categoryColorMap[id] || COLOR_MAP.indigo;

	// Pagination strictly from server response
	const { total, totalPages } = useMemo(() => {

		const total =
			pagination?.total ?? data.length;

		const totalPages =
			pagination?.pages ??
			Math.max(1, Math.ceil(total / pageSize));

		return {
			total,
			totalPages
		};

	}, [pagination, data.length, pageSize]);

	const changePage = useCallback(
		p => {
			if (p < 1 || p > totalPages) return;
			setCurrentPage(p);
		},
		[totalPages]
	);
	return (
		<div className='bg-gray-50 dark:bg-gray-900 min-h-screen'>
			<div className="py-10 max-w-full md:max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 w-full">
				<SEOManager
					title={
						seoSettings?.BlogPageSeo?.title ||
						'Openbeam-Knowledge Center'
					}
					description={
						seoSettings?.BlogPageSeo?.description ||
						'Explore expert guides, cybersecurity insights, performance optimization tips, and product release updates. Learn how to securely share files online with end-to-end encryption and ephemeral delivery.'
					}
					keywords={
						seoSettings?.BlogPageSeo?.keywords ||
						"cybersecurity guides, performance optimization, file sharing security, end-to-end encryption, ephemeral file delivery, Openbeam blog"
					}
					pageType='website'
					canonical={
						seoSettings?.BlogPageSeo?.canonical ||
						`${CLIENT_URL}/blog`
					}
				/>
				{/* Header */}
				<section className="text-center mb-12" aria-labelledby="knowledge-center-heading">
					<h1
						id="knowledge-center-heading"
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
					>
						Secure File Sharing Knowledge Center
					</h1>
					<h3
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.1 }}
						className="mt-4 text-lg text-gray-600 dark:text-gray-300 max-w-3xl mx-auto"
					>
						Explore expert guides, cybersecurity insights, performance optimization tips, 
						and product release updates. Learn how to securely share files online 
						with <strong>end-to-end encryption</strong> and <strong>ephemeral delivery</strong>.
					</h3>
				</section>

				{featured.length > 0 && (
					<div className="mb-12">
						<h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">Featured</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
							{featured.map((post, i) => (
								<motion.div
									key={post._id}
									initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
									className="group cursor-pointer"
									onClick={() => {
										trackClick('content.open', { id: post._id, featured: true });
										navigate(`/blog/${post.slug}`);
									}}
								>
									<Card className="overflow-hidden hover:shadow-lg transition-shadow">
										<div className="relative aspect-video">
											<img
												loading='lazy' 
												src={post.coverImage} 
												alt={post.title}
												className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
											<div className="absolute top-3 left-3">
												<span className="bg-primary-600 text-white px-2 py-1 rounded-full text-xs font-medium">
													Featured
												</span>
											</div>
											<div className="absolute top-3 right-3">
												<button
													onClick={e => { e.stopPropagation(); toggleBookmark(post._id); }}
													className="p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white transition"
												>
													<Bookmark className={`h-4 w-4 ${post.bookmarked ? 'fill-current text-primary-600' : 'text-gray-600'}`} />
												</button>
											</div>
										</div>
										<CardContent className="p-5">
											<div className="flex items-center gap-2 mb-3 text-xs">
												<span className={`px-2 py-0.5 rounded-full font-medium ${categoryColor(post.category)}`}>
													{CATEGORY_META.find(c => c.id === post.category)?.name}
												</span>
												<span className="text-gray-400">&bull;</span>
												<span className="text-gray-500 dark:text-gray-400">{post.readTime} min read</span>
											</div>
											<h3 className="text-lg font-semibold text-gray-900 dark:text-white line-clamp-2">{post.title}</h3>
											<p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-3">{post.excerpt}</p>
											<div className="mt-4 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
												<div className="flex items-center gap-2">
													<span>{post.author.name}</span>
													<span>&middot;</span>
													<time dateTime={post.publishedAt}>{new Date(post.publishedAt).toLocaleDateString()}</time>
												</div>
												<div className="flex items-center gap-3">
													<span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.views}</span>
													<button
														onClick={e => { e.stopPropagation(); like(post._id); }}
														className="flex items-center gap-1 hover:text-red-500"
													>
														<Heart className="h-3 w-3" />{post.likes}
													</button>
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							))}
						</div>
					</div>
				)}

				{/* Category Selector */}
				<div className="mb-10 flex flex-wrap gap-3">
					<button
						onClick={() => { setCategory('all'); setCurrentPage(1); }}
						className={`px-4 py-2 rounded-full text-sm font-medium transition ${
							category === 'all'
								? 'bg-primary-600 text-white'
								: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
						}`}
					>
						All
					</button>
					{CATEGORY_META.map(cat => {
						const Icon = cat.icon;
						return (
							<button
								key={cat.id}
								onClick={() => { setCategory(cat.id); setCurrentPage(1); }}
								className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-1 transition ${
									category === cat.id
										? 'bg-primary-600 text-white'
										: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
								}`}
							>
								<Icon className="h-4 w-4" />
								{cat.name}
							</button>
						);
					})}
				</div>

				{/* Search / Controls */}
				<Card className="mb-8">
					<CardContent className="p-6">
						<div className="flex flex-col lg:flex-row gap-4 w-full">
							<div className="flex-1">
								<Input
									placeholder="Search topics (e.g. encryption, chunk, expiry)…"
									value={searchInput}
									onChange={e => setSearchInput(e.target.value)}
									leftIcon={<Search className="h-5 w-5" />}
									fullWidth
								/>
							</div>
							<div className="flex gap-2">
								<select
									value={sortBy}
									onChange={e => setSortBy(e.target.value)}
									className="bg-white dark:bg-gray-800 border dark:text-white border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500"
								>
									<option value="latest">Latest</option>
									<option value="popular">Most Viewed</option>
									<option value="engagement">Most Liked</option>
								</select>
								<select
									value={pageSize}
									onChange={e => { setPageSize(parseInt(e.target.value)); setCurrentPage(1); }}
									className="bg-white dark:text-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-2 text-sm"
								>
									{[5,10,15,20,30].map(sz => <option key={sz} value={sz}>{sz}/page</option>)}
								</select>
								<Button
									variant={showFilters ? 'primary' : 'outline'}
									onClick={() => setShowFilters(!showFilters)}
									leftIcon={<Filter className="h-5 w-5" />}
								>
									Filters
									{hasActiveFilters && (
										<span className="ml-1 bg-primary-500 text-white text-[10px] rounded-full h-5 w-5 flex items-center justify-center">
											!
										</span>
									)}
								</Button>
								<div className="border-l dark:border-gray-700" />
								<Button
									variant={viewMode === 'grid' ? 'primary' : 'outline'}
									onClick={() => setViewMode('grid')}
								>
									<Grid className="h-5 w-5" />
								</Button>
								<Button
									variant={viewMode === 'list' ? 'primary' : 'outline'}
									onClick={() => setViewMode('list')}
								>
									<List className="h-5 w-5" />
								</Button>
							</div>
						</div>

						{showFilters && (
							<motion.div
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 space-y-6"
							>
								<div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
									<div>
										<label className="font-medium mb-2 flex items-center gap-1">
											<Calendar className="h-4 w-4" /> Date Range
										</label>
										<div className="space-y-2">
											<Input
												type="date"
												value={filters.dateRange.start}
												onChange={e => { setFilter('dateRange', { ...filters.dateRange, start: e.target.value }); setCurrentPage(1); }}
											/>
											<Input
												type="date"
												value={filters.dateRange.end}
												onChange={e => { setFilter('dateRange', { ...filters.dateRange, end: e.target.value }); setCurrentPage(1); }}
											/>
										</div>
									</div>
									<div>
										<label className="font-medium mb-2 flex items-center gap-1">
											<User className="h-4 w-4" /> Author
										</label>
										<Input
											value={filters.author}
											onChange={e => { setFilter('author', e.target.value); setCurrentPage(1); }}
											placeholder="Author name"
										/>
									</div>
									<div>
										<label className="font-medium mb-2 flex items-center gap-1">
											<Clock className="h-4 w-4" /> Read Time (min)
										</label>
										<div className="flex gap-2">
											<Input
												type="number"
												min="0"
												value={filters.minRead}
												onChange={e => { setFilter('minRead', e.target.value); setCurrentPage(1); }}
												placeholder="Min"
											/>
											<Input
												type="number"
												min="0"
												value={filters.maxRead}
												onChange={e => { setFilter('maxRead', e.target.value); setCurrentPage(1); }}
												placeholder="Max"
											/>
										</div>
									</div>
									<div>
										<label className="block font-medium mb-2">Content Types</label>
										<div className="flex flex-wrap gap-2">
											{['guide','article','release','caseStudy'].map(ct => {
												const active = filters.contentTypes.includes(ct);
												return (
													<button
														key={ct}
														onClick={() => {
															setFilter('contentTypes',
																active
																	? filters.contentTypes.filter(x => x !== ct)
																	: [...filters.contentTypes, ct]
															);
															setCurrentPage(1);
														}}
														className={`px-2 py-1 rounded text-xs border ${
															active
																? 'bg-primary-600 text-white border-primary-600'
																: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
														}`}
													>
														{ct}
													</button>
												);
											})}
										</div>
									</div>
								</div>
								<div className="flex justify-end">
									<Button
										variant="outline"
										onClick={clearFilters}
										disabled={!hasActiveFilters}
										leftIcon={<X className="h-4 w-4" />}
									>
										Clear Filters
									</Button>
								</div>
							</motion.div>
						)}
					</CardContent>
				</Card>

				{/* Active Filters tags */}
				{hasActiveFilters && (
					<div className="mb-6 flex flex-wrap gap-2 text-xs">
						<span className="text-gray-500 dark:text-gray-400">Active:</span>
						{category !== 'all' && (
							<span className="px-2 py-1 rounded bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 inline-flex items-center gap-1">
								Category: {CATEGORY_META.find(c => c.id === category)?.name}
								<button onClick={() => { setCategory('all'); setCurrentPage(1); }}><X className="h-3 w-3"/></button>
							</span>
						)}
						{search && (
							<span className="px-2 py-1 rounded bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 inline-flex items-center gap-1">
								Search: {search}
								<button onClick={() => { setSearch(''); setCurrentPage(1); }}>
									<X className="h-3 w-3"/>
								</button>
							</span>
						)}
						{filters.author && (
							<span className="px-2 py-1 rounded bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 inline-flex items-center gap-1">
								Author: {filters.author}
								<button onClick={() => { setFilter('author',''); setCurrentPage(1); }}>
									<X className="h-3 w-3"/>
								</button>
							</span>
						)}
						{filters.contentTypes.map(ct => (
							<span key={ct} className="px-2 py-1 rounded bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-200 inline-flex items-center gap-1">
							Type: {ct}
							<button
								onClick={() => {
									setFilter('contentTypes', filters.contentTypes.filter(x => x !== ct));
									setCurrentPage(1);
								}}
							><X className="h-3 w-3"/></button>
							</span>
						))}
					</div>
				)}

				{/* List */}
				<div className="mb-8">
					<div className="flex flex-col sm:flex-row items-center justify-between mb-5 gap-2">
						<h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
							{category === 'all' ? 'All BLOGS' : CATEGORY_META.find(c => c.id === category)?.name}
						</h2>
						<span className="text-sm text-gray-500 dark:text-gray-400">
							{total} item{total !== 1 && 's'}
						</span>
					</div>

					{data.length === 0 ? (
						<Card>
							<CardContent className="p-12 text-center">
								<Search className="h-10 w-10 text-gray-400 mx-auto mb-4" />
								<p className="text-gray-600 dark:text-gray-300 mb-2 font-medium">No results</p>
								<p className="text-sm text-gray-500 dark:text-gray-400">
									Adjust search, filters, or category to broaden your results.
								</p>
								{hasActiveFilters && (
									<Button variant="outline" className="mt-4" onClick={clearFilters}>
										Clear All
									</Button>
								)}
							</CardContent>
						</Card>
					) : viewMode === 'grid' ? (
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
							{data.map((post, index) => (
								<motion.div
									key={post._id}
									initial={{ opacity: 0, y: 18 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ delay: index * 0.05 }}
									className="group cursor-pointer"
									onClick={() => {
										trackClick('content.open', { id: post._id });
										navigate(`/blog/${post.slug}`);
									}}
								>
									<Card className="overflow-hidden hover:shadow-lg transition-shadow">
										<div className="relative aspect-video">
											<img
												src={post.coverImage}
												alt={post.title}
												className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
												loading='lazy'
											/>
											<div className="absolute top-3 right-3">
												<button
													onClick={e => { e.stopPropagation(); toggleBookmark(post._id); }}
													className="p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white transition"
												>
													<Bookmark className={`h-4 w-4 ${post.bookmarked ? 'fill-current text-primary-600' : 'text-gray-600'}`} />
												</button>
											</div>
										</div>
										<CardContent className="p-5">
											<div className="flex items-center gap-2 mb-3">
												<span className={`px-2 py-0.5 rounded-full text-xs font-medium ${categoryColor(post.category)}`}>
													{CATEGORY_META.find(c => c.id === post.category)?.name}
												</span>
												<span className="text-xs text-gray-500">{post.readTime}m</span>
											</div>
											<h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1 line-clamp-2">
												{post.title}
											</h3>
											<p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-3">
												{post.excerpt}
											</p>
											<div className="flex items-center justify-between">
												<span className="text-xs text-gray-500 dark:text-gray-400">{post.author.name}</span>
												<div className="flex items-center gap-3 text-xs text-gray-500">
													<span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.views}</span>
													<button
														onClick={e => { e.stopPropagation(); like(post._id); }}
														className="flex items-center gap-1 hover:text-red-500"
													><Heart className="h-3 w-3" />{post.likes}</button>
												</div>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							))}
						</div>
					) : (
						<div className="space-y-6">
							{data.map((post, index) => (
								<motion.div
									key={post._id}
									initial={{ opacity: 0, x: -18 }}
									animate={{ opacity: 1, x: 0 }}
									transition={{ delay: index * 0.04 }}
									className="group cursor-pointer"
									onClick={() => {
										trackClick('content.open', { id: post._id });
										navigate(`/blog/${post.slug}`);
									}}
								>
									<Card className="overflow-hidden hover:shadow-lg transition-shadow h-[340px] flex flex-col">
										<div className="md:flex h-full">
											<div className="md:w-1/3 h-full">
												<div className="relative h-full w-full flex items-center justify-center">
													<div className="w-full h-full aspect-square overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
														<img
															src={post.coverImage}
															alt={post.title}
															className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
															loading='lazy'
														/>
													</div>
												</div>
											</div>
											<CardContent className="md:w-2/3 p-6 flex flex-col h-full justify-between">
												<div>
													<div className="flex items-center gap-2 mb-2 text-xs">
														<span className={`px-2 py-0.5 rounded-full font-medium ${categoryColor(post.category)}`}>
															{CATEGORY_META.find(c => c.id === post.category)?.name}
														</span>
														<span className="text-gray-400">&bull;</span>
														<span className="text-gray-500">{post.readTime} min</span>
														<span className="text-gray-400">&bull;</span>
														<time className="text-gray-500" dateTime={post.publishedAt}>
															{new Date(post.publishedAt).toLocaleDateString()}
														</time>
													</div>
													<h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">{post.title}</h3>
													<p className="text-sm text-gray-600 dark:text-gray-300 mb-4 line-clamp-3">{post.excerpt}</p>
												</div>
												<div className="flex items-center justify-between mt-auto">
													<div className="flex items-center gap-3">
														<div>
															<p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">{post.author.name}</p>
															<p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">{post.author.bio}</p>
														</div>
													</div>
													<div className="flex items-center gap-4 text-xs text-gray-500">
														<button
															onClick={e => { e.stopPropagation(); like(post._id); }}
															className="flex items-center gap-1 hover:text-red-500"
														>
															<Heart className="h-4 w-4" />{post.likes}
														</button>
														<span className="flex items-center gap-1"><Eye className="h-4 w-4" />{post.views}</span>
														<button
															onClick={e => { e.stopPropagation(); toggleBookmark(post._id); }}
															className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition"
														>
															<Bookmark className={`h-4 w-4 ${post.bookmarked ? 'fill-current text-primary-600' : 'text-gray-500'}`} />
														</button>
													</div>
												</div>
											</CardContent>
										</div>
									</Card>
								</motion.div>
							))}
						</div>
					)}
				</div>

				{/* Pagination */}
				{totalPages > 1 && (
					<div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
						<div className="text-xs text-gray-500 dark:text-gray-400">
							Page {currentPage} of {totalPages} • {total} result{total !== 1 && 's'}
						</div>
						<div className="flex items-center gap-1 flex-wrap">
							<button
								onClick={() => changePage(currentPage - 1)}
								disabled={currentPage === 1}
								className="px-3 py-1.5 text-sm rounded border disabled:opacity-40 dark:border-gray-600"
							>Prev</button>
							{[...Array(totalPages)].map((_, i) => {
								const p = i + 1;
								const show =
									p === 1 ||
									p === totalPages ||
									Math.abs(p - currentPage) <= 1 ||
									(currentPage <= 3 && p <= 4) ||
									(currentPage >= totalPages - 2 && p >= totalPages - 3);
								if (!show) {
									if (p === 2 && currentPage > 4) return <span key="l-ell" className="px-2">…</span>;
									if (p === totalPages - 1 && currentPage < totalPages - 3) return <span key="r-ell" className="px-2">…</span>;
									return null;
								}
								return (
									<button
										key={p}
										onClick={() => changePage(p)}
										className={`px-3 py-1.5 text-sm rounded border dark:border-gray-600 ${
											p === currentPage
												? 'bg-primary-600 text-white border-primary-600'
												: 'hover:bg-gray-100 dark:hover:bg-gray-700'
										}`}
									>{p}</button>
								);
							})}
							<button
								onClick={() => changePage(currentPage + 1)}
								disabled={currentPage === totalPages}
								className="px-3 py-1.5 text-sm rounded border disabled:opacity-40 dark:border-gray-600"
							>Next</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
