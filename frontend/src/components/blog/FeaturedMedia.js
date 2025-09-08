import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { LazyLoadImage } from 'react-lazy-load-image-component';

export const FeaturedMedia = memo(function FeaturedMedia({ src, alt }) {
    return (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="mb-8 w-full flex justify-center">
            <LazyLoadImage src={src} alt={alt} className="w-full h-max sm:h-64 md:h-96 lg:h-max object-cover rounded-lg shadow-lg border border-gray-200 dark:border-gray-700" effect="blur" />
        </motion.div>
    );
});