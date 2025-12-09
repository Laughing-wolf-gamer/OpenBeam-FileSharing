import express from 'express';
import {
  createBlog, updateBlog, listBlogs, getBlogBySlug, incrementMetric, deleteBlog,
  toggleBookMark, fetchBlogById, listBlogsAllBlogs
} from '../controllers/blog.controller.js';
import { protectAdminRoute } from '../middleware/authentication.Middleware.js';
import { createComment, deleteComment, likeComment, listComments } from '../controllers/comment.controller.js';
import { metricLimiter } from '../lib/other.utils.js';

const router = express.Router();

// public
router.get('/', listBlogs);
router.get('/fetch-id/:id', fetchBlogById);
router.get('/slug/:slug', getBlogBySlug);

// metrics (limit abuse)
router.patch('/metric/:id', metricLimiter, incrementMetric);
router.patch('/:id/bookmark', toggleBookMark);

router.get('/:blogId/comments', listComments);
router.post('/:blogId/comments', createComment);
router.post('/comments/:id/like', likeComment);
router.delete('/comments/:id', deleteComment);

// admin / author protected
router.use(protectAdminRoute);
router.get('/admin-fetch', listBlogsAllBlogs);
router.post('/', createBlog);
router.put('/:id', updateBlog);
router.delete('/:id', deleteBlog);

export default router;