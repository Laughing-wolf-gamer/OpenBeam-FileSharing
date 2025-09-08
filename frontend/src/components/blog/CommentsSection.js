import React, { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import { Heart, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
export const CommentsSection = memo(function CommentsSection({
    user,
    newComment,
    setNewComment,
    onSubmit,
    rootComments,
    rootLoading,
    byParent,
    openReplies,
    onToggleReplies,
    onLikeComment,
    replyBoxOpen,
    setReplyBoxOpen,
    replyText,
    setReplyText,
    onSubmitReply
}) {
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mb-12">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center"><MessageCircle className="h-6 w-6 mr-2" />Comments ({rootComments?.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="mb-6">
                        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                            <LazyLoadImage src={user?.profileImage || 'https://placehold.co/40'} alt="Your avatar" className="h-8 w-8 sm:h-10 sm:w-10 rounded-full" effect="blur" />
                            <div className="flex-1">
                                <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Share your thoughts..." rows={3} className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white" />
                                <div className="mt-2 flex justify-end">
                                    <Button onClick={onSubmit} disabled={!newComment.trim()} leftIcon={<MessageCircle className="h-4 w-4" />}>Post Comment</Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {rootLoading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading comments...</p>}
                        {!rootLoading && rootComments.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">No comments yet. Be the first.</p>}

                        {rootComments.map((comment, index) => {
                            const bucket = byParent[comment._id];
                            const replies = bucket?.items || [];
                            const repliesLoading = bucket?.loading;
                            const isOpen = !!openReplies[comment._id];
                            return (
                                <motion.div key={comment._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="border-b border-gray-200 dark:border-gray-700 pb-6 last:border-b-0">
                                    <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
                                        <LazyLoadImage src={comment.authorAvatar || 'https://placehold.co/40'} alt={comment.authorName} className="h-8 w-8 sm:h-10 sm:w-10 rounded-full" effect="blur" />
                                        <div className="flex-1">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-2">
                                                <p className="font-medium text-gray-900 dark:text-white">{comment.authorName}</p>
                                                <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            <p className="text-gray-700 dark:text-gray-300 mb-3 text-sm sm:text-base">{comment.content}</p>
                                            <div className="flex items-center space-x-4 text-xs sm:text-sm">
                                                <button onClick={() => onLikeComment(comment._id)} className="flex items-center space-x-1 text-gray-500 hover:text-red-600 transition">
                                                    <Heart className="h-4 w-4" /><span>{comment.likes}</span>
                                                </button>
                                                <button onClick={() => setReplyBoxOpen(replyBoxOpen === comment._id ? null : comment._id)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">Reply</button>
                                                {(comment.repliesCount || 0) > 0 && (
                                                    <button onClick={() => onToggleReplies(comment._id)} className="text-primary-600 hover:underline">
                                                        {isOpen ? 'Hide' : 'View'} {comment.repliesCount} repl{comment.repliesCount === 1 ? 'y' : 'ies'}
                                                    </button>
                                                )}
                                            </div>

                                            {replyBoxOpen === comment._id && (
                                                <div className="mt-4">
                                                    <textarea value={replyText} onChange={e => setReplyText(e.target.value)} rows={2} className="w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white text-xs sm:text-sm" placeholder="Write a reply..." />
                                                    <div className="mt-2 flex gap-2 justify-end">
                                                        <Button variant="outline" size="sm" onClick={() => { setReplyBoxOpen(null); setReplyText(''); }}>Cancel</Button>
                                                        <Button size="sm" disabled={!replyText.trim()} onClick={() => onSubmitReply(comment._id)}>Reply</Button>
                                                    </div>
                                                </div>
                                            )}

                                            {isOpen && (
                                                <div className="mt-4 ml-4 sm:ml-6 border-l border-gray-200 dark:border-gray-700 pl-2 sm:pl-4 space-y-4">
                                                    {repliesLoading && <p className="text-xs text-gray-500 dark:text-gray-400">Loading replies...</p>}
                                                    {!repliesLoading && replies.length === 0 && <p className="text-xs text-gray-500 dark:text-gray-400">No replies yet.</p>}
                                                    {replies.map(r => (
                                                        <div key={r._id} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                                                            <LazyLoadImage src={r.authorAvatar || 'https://placehold.co/32'} alt={r.authorName} className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" effect="blur" />
                                                            <div className="flex-1">
                                                                <div className="flex items-center gap-x-2 mb-1">
                                                                    <p className="font-medium text-gray-900 dark:text-white text-xs sm:text-sm">{r.authorName}</p>
                                                                    <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                                                                </div>
                                                                <p className="text-gray-700 dark:text-gray-300 text-xs sm:text-sm mb-2">{r.content}</p>
                                                                <button onClick={() => onLikeComment(r._id)} className="flex items-center space-x-1 text-xs text-gray-500 hover:text-red-600 transition">
                                                                    <Heart className="h-3 w-3" /><span>{r.likes}</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
});