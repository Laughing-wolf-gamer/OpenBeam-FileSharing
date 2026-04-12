import DOMPurify from 'isomorphic-dompurify';
import slugify from 'slugify';
import { Blog } from '../models/blog.model.js';
import { getAvatarUrl } from '../lib/other.utils.js';
import { pingGoogleSitemap } from '../lib/googlePing.utils.js';
import crypto from 'crypto';
export const createBlog = async (req,res,next)=>{
    const {
		title, content,excerpt, tags = [], category,
		coverImage, gallery = [], isFeatured = false,
		status = 'draft', seo = {}, author
    } = req.body;

    if(!title || !content) return res.status(400).json({
		success:false,
		message:'Title & content required'
	});
    if(!author || !author.name) return res.status(400).json({
		success:false,
		message:'Author name required'
	});

    // Normalize gallery (accept array OR comma/newline separated string)
    let galleryArr = [];
    if (Array.isArray(gallery)) {
		galleryArr = gallery.map(s=>String(s).trim()).filter(Boolean);
    } else if (typeof gallery === 'string') {
      	galleryArr = gallery.split(/[\n,]+/).map(s=>s.trim()).filter(Boolean);
    }

    const clean = DOMPurify.sanitize(content, {
		ALLOWED_ATTR:['id','class','style','href','target','rel'],
		ADD_TAGS:['h1','h2','h3','h4']
    });

    const blog = await Blog.create({
		title,
		content: clean,
		tags,
		excerpt:'',
		category,
		coverImage,
		gallery: galleryArr,
		isFeatured,
		status,
		seo,
		author: {
			name: author.name,
			avatar: getAvatarUrl(author.name || 'anonymous'),
			bio: author.bio,
			socialLinks: author.socialLinks || {},
			totalPosts: author.totalPosts || 0,
			followers: author.followers || 0
		}
    });
		// Fire-and-forget ping to Google when a published blog is created
		if (blog.status === 'published') {
		pingGoogleSitemap().catch(() => {});
	}

	res.status(201).json({ blog,message:"Blog created successfully" });
};

export const updateBlog = async (req,res)=>{
	const { id } = req.params;
	const blog = await Blog.findById(id);
	if(!blog) return res.status(404).json({ message:'Not found' });

	const updatable = ['title','tags','category','coverImage','isFeatured','status','seo'];
	updatable.forEach(f=>{
		if (req.body[f] !== undefined) blog[f] = req.body[f];
	});

	// Gallery update (optional)
	if (req.body.gallery !== undefined) {
		const g = req.body.gallery;
		if (Array.isArray(g)) {
			blog.gallery = g.map(s=>String(s).trim()).filter(Boolean);
		} else if (typeof g === 'string') {
			blog.gallery = g.split(/[\n,]+/).map(s=>s.trim()).filter(Boolean);
		} else {
			blog.gallery = [];
		}
	}

	if(req.body.author){
		const a = req.body.author;
		if(a.name) blog.author.name = a.name;
		blog.author.avatar = a.avatar || getAvatarUrl(a.name || 'anonymous');
		if(a.bio !== undefined) blog.author.bio = a.bio;
		if(a.socialLinks){
			blog.author.socialLinks = { ...blog.author.socialLinks, ...a.socialLinks };
		}
		if(a.totalPosts !== undefined) blog.author.totalPosts = a.totalPosts;
		if(a.followers !== undefined) blog.author.followers = a.followers;
	}
	if(req.body.excerpt !== undefined) blog.excerpt = req.body.excerpt;

	if (req.body.content){
		blog.content = DOMPurify.sanitize(req.body.content, {
			ALLOWED_ATTR:['id','class','style','href','target','rel'],
			ADD_TAGS:['h1','h2','h3','h4']
		});
	}

	// If title changed, regenerate slug to keep URLs in sync
	if (req.body.title) {
		blog.slug = slugify(req.body.title, { lower:true, strict:true });
	}

	await blog.save();

	// Fire-and-forget ping to Google when a blog is (still) published after update
	if (blog.status === 'published') {
		pingGoogleSitemap().catch(() => {});
	}
	res.status(200).json({ 
		success:true,
		message:"Blog updated successfully",
		blog
	});
};
export const listBlogsAllBlogs = async(req,res)=>{
	const { page = 1, limit = 12, keyword, status, tag, cat, featured } = req.query;
	const pageNum = parseInt(page, 10) || 1;
	const limitNum = parseInt(limit, 10) || 12;
	const skip = (pageNum - 1) * limitNum;

	const filter = {};
	if (status) filter.status = status;
	if (tag) filter.tags = tag;
	if (cat) filter.category = cat;
	if (featured !== undefined) filter.isFeatured = featured === 'true';

	// Use text search when keyword present (index defined in blog.model)
	if (keyword) {
		filter.$text = { $search: keyword };
	}

	// Projection to keep list payloads light (no heavy content HTML)
	const projection = {
		title: 1,
		slug: 1,
		excerpt: 1,
		coverImage: 1,
		tags: 1,
		category: 1,
		author: 1,
		readTime: 1,
		views: 1,
		likes: 1,
		shares: 1,
		isFeatured: 1,
		status: 1,
		publishedAt: 1,
		createdAt: 1
	};

	const sort = keyword
		? { score: { $meta: 'textScore' }, publishedAt: -1, createdAt: -1 }
		: { publishedAt: -1, createdAt: -1 };

	const [ items, total ] = await Promise.all([
		Blog.find(filter, keyword ? { ...projection, score: { $meta: 'textScore' } } : projection)
			.sort(sort)
			.skip(skip)
			.limit(limitNum)
			.lean(),
		Blog.countDocuments(filter)
	]);

	res.status(200).json({
		blogs: items,
		pagination:{
			total,
			page: pageNum,
			limit: limitNum,
			totalPages: Math.ceil(total / limitNum)
		}
	});
};

export const listBlogs = async (req,res)=>{
	const { page = 1, limit = 12, keyword, status, tag, cat, featured } = req.query;
	const pageNum = parseInt(page, 10) || 1;
	const limitNum = parseInt(limit, 10) || 12;
	const skip = (pageNum - 1) * limitNum;

	const filter = { status: 'published' };
	if (status) filter.status = status;
	if (tag) filter.tags = tag;
	if (cat) filter.category = cat;
	if (featured !== undefined) filter.isFeatured = featured === 'true';

	if (keyword) {
		filter.$text = { $search: keyword };
	}

	const projection = {
		title: 1,
		slug: 1,
		excerpt: 1,
		coverImage: 1,
		tags: 1,
		category: 1,
		author: 1,
		readTime: 1,
		views: 1,
		likes: 1,
		shares: 1,
		isFeatured: 1,
		status: 1,
		publishedAt: 1,
		createdAt: 1
	};

	const sort = keyword
		? { score: { $meta: 'textScore' }, publishedAt: -1, createdAt: -1 }
		: { publishedAt: -1, createdAt: -1 };

	const [ items, total ] = await Promise.all([
		Blog.find(filter, keyword ? { ...projection, score: { $meta: 'textScore' } } : projection)
			.sort(sort)
			.skip(skip)
			.limit(limitNum)
			.lean(),
		Blog.countDocuments(filter)
	]);

	// Set cache headers for public blog lists
	res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');

	res.status(200).json({
		blogs: items,
		pagination:{
			total,
			page: pageNum,
			limit: limitNum,
			totalPages: Math.ceil(total / limitNum)
		}
	});

};

export const fetchBlogById = async (req,res)=>{
	const { id } = req.params;
	const blog = await Blog.findById(id);
	if(!blog) return res.status(404).json({ message:'Not found' });
	res.status(200).json({blog,message:"Fetched Successfully" });
}

export const getBlogBySlug = async (req,res)=>{
	const { slug } = req.params;
	const blog = await Blog.findOne({ slug, status:'published' }).lean();
	if(!blog) return res.status(404).json({ message:'Not found'});
	const relatedBlogs = await Blog.find({ _id: { $ne: blog._id }, status: 'published' })
		.select('title slug coverImage author publishedAt createdAt excerpt')
		.limit(3)
		.lean();

	// ETag for blog details
	const etag = crypto.createHash('md5').update(JSON.stringify(blog)).digest('hex');
	res.set('ETag', etag);
	res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
	if (req.headers['if-none-match'] === etag) {
		return res.status(304).end();
	}

	res.status(200).json({ blog,message:"Fetched Successfully", relatedBlogs });
};

export const incrementMetric = async (req,res)=>{
    const { id } = req.params;
    const { field } = req.body; // 'views' | 'likes' | 'shares'
    if(!['views','likes','shares'].includes(field)) return res.status(400).json({ message:'Invalid field'});
    const blog = await Blog.findByIdAndUpdate(id, { $inc: { [field]:1 } }, { new:true });
    if(!blog) return res.status(404).json({ message:'Not found'});
    res.status(200).json({ blog,message:"Metric incremented successfully" });
};
export const toggleBookMark = async (req,res)=>{
    const { id } = req.params;
    const blog = await Blog.findById(id);
    if(!blog) return res.status(404).json({ message:'Not found'});
    blog.isBookmarked = !blog.isBookmarked;
    await blog.save();
    res.status(200).json({ blog,message:"Bookmark toggled successfully" });
};

export const deleteBlog = async (req,res)=>{
	const { id } = req.params;
	await Blog.findByIdAndDelete(id);
	res.status(200).json({ success:true,message:"Blog deleted successfully" });
};