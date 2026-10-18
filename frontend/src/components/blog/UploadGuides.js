import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import axiosInstance from '../../utils/axiosInstance';
import logger from '../../utils/logger.utils';

export default function UploadGuides({ folders = false }) {
    const [posts, setPosts] = useState([]);

    useEffect(() => {
        const controller = new AbortController();
        axiosInstance.get('/blogs?limit=12&page=1', { signal: controller.signal })
            .then(({ data }) => {
                if (!controller.signal.aborted) setPosts(data.blogs || []);
            })
            .catch((error) => {
                logger.error("Error: ",error);
            });
        return () => controller.abort();
    }, []);

    const topics = folders
        ? ['folder', 'directory', 'zip', 'project', 'collaboration']
        : ['upload', 'large file', 'file sharing', 'transfer', 'security'];
    const score = post => {
        const text = `${post.title} ${post.excerpt || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
        return topics.reduce((total, topic) => total + (text.includes(topic) ? 1 : 0), 0);
    };
    const guides = posts
        .filter(post => post.slug && post.title && (!post.status || post.status === 'published'))
        .sort((a, b) => score(b) - score(a))
        .slice(0, 3);
    const headingId = folders ? 'folder-sharing-guides' : 'file-sharing-guides';

    return (
        <section aria-labelledby={headingId} className="py-10 sm:py-14">
            <div className="mb-6 max-w-2xl">
                <h2 id={headingId} className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                    {folders ? 'Folder upload and sharing guides' : 'File upload and sharing guides'}
                </h2>
                <p className="mt-3 text-gray-600 dark:text-gray-300">
                    {folders
                        ? 'Explore guides to uploading folders, organizing project files, and sharing them with your team.'
                        : 'Explore guides to sending large files, protecting shared links, and managing your uploads.'}
                </p>
            </div>
            {guides.length > 0 && (
                <div className="grid gap-6 md:grid-cols-3">
                    {guides.map(post => (
                        <article key={post.slug} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
                            {post.coverImage && (
                                <img src={post.coverImage} alt="" loading="lazy" decoding="async" width="480" height="270" className="mb-4 aspect-video w-full rounded-lg object-cover" />
                            )}
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                <Link to={`/blog/${encodeURIComponent(post.slug)}`} className="hover:underline focus-visible:underline">
                                    {post.title}
                                </Link>
                            </h3>
                            {post.excerpt && <p className="mt-3 text-sm text-gray-600 dark:text-gray-300 line-clamp-3">{post.excerpt}</p>}
                        </article>
                    ))}
                </div>
            )}
            <Link to="/blog" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary-600 dark:text-primary-400 hover:underline">
                Explore all sharing guides <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
        </section>
    );
}
