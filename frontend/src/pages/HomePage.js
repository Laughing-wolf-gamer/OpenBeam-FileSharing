import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, Shield, Zap,Lock, Clock, CheckCircle,BarChart3,HardDrive,Palette,FolderPlus,Download } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHomePageContent } from '../store-slice/homepage-slice';
import { getInitials } from '../config';
const iconMap = {
    Upload,Lock, Shield, Zap, Clock, CheckCircle,BarChart3,HardDrive,Palette,FolderPlus,Download
};
export const HomePage = () => {
    const{
        HomePageContent
    } = useSelector(state=> state.homePage);
    const[HeroContent,setHeroContent] = useState({});
    const[Testimonials,setTestimonials] = useState([]);
    const[whyChooseUs,setWhyChooseUs] = useState([]);
    const[statistics,setStatistics] = useState([]);
    const[howItWorks,setHowItWorks] = useState([]);
    const dispatch = useDispatch();
    useEffect(()=>{
        dispatch(fetchHomePageContent());
    },[])
    useEffect(()=>{
        if(HomePageContent){
            setHeroContent(HomePageContent?.HeroContent);
            setTestimonials(HomePageContent?.Testimonials.filter(t=> t.enable));
            setWhyChooseUs(HomePageContent?.whyChooseUs.filter(f=> f.enable));
            setStatistics(HomePageContent?.statistics.filter(s=> s.enable));
            setHowItWorks(HomePageContent?.howItWorks.filter(h=> h.enable));
        }
    },[HomePageContent])
	return (
		<div className="bg-gray-50 dark:bg-gray-900">
			{/* Hero Section */}
			<section className="pt-16 pb-24 sm:pt-24 sm:pb-32">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="lg:grid lg:grid-cols-12 lg:gap-8">
						<div className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left">
							<motion.h1
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5 }}
								className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl"
							>
								<span className="block">{HeroContent?.title}</span>
								<span className="block text-primary-600 dark:text-primary-500">{HeroContent?.subtitle}</span>
							</motion.h1>
							<motion.p
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.1 }}
								className="mt-6 text-xl text-gray-600 dark:text-gray-300"
							>
                                {HeroContent?.description}
							</motion.p>
							<motion.div
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.5, delay: 0.2 }}
								className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0"
							>
								<Link to={HeroContent?.ctaLink || '/upload'}>
									<Button
										size="lg"
										className="w-full sm:w-auto"
										leftIcon={<Upload size={20} />}
									>
										{/* Send a File */}
                                        {HeroContent?.ctaText}
									</Button>
								</Link>
								<p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
									No registration required. Free for files up to 20GB.
								</p>
							</motion.div>
						</div>
						<div className={`mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center`}>
							<motion.div
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ duration: 0.6 }}
								className="relative mx-auto w-full rounded-lg shadow-lg lg:max-w-md"
							>
								<div className="relative block w-full bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
									<img
										className="w-full"
										src={HeroContent?.backgroundImage}
										alt="File sharing illustration"
									/>
									<div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
										<div className="p-6">
											<h2 className="text-white text-xl font-bold">Secure File Sharing</h2>
											<p className="text-white/80 mt-1">With end-to-end encryption</p>
										</div>
									</div>
								</div>
							</motion.div>
						</div>
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className={`py-16 bg-white dark:bg-gray-800 ${whyChooseUs && whyChooseUs.length > 0 ? 'block' : 'hidden'}`}>
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                        	Why choose FileTemp?
                        </h2>
                        <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                            Simple, secure, and lightning-fast file sharing without compromises.
                        </p>
                    </div>

                    <div className="mt-16">
                        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {
								whyChooseUs?.map((feature, index) => {
                                    const IconComponent = iconMap[feature.icon?.trim()] || null;
                                    return (
                                        <motion.div
                                            key={index}
                                            whileHover={{ y: -5 * Math.max(index,0) }}
                                            transition={{duration: 0.3, delay: index * 0.1}}
                                            className="pt-6 rounded-lg bg-gray-50 dark:bg-gray-900"
                                        >
                                            <div className="flow-root px-6 pb-8">
                                                <div className="-mt-6">
                                                    <div>
                                                        <span className="inline-flex items-center justify-center p-3 bg-primary-500 rounded-md shadow-lg">
                                                            {
                                                                IconComponent && <IconComponent className="h-6 w-6 text-white" aria-hidden="true" />
                                                            }
                                                        </span>
                                                    </div>
                                                    <h3 className="mt-8 text-lg font-medium text-gray-900 dark:text-white">{feature.title}</h3>
                                                    <p className="mt-5 text-base text-gray-600 dark:text-gray-400">
                                                        {feature.description}
                                                    </p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )
                                })
                            }
                        </div>
                    </div>
				</div>
			</section>
            {/* Statistics Section */}
            <section className={`py-16 bg-white dark:bg-gray-800 ${statistics && statistics.length > 0 ? 'block' : 'hidden'}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                            Platform Statistics
                        </h2>
                        <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                            Real-time insights into how FileTemp is helping people share files every day.
                        </p>
                    </div>

                    <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 text-center">
                        {statistics && statistics.length > 0 && [...statistics].sort((a, b) => a.order - b.order).map((stat, index) => {
                            const IconComponent = iconMap[stat.icon?.trim()] || null;

                            return (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5, delay: index * 0.1 }}
                                    viewport={{ once: true }}
                                    className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow p-6"
                                >
                                    {IconComponent && (
                                        <div className="flex justify-center mb-4">
                                            <IconComponent className="h-8 w-8 text-primary-600 dark:text-primary-400" />
                                        </div>
                                    )}
                                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{stat.value}</p>
                                    <p className="mt-1 text-lg font-medium text-gray-600 dark:text-gray-300">{stat.label}</p>
                                    {stat.description && (
                                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{stat.description}</p>
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>



			{/* How It Works Section */}
			<section className={`py-16 bg-gray-50 dark:bg-gray-900 ${howItWorks && howItWorks.length > 0 ? 'block' : 'hidden'}`}>
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center">
						<h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
							How It Works
						</h2>
						<p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
							Sharing files has never been easier. Just three simple steps.
						</p>
					</div>

					<div className="mt-16">
						<div className="relative">
							<div className="absolute inset-0 flex items-center" aria-hidden="true">
								<div className="w-full border-t border-gray-300 dark:border-gray-700"></div>
							</div>
							<div className="relative flex justify-center">
								<span className="px-3 bg-gray-50 dark:bg-gray-900 text-lg font-medium text-gray-900 dark:text-white">
									Simple steps
								</span>
							</div>
						</div>

						<div className="mt-8 max-w-lg mx-auto grid gap-5 lg:grid-cols-3 lg:max-w-none">
                            {
                                howItWorks && howItWorks.length > 0 && howItWorks.map((step, index) => {
                                    return (
                                        <motion.div
                                            key={index}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.5,delay: index * 0.1 }}
                                            viewport={{ once: true }}
                                            className="flex flex-col rounded-lg shadow-lg overflow-hidden"
                                        >
                                            <div className="flex-1 bg-white dark:bg-gray-800 p-6 flex flex-col justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center">
                                                        <span className="h-10 w-10 rounded-full bg-primary-500 flex items-center justify-center text-white text-lg font-bold">
                                                            {index + 1}
                                                        </span>
                                                        <p className="ml-3 text-xl font-semibold text-gray-900 dark:text-white">{step.title}</p>
                                                    </div>
                                                    <p className="mt-4 text-base text-gray-600 dark:text-gray-300">
                                                        {step.description}
                                                    </p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )
                                })
                            }
						</div>
					</div>
				</div>
			</section>

			{/* CTA Section */}
			<section className={`bg-primary-700 dark:bg-primary-900`}>
				<div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:py-16 lg:px-8 lg:flex lg:items-center lg:justify-between">
					<h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
						<span className="block">Ready to get started?</span>
						<span className="block text-primary-300">Share your first file today.</span>
					</h2>
					<div className="mt-8 flex lg:mt-0 lg:flex-shrink-0">
						<div className="inline-flex rounded-md shadow">
							<Link to={HeroContent?.ctaLink || '/upload'}>
								<Button
									size="lg"
									className="bg-white text-primary-700 hover:bg-gray-100"
									leftIcon={<Upload size={20} />}
								>
									{HeroContent?.ctaText}
								</Button>
							</Link>
						</div>
						<div className="ml-3 inline-flex rounded-md shadow">
							<Link to="/signup">
								<Button
									variant="outline"
									size="lg"
									className="border-white text-white hover:bg-primary-600"
								>
									Sign Up Free
								</Button>
							</Link>
						</div>
					</div>
				</div>
			</section>

			{/* Testimonials Section */}
			<section className={`py-16 bg-white dark:bg-gray-800 overflow-hidden ${Testimonials && Testimonials.length > 0 ? 'block' : 'hidden'}`}>
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
                        	Trusted by thousands
                        </h2>
                        <p className="mt-4 max-w-2xl text-xl text-gray-600 dark:text-gray-300 mx-auto">
                        	See what our users have to say about FileTemp.
                        </p>
                    </div>
                    <div className="mt-16 grid gap-8 lg:grid-cols-3">

                        {
                            Testimonials && Testimonials.length > 0 && Testimonials.map((testimonial,index) => {
                                return (
                                    <motion.div
                                        key={index}
                                        whileHover={{ y: -5 * index }}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.5, delay: index * 0.1 }}
                                        className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-md p-6"
                                    >
                                            <div className="flex items-center mb-4">
                                                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                                                    {getInitials(testimonial.name)}
                                                </div>
                                                <div className="ml-4">
                                                    <h4 className="text-lg font-bold text-gray-900 dark:text-white">{testimonial.name}</h4>
                                                    <span className="text-gray-600 dark:text-gray-400">•</span>
                                                    <span className="text-gray-600 dark:text-gray-400">{testimonial.role}</span>
                                                    <span className="text-gray-600 dark:text-gray-400">•</span>
                                                    <span className="text-gray-600 dark:text-gray-400">{testimonial.company}</span>
                                                </div>
                                            </div>
                                            <p className="text-gray-700 dark:text-gray-300">
                                                {testimonial.content}
                                            </p>
                                            <div className="mt-4 flex">
                                                {[...Array(testimonial.rating)].map((_, i) => (
                                                    <span key={i} className="text-yellow-400">★</span>
                                                ))}
                                                {[...Array(5 - testimonial.rating)].map((_, i) => (
                                                    <span key={i} className="text-gray-300">★</span>
                                                ))}
                                            </div>
                                        </motion.div>
                                )
                            })
                        }
                    </div>
				</div>
			</section>
		</div>
	);
};