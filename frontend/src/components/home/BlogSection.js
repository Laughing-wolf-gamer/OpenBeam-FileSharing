import { lazy } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark } from "lucide-react";
import { Button } from "../ui/Button";
const AutoScrollContainer = lazy(() => import("../ui/AutoScrollContainer"));

const BlogSection = ({ featuredBlogs, toggleBookmark, navigate }) => {
	if (!featuredBlogs?.length || featuredBlogs?.length <= 0) return null;
	return (
		<section className="py-12 sm:py-16 bg-gray-50 dark:bg-gray-900">
			<div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
				<div className="text-center mb-8">
					<h2 className="text-2xl sm:3xl font-extrabold text-gray-900 dark:text-white">
						Latest Blog Posts
					</h2>
					<p className="mt-4 max-w-2xl text-base sm:text-xl text-gray-600 dark:text-gray-300 mx-auto">
						Tips, updates, and stories from the OpenBeam team.
					</p>
				</div>
				{featuredBlogs.length > 0 ? (
					<AutoScrollContainer>
						{featuredBlogs.map((blog, idx) => (
							<motion.div
								key={idx}
								className="min-w-[320px] ml-2 max-w-xs flex-shrink-0"
								variants={{
									hidden: { opacity: 0, y: 40, scale: 0.95 },
									show: { opacity: 1, y: 0, scale: 1 }
								}}
								transition={{ duration: 0.5 }}
							>
								<div className="p-6 flex-1 flex flex-col">
									<div className="relative aspect-video">
										<Link 
											to={`/blog/${blog.slug}`}
											aria-label={`Read blog: ${blog.title}`}
										>
											<img 
												src={blog.coverImage} 
												alt={blog.title || "Blog Cover Image"}
												className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
											/>
										</Link>
										<div className="absolute top-3 left-3">
											<span className="bg-primary-600 text-white px-2 py-1 rounded-full text-xs font-medium">
												Featured
											</span>
										</div>
										<div className="absolute top-3 right-3">
											<button
												onClick={e => { e.stopPropagation(); toggleBookmark(blog._id); }}
												className="p-2 bg-white/80 backdrop-blur rounded-full hover:bg-white transition"
											>
												<Bookmark className={`h-4 w-4 ${blog.bookmarked ? 'fill-current text-primary-600' : 'text-gray-600'}`} />
											</button>
										</div>
									</div>
									<button onClick={() => navigate(`/blog/${blog.slug}`)}>
										<h2 className="text-sm sm:text-base md:text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 hover:text-primary-600 transition-colors">
											{blog.title}
										</h2>
									</button>
									<p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm md:text-base mb-4 line-clamp-3">
										{blog.excerpt}
									</p>
									<div className="flex items-center justify-between mt-auto">
										<div className="flex items-center gap-2">
											<img
												src={blog.author.avatar}
												alt={blog.author.name || "Author-Avatar"}
												className="h-6 w-6 sm:h-7 sm:w-7 rounded-full"
											/>
											<span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{blog.author.name}</span>
										</div>
										<span className="text-xs sm:text-sm text-gray-400 dark:text-gray-500">
											{new Date(blog.createdAt).toLocaleDateString()}
										</span>
									</div>
								</div>
							</motion.div>	
						))}
					</AutoScrollContainer>
				) : (
					<div className="col-span-full text-center text-gray-500 dark:text-gray-400 py-12">
						No blog posts available yet.
					</div>
				)}
				<div className="mt-8 flex justify-center">
					<Link to="/blog">
						<Button variant="primary" size="lg" className="text-base sm:text-lg md:text-xl" leftIcon={<ArrowRight className="h-5 w-5" />}>
							View All Blogs
						</Button>
					</Link>
				</div>
			</div>
		</section>
	);
};
export default BlogSection;