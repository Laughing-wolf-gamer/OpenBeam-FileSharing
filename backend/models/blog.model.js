import mongoose from 'mongoose';
import slugify from 'slugify';

const seoSchema = new mongoose.Schema({
    canonical: { type: String, trim: true },
    robots: { type: String, default: 'index, follow' },
    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true },
    keywords: [{ type: String, trim: true }]
},{ _id:false });

const authorSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, index: true },
    avatar: { type: String, trim: true },
    bio: { type: String, trim: true },
    socialLinks: {
        twitter: { type: String, trim: true },
        instagram: { type: String, trim: true },
        linkedin: { type: String, trim: true }
    },
    totalPosts: { type: Number, default: 0 },
    followers: { type: Number, default: 0 }
},{ _id:false });

const blogSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true },
    excerpt: { type: String, maxlength: 400 },
    content: { type: String, required: true },
    coverImage: { type: String },
    gallery: {
        type: [String],
        default: [],
        validate: {
            validator: arr => Array.isArray(arr) && arr.every(u =>
                typeof u === 'string'
                && /^https?:\/\//i.test(u)
                && u.length <= 2048
            ),
            message: 'Gallery must be an array of valid http(s) URLs'
        }
    },
    tags: [{ type: String, index:true }],
    category: { type: String, index:true },
    author: { type: authorSchema, required: true },
    readTime: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft','published'], default: 'draft', index:true },
    seo: seoSchema,
    publishedAt: { type: Date },
	isBookmarked:{type:Boolean, default:false},
}, { timestamps: true });
blogSchema.index({ title: 'text', excerpt: 'text', 'author.name': 'text', tags: 'text' });
blogSchema.pre('validate', function(next){
    if (!this.slug && this.title){
        this.slug = slugify(this.title, { lower:true, strict:true });
    }
    if (this.isModified('content')){
        const plain = this.content
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi,'')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi,'')
            .replace(/<[^>]+>/g,' ')
            .replace(/\s+/g,' ')
            .trim();
        const words = plain.split(' ').filter(Boolean).length;
        this.readTime = Math.max(1, Math.ceil(words / 220));
        if (!this.excerpt){
            this.excerpt = plain.slice(0, 220) + (plain.length > 220 ? '…':'');
        }
    }
    if (this.status === 'published' && !this.publishedAt){
        this.publishedAt = new Date();
    }
    next();
});

export const Blog = mongoose.model('Blog', blogSchema);