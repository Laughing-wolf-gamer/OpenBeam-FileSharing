import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '../../utils/axiosInstance';

// Helper to build query params reliably
const buildQuery = (paramsObj) => {
    const params = new URLSearchParams();
    Object.entries(paramsObj).forEach(([key, value]) => {
        if (value !== undefined && value !== null) params.append(key, value);
    });
    return params.toString() ? `?${params.toString()}` : '';
};

export const fetchAllBlogs = createAsyncThunk(
    'blogs/fetchAll',
    async ({ page = 1, limit = 10 } = {}, { rejectWithValue }) => {
        try {
            const query = buildQuery({ page, limit });
            const { data } = await axiosInstance.get(`/blogs${query}`);
            return data;
        } catch (e) {
            return rejectWithValue(e.response?.data || { message: e.message });
        }
    }
);

export const fetchBlogBySlug = createAsyncThunk(
    'blogs/fetch-By-Slug',
    async (slug, { rejectWithValue }) => {
        try {
            const { data } = await axiosInstance.get(`/blogs/slug/${slug}`);
            return data;
        } catch (e) {
            return rejectWithValue(e.response?.data || { message: e.message });
        }
    }
);

export const incrementMetric = createAsyncThunk(
    'blogs/incrementMetric',
    async ({ id, field }, { rejectWithValue }) => {
        try {
            const { data } = await axiosInstance.patch(`/blogs/metric/${id}`, { field });
            return data;
        } catch (e) {
            return rejectWithValue(e.response?.data || { message: e.message });
        }
    }
);

export const updateBookMark = createAsyncThunk(
    'blogs/updateBookMark',
    async (id, { rejectWithValue }) => {
        try {
            const { data } = await axiosInstance.patch(`/blogs/${id}/bookmark`);
            return data;
        } catch (error) {
            return rejectWithValue(error.response?.data || { message: error.message });
        }
    }
);

// COMMENTS thunks
export const fetchComments = createAsyncThunk(
    'blogs/fetchComments',
    async ({ blogId, page = 1, limit = 20, parent = null }, { rejectWithValue }) => {
        if (!blogId) return rejectWithValue({ message: "Missing blogId" });
        try {
            const query = buildQuery({ page, limit, parent });
            const { data } = await axiosInstance.get(`/blogs/${blogId}/comments${query}`);
            return { blogId, parent, ...data };
        } catch (error) {
            return rejectWithValue(error.response?.data || { message: error.message });
        }
    }
);

export const addComment = createAsyncThunk(
    'blogs/addComment',
    async ({ blogId, content, authorName, authorAvatar, parent = null }, { rejectWithValue }) => {
        if (!blogId || !content) return rejectWithValue({ message: "Missing blogId or content" });
        try {
            const { data } = await axiosInstance.post(`/blogs/${blogId}/comments`, {
                content, authorName, authorAvatar, parent
            });
            return { blogId, parent, comment: data.comment };
        } catch (error) {
            return rejectWithValue(error.response?.data || { message: error.message });
        }
    }
);

export const likeCommentRemote = createAsyncThunk(
    'blogs/likeComment',
    async (id, { rejectWithValue }) => {
        try {
            const { data } = await axiosInstance.post(`/blogs/comments/${id}/like`);
            return data.comment;
        } catch (error) {
            return rejectWithValue(error.response?.data || { message: error.message });
        }
    }
);

// NOTE: Normalizing comment shape (backend: authorName / authorAvatar)

// PATCH add a small helper to update repliesCount locally (optional)
const updateRepliesCount = (store, parentId, delta=1) => {
    const rootItems = store?.root?.items;
    if(!rootItems) return;
    const i = rootItems.findIndex(c=>c._id===parentId);
    if(i>-1){
        rootItems[i] = { ...rootItems[i], repliesCount: (rootItems[i].repliesCount||0)+delta };
    }
};

const slice = createSlice({
	name: 'blogs',
	initialState:{
		isLoading: false,
		message: null,
		error:null,
		blogs:[],
		pagination:{
			total: 0,
			page: 1,
			limit: 10,
			totalPages: 1
		},
		relatedBlogs: [],
		selectedBlog: null,
		comments: {}
	},
	reducers:{
		clearSelected:(state,action)=>{
			state.selectedBlog = null;
			state.relatedBlogs = [];
		}
	},
	extraReducers: b=>{
		b.addCase(fetchAllBlogs.pending, s=>{ s.isLoading = true; s.error=null;s.message = null; })
		.addCase(fetchAllBlogs.rejected, (s,a)=>{ s.isLoading = false; s.error=a.payload.message;s.message = null; })
		.addCase(fetchAllBlogs.fulfilled,(s,a)=>{
			s.isLoading = false;
			s.message = a.payload.message;
			s.error = null;
			s.blogs = a.payload.blogs;
			s.pagination = a.payload.pagination;
		})
		.addCase(updateBookMark.rejected, (s,a)=>{ s.isLoading = true; s.error = null; })
		.addCase(updateBookMark.fulfilled, (s,a)=>{
			s.isLoading = false;
			if(!a.payload) return;
			s.message = a.payload.message;
			s.selectedBlog = a.payload.blog;
		})
		.addCase(incrementMetric.rejected, (s,a)=>{ s.isLoading = false; s.error = a.payload.message; })
		.addCase(incrementMetric.fulfilled, (s,a)=>{
			s.isLoading = false;
			if(!a.payload) return;
			s.message = a.payload.message;
			s.selectedBlog = a.payload.blog;
		})
		.addCase(fetchBlogBySlug.pending,(s,a)=>{ s.isLoading = true; s.error = null; })
		.addCase(fetchBlogBySlug.rejected,(s,a)=>{ s.isLoading=false; s.error=a.payload.message; })
		.addCase(fetchBlogBySlug.fulfilled, (s,a)=>{
			s.isLoading = false;
			if(!a.payload) return;
			s.error = null;
			s.message = a.payload.message;
			s.selectedBlog = a.payload.blog;
			s.relatedBlogs = a.payload.relatedBlogs || [];
		})
		// fetchComments
		.addCase(fetchComments.pending, (s,a)=>{
			const { blogId, parent } = a.meta.arg;
			s.comments[blogId] = s.comments[blogId] || { root:{}, byParent:{} };
			if(parent){
				s.comments[blogId].byParent[parent] = {
					...(s.comments[blogId].byParent[parent]||{}),
					loading:true
				};
			} else {
				s.comments[blogId].root = { ...(s.comments[blogId].root||{}), loading:true };
			}
		})
		.addCase(fetchComments.fulfilled,(s,a)=>{
			const { blogId, parent, comments, page, pages, total } = a.payload;
			s.comments[blogId] = s.comments[blogId] || { root:{}, byParent:{} };
			const target = parent
				? (s.comments[blogId].byParent[parent] = s.comments[blogId].byParent[parent] || {})
				: (s.comments[blogId].root = s.comments[blogId].root || {});
			// Normalize (ensure arrays)
			target.items = comments.map(c=>({
				...c,
				authorName: c.authorName || c.author?.name,
				authorAvatar: c.authorAvatar || c.author?.avatar
			}));
			target.page = page;
			target.pages = pages;
			target.total = total;
			target.loading = false;
		})
		.addCase(fetchComments.rejected,(s,a)=>{
			const { blogId, parent } = a.meta.arg;
			const target = parent
				? (s.comments[blogId].byParent[parent] = s.comments[blogId].byParent[parent] || {})
				: (s.comments[blogId].root = s.comments[blogId].root || {});
			target.loading = false;
			target.error = a.error.message;
		})
		// addComment (works for root & replies)
		.addCase(addComment.fulfilled,(s,a)=>{
			const { blogId, parent, comment } = a.payload;
			const store = s.comments[blogId];
			if(!store) return;
			const norm = {
				...comment,
				authorName: comment.authorName || comment.author?.name,
				authorAvatar: comment.authorAvatar || comment.author?.avatar
			};
			if(parent){
				const bucket = store.byParent[parent] = store.byParent[parent] || { items:[] };
				bucket.items = [norm, ...(bucket.items||[])];
				updateRepliesCount(store, parent, 1);
			} else {
				const root = store.root = store.root || { items:[] };
				root.items = [norm, ...(root.items||[])];
				root.total = (root.total||0)+1;
			}
		})
		// likeComment
		.addCase(likeCommentRemote.fulfilled,(s,a)=>{
			const c = a.payload;
			Object.values(s.comments).forEach(blogStore=>{
				if(blogStore.root?.items){
					const i = blogStore.root.items.findIndex(x=>x._id===c._id);
					if(i>-1) blogStore.root.items[i] = {
						...blogStore.root.items[i],
						likes: c.likes
					};
				}
				Object.entries(blogStore.byParent||{}).forEach(([pid,bucket])=>{
					if(bucket.items){
						const i = bucket.items.findIndex(x=>x._id===c._id);
						if(i>-1) bucket.items[i] = { ...bucket.items[i], likes: c.likes };
					}
				});
			});
		});
	}
});
export const { clearSelected } = slice.actions;
export default slice.reducer;