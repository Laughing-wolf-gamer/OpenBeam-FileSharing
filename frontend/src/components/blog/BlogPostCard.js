import React from 'react';
import { Eye, Heart, Bookmark } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { getTimeAgo } from '../../config';
const BlogPostCard = ({
    post,
    categoryMeta = [],
    onClick,
    onLike,
    onBookmark,
    showExcerpt = true,
    className = '',
}) => {
    const category = categoryMeta.find(c => c.id === post.category);
    const categoryColor = category?.color
        ? `text-${category.color}-600 bg-${category.color}-100 dark:bg-${category.color}-900/30`
        : 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30';

    return (
        <Card
            className={`overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${className}`}
            onClick={onClick}
        >
            <div className="relative aspect-video">
                <LazyLoadImage
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {post.isFeatured && (
                    <div className="absolute top-3 left-3">
                        <span className="bg-primary-600 text-white px-2 py-1 rounded-full text-xs font-medium">
                            Featured
                        </span>
                    </div>
                )}
                <div className="absolute top-3 right-3 flex gap-2">
                    <button
                        onClick={e => { e.stopPropagation(); onBookmark?.(post._id); }}
                        className="p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white transition"
                    >
                        <Bookmark className={`h-4 w-4 ${post.bookmarked ? 'fill-current text-primary-600' : 'text-gray-600'}`} />
                    </button>
                </div>
            </div>
            <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3 text-xs">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${categoryColor}`}>
                        {category?.name || post.category}
                    </span>
                    <span className="text-gray-400">&bull;</span>
                    <span className="text-gray-500 dark:text-gray-400">{post.readTime} min read</span>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white line-clamp-2">{post.title}</h3>
                {showExcerpt && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-3">{post.excerpt}</p>
                )}
                <div className="mt-4 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                        <span>{post.author.name}</span>
                        <span>&middot;</span>
                        <time dateTime={post.publishedAt}>{getTimeAgo(post.publishedAt)}</time>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.views}</span>
                        <button
                            onClick={e => { e.stopPropagation(); onLike?.(post._id); }}
                            className="flex items-center gap-1 hover:text-red-500"
                        >
                            <Heart className="h-3 w-3" />{post.likes}
                        </button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default BlogPostCard;