import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Tag } from 'lucide-react';

export const TagsList = memo(function TagsList({ tags = [] }) {
    if (!tags.length) return null;
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mb-8">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Tags</h3>
            <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                    <span key={index} className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer transition-colors">
                        <Tag className="h-3 w-3 mr-1" />
                        {tag}
                    </span>
                ))}
            </div>
        </motion.div>
    );
});