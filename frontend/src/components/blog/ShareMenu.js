import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { Check, Copy } from 'lucide-react';

export const ShareMenu = memo(function ShareMenu({ visible, onShare, copied }) {
    if (!visible) return null;
    return (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Share this article</h3>
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => onShare('twitter')}>Twitter</Button>
                <Button variant="outline" size="sm" onClick={() => onShare('facebook')}>Facebook</Button>
                <Button variant="outline" size="sm" onClick={() => onShare('linkedin')}>LinkedIn</Button>
                <Button variant="outline" size="sm" onClick={() => onShare('copy')} leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}>
                    {copied ? 'Copied!' : 'Copy Link'}
                </Button>
            </div>
        </motion.div>
    );
});