import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/Card';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { Eye, Heart } from 'lucide-react';

export const RelatedPostsGrid = memo(function RelatedPostsGrid({ posts = [], categories = [], getCategoryColor, onOpen }) {
    if (!posts.length) return null;
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-6">Related Blogs</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {posts.map((p, index) => (
                    <motion.div key={p._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * index }} className="group cursor-pointer" onClick={() => onOpen(p.slug)}>
                        <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                            <div className="relative aspect-video">
                                <LazyLoadImage src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" effect="blur" />
                            </div>
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex items-center space-x-2 mb-3">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                        getCategoryColor(categories.find(c => c.id === p.category)?.color || 'pink')
                                    }`}>{p.category}</span>
                                    <span className="text-xs text-gray-500">•</span>
                                    <span className="text-xs text-gray-500">{p.readTime} min read</span>
                                </div>
                                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">{p.title}</h2>
                                <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm line-clamp-3 mb-4">{p.excerpt}</p>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <LazyLoadImage src={p.author.avatar} alt={p.author.name} className="h-5 w-5 sm:h-6 sm:w-6 rounded-full" effect="blur" />
                                        <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{p.author.name}</span>
                                    </div>
                                    <div className="flex items-center space-x-3 text-xs text-gray-500">
                                        <span className="flex items-center"><Eye className="h-3 w-3 mr-1" />{p.views}</span>
                                        <span className="flex items-center"><Heart className="h-3 w-3 mr-1" />{p.likes}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
});