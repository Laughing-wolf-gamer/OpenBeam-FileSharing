import express from 'express';
import {
  createBlog, updateBlog, listBlogs, getBlogBySlug, incrementMetric, deleteBlog,
  toggleBookMark, fetchBlogById, listBlogsAllBlogs
} from '../controllers/blog.controller.js';
import { protectAdminRoute } from '../middleware/authentication.Middleware.js';
import { createComment, deleteComment, likeComment, listComments } from '../controllers/comment.controller.js';
import { metricLimiter } from '../lib/other.utils.js';

const router = express.Router();
router.get('/', listBlogs);

router.get('/slug/:slug',metricLimiter, getBlogBySlug);

router.patch('/metric/:id', metricLimiter, incrementMetric);
router.patch('/:id/bookmark', metricLimiter, toggleBookMark);

router.get('/:blogId/comments',metricLimiter, listComments);
router.post('/:blogId/comments',metricLimiter, createComment);
router.post('/comments/:id/like', metricLimiter, likeComment);
router.delete('/comments/:id', metricLimiter, deleteComment);
export default router;