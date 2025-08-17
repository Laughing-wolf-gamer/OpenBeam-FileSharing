import { Comment } from '../models/comment.model.js';
import { Blog } from '../models/blog.model.js';
import { getAvatarUrl } from '../lib/other.utils.js';

export const listComments = async (req,res)=>{
    const { blogId } = req.params;
    const { page=1, limit=20, parent=null } = req.query;
    const blog = await Blog.findById(blogId).select('_id');
    if(!blog) return res.status(404).json({ message:'Blog not found' });
    const filter = { blog: blogId, parent: parent || null };
    const skip = (parseInt(page)-1)*parseInt(limit);
    const [ items, total ] = await Promise.all([
		Comment.find(filter)
			.sort({ createdAt:-1 })
			.skip(skip)
			.limit(parseInt(limit)),
		Comment.countDocuments(filter)
    ]);
    res.json({
		comments: items,
		page: parseInt(page),
		pages: Math.ceil(total/limit),
		total
    });
};

export const createComment = async (req,res)=>{
    const { blogId } = req.params;
    const { content, parent=null, authorName, authorAvatar } = req.body;
    if(!content || !authorName) return res.status(400).json({ message:'authorName & content required' });
    const blog = await Blog.findById(blogId).select('_id');
    if(!blog) return res.status(404).json({ message:'Blog not found' });
    if(parent){
		const p = await Comment.findOne({ _id: parent, blog: blogId });
		if(!p) return res.status(400).json({ message:'Parent comment not found' });
    }
    const comment = await Comment.create({
		blog: blogId,
		parent: parent || null,
		content,
		authorName,
		authorAvatar:getAvatarUrl(authorName || 'guest')
    });
    if(parent){
		await Comment.findByIdAndUpdate(parent, { $inc: { repliesCount:1 } });
    }
    res.status(201).json({ comment });
};

export const likeComment = async (req,res)=>{
	const { id } = req.params;
	const c = await Comment.findByIdAndUpdate(id, { $inc: { likes:1 } }, { new:true });
	if(!c) return res.status(404).json({ message:'Not found' });
	res.json({ comment: c });
};

export const deleteComment = async (req,res)=>{
	const { id } = req.params;
	const c = await Comment.findById(id);
	if(!c) return res.status(404).json({ message:'Not found' });
	const parent = c.parent;
	await Comment.deleteMany({ parent: c._id }); // cascade simple
	await c.deleteOne();
	if(parent){
		await Comment.findByIdAndUpdate(parent, { $inc: { repliesCount:-1 } });
	}
	res.json({ message:'Deleted' });
};