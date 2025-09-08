import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Eye, Heart, Share2, MessageCircle } from 'lucide-react';

export const StatsStrip = memo(function StatsStrip({ views, likes, shares, comments }) {
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mb-12 p-4 sm:p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div><Eye className="h-6 w-6 text-gray-400 mx-auto mb-2" /><p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{views?.toLocaleString?.() || views}</p><p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Views</p></div>
                <div><Heart className="h-6 w-6 text-gray-400 mx-auto mb-2" /><p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{likes}</p><p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Likes</p></div>
                <div><Share2 className="h-6 w-6 text-gray-400 mx-auto mb-2" /><p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{shares}</p><p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Shares</p></div>
                <div><MessageCircle className="h-6 w-6 text-gray-400 mx-auto mb-2" /><p className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">{comments}</p><p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Comments</p></div>
            </div>
        </motion.div>
    );
});