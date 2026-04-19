
import express from "express";
import { protectAdminRoute } from "../../middleware/authentication.Middleware.js";
import { createBlog, deleteBlog, fetchBlogById, listBlogsAllBlogs, updateBlog } from "../../controllers/blog.controller.js";
import { metricLimiter } from "../../lib/other.utils.js";

const router = express.Router();


router.use(protectAdminRoute);
router.get('/fetch-id/:id',metricLimiter, fetchBlogById);
router.get('/admin-fetch', listBlogsAllBlogs);
router.post('/', createBlog);
router.put('/:id', updateBlog);
router.delete('/:id', deleteBlog);


export default router;