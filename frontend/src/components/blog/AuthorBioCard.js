import React, { memo, useCallback } from 'react';
import { Card, CardContent } from '../ui/Card';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { motion } from 'framer-motion';

export const AuthorBioCard = memo(function AuthorBioCard({ author }) {
    const openSocial = useCallback((platform) => {
        if (!author?.socialLinks) return;
        let raw = author.socialLinks[platform];
        if (!raw) return;
        raw = raw.trim();
        const isFull = /^https?:\/\//i.test(raw);
        let url = raw;
        if (!isFull) {
            if (platform === 'twitter') url = `https://twitter.com/${raw.replace(/^@/, '')}`;
            else if (platform === 'instagram') url = `https://instagram.com/${raw.replace(/^@/, '')}`;
            else if (platform === 'linkedin') {
                if (/^(in|company)\//i.test(raw)) url = `https://www.linkedin.com/${raw}`;
                else url = `https://www.linkedin.com/in/${raw}`;
            }
        }
		if(typeof window !== "undefined"){
        	window.open(url, '_blank', 'noopener,noreferrer');
		}
    }, [author?.socialLinks]);

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mb-12">
            <Card>
                <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row items-start space-y-3 sm:space-y-0 sm:space-x-4">
                        <LazyLoadImage src={author?.avatar} alt={author?.name} className="h-12 w-12 sm:h-16 sm:w-16 rounded-full" effect="blur" />
                        <div className="flex-1">
                            <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2">About {author?.name}</h3>
                            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 mb-4">{author?.bio}</p>
                            <div className="flex items-center space-x-3">
                                {author?.socialLinks?.twitter && (<button type="button" onClick={() => openSocial('twitter')} className="text-gray-500 hover:text-blue-500 transition-colors" aria-label="Open Twitter profile">Twitter</button>)}
                                {author?.socialLinks?.instagram && (<button type="button" onClick={() => openSocial('instagram')} className="text-gray-500 hover:text-pink-500 transition-colors" aria-label="Open Instagram profile">Instagram</button>)}
                                {author?.socialLinks?.linkedin && (<button type="button" onClick={() => openSocial('linkedin')} className="text-gray-500 hover:text-blue-600 transition-colors" aria-label="Open LinkedIn profile">LinkedIn</button>)}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
});