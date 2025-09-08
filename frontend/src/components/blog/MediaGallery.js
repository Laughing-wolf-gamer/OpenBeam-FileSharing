import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { LazyLoadImage } from 'react-lazy-load-image-component';

export const MediaGallery = memo(function MediaGallery({ gallery }) {
    if (!Array.isArray(gallery) || gallery.length === 0) return null;
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mb-12">
            <h1 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Gallery</h1>
            <div className="md:grid gap-4 grid-cols-1 sm:grid-cols-2 hidden lg:grid-cols-3 w-full">
                {gallery.map((media, i) => {
                    const url = typeof media === 'string' ? media : media.url;
                    const isVideo = url?.match(/\.(mp4|webm|ogg)$/i) || (media?.type && media.type.startsWith('video'));
                    return (
                        <div key={i} className="relative group rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                            {isVideo ? (
                                <video src={url} controls className="h-40 sm:h-56 w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                                <LazyLoadImage src={url} alt={typeof media === 'string' ? `Blog Gallery image ${i+1}` : (media.alt || `Gallery image ${i+1}`)} className="h-40 sm:h-56 w-full object-cover group-hover:scale-105 transition-transform duration-300" effect="blur" />
                            )}
                            {(typeof media !== 'string' && media.caption) && (
                                <div className="absolute bottom-0 inset-x-0 bg-black/50 backdrop-blur-sm text-xs text-gray-100 px-2 py-1">{media.caption}</div>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="mt-4 -mx-2 px-2 overflow-x-auto flex gap-4 sm:hidden w-full">
                {gallery.map((img, i) => {
                    const url = typeof img === 'string' ? img : img.url;
                    const isVideo = url?.match(/\.(mp4|webm|ogg)$/i) || (img?.type && img.type.startsWith('video'));
                    return (
                        <div key={`h-${i}`} className="min-w-[180px] relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                            {isVideo ? (
                                <video src={url} controls className="h-32 w-full object-cover" />
                            ) : (
                                <LazyLoadImage src={url} alt={typeof img === 'string' ? `Gallery image ${i+1}` : (img.alt || `Gallery image ${i+1}`)} className="h-32 w-full object-cover" effect="blur" />
                            )}
                        </div>
                    );
                })}
            </div>
        </motion.div>
    );
});