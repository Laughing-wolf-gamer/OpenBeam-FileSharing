import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { Heart, Share2, Bookmark } from 'lucide-react';
import { LazyLoadImage } from 'react-lazy-load-image-component';

export const BlogHeader = memo(function BlogHeader({
    post,
    categories,
    getCategoryColor,
    isLiked,
    isBookmarked,
    onLike,
    onBookmark,
    onToggleShare
}) {
    return (
        <header className="mb-8">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
                <div className="flex flex-wrap items-center justify-center space-x-2 sm:space-x-4 mb-4">
                    <span className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${
                        getCategoryColor(categories.find(c => c.id === post.category)?.color || 'pink')
                    }`}>
                        {post.category}
                    </span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">•</span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{post.readTime} min read</span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">•</span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                </div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white leading-tight mb-4 sm:mb-6 break-words">
                    {post.title}
                </h1>
                <p className="text-base sm:text-xl text-gray-600 dark:text-gray-300 leading-relaxed max-w-3xl mx-auto break-words">
                    {post.excerpt}
                </p>
            </motion.div>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4"
            >
                <div className="flex items-center space-x-3 sm:space-x-4">
                    <LazyLoadImage
                        effect="blur"
                        src={post.author.avatar}
                        alt={post.author.name}
                        className="h-10 w-10 sm:h-12 sm:w-12 rounded-full"
                    />
                    <div>
                        <p className="text-base sm:text-lg font-medium text-gray-900 dark:text-white">{post.author.name}</p>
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
                <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm" onClick={onLike} className={isLiked ? 'text-red-600' : ''}>
                        <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                        <span className="ml-1">{post.likes}</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onBookmark} className={isBookmarked ? 'text-primary-600' : ''}>
                        <Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-current' : ''}`} />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onToggleShare}>
                        <Share2 className="h-5 w-5" />
                        <span className="ml-1">{post.shares}</span>
                    </Button>
                </div>
            </motion.div>
        </header>
    );
});