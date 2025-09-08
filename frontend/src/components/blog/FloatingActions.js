import React, { memo } from 'react';
import { Button } from '../ui/Button';
import { Heart, Share2, Bookmark } from 'lucide-react';

export const FloatingActions = memo(function FloatingActions({ isLiked, isBookmarked, onLike, onBookmark, onShare }) {
    return (
        <div className="fixed bottom-4 right-2 sm:bottom-6 sm:right-6 flex flex-col space-y-2 z-40 w-auto">
            <Button variant="primary" className="rounded-full shadow-lg" onClick={onLike} aria-label={isLiked ? 'Unlike' : 'Like'}>
                <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
            </Button>
            <Button variant="outline" className="rounded-full shadow-lg bg-white dark:bg-gray-800" onClick={onBookmark} aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}>
                <Bookmark className={`h-5 w-5 ${isBookmarked ? 'fill-current text-primary-600' : ''}`} />
            </Button>
            <Button variant="outline" className="rounded-full shadow-lg bg-white dark:bg-gray-800" onClick={onShare} aria-label="Share">
                <Share2 className="h-5 w-5" />
            </Button>
        </div>
    );
});