import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, Edit3, Eye, Globe, Quote, BarChart3 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHomePageContent, updateHomePageContent } from '../store-slice/homepage-slice';
import { SortableList } from '../components/helpers/SortableList';
import Spinner from '../components/helpers/Spinner';
import { useData } from '../context/DataContext';
import * as LucideIcons from 'lucide-react';
import logger from '../utils/logger.utils';


export const HomeContent = () => {
    const{
		isLoading,
        HomePageContent,
    } = useSelector(state=> state.homepage)
	const{
		medias,
	} = useData();
    const dispatch = useDispatch();
    const [activeTab, setActiveTab] = useState('hero');
    const [isEditing, setIsEditing] = useState(null);

    // Hero/Dialogue Section
    const [heroSection, setHeroSection] = useState(null);

    // Testimonials
    const [testimonials, setTestimonials] = useState([]);

    // Why Choose Us
    const [whyChooseUs, setWhyChooseUs] = useState([]);

    // Stats Section
    const [stats, setStats] = useState([]);

    const[howItWorks,setHowItWorks] = useState([])
    
    const [demoVideosSection, setDemoVideosSection] = useState({
        title: '',
        description: '',
        demoVideos: [],
        enable: true
    });

    const tabs = [
        { id: 'hero', name: 'Hero Section', icon: Globe },
        { id: 'testimonials', name: 'Testimonials', icon: Edit3 },
        { id: 'features', name: 'Why Choose Us', icon: Plus },
        { id: 'howItWorks', name: 'How It Works', icon: Quote },
        { id: 'stats', name: 'Statistics', icon: BarChart3 },
        { id: 'demoVideos', name: 'Demo Video', icon: Eye }
    ];
    const addNewHowItWork = () => {
        const newHowItWork = {
            title: '',
            description: '',
            icon: 'FolderPlus',
            enable: true
        };
        setHowItWorks([...howItWorks, newHowItWork]);
    }
    const updateHowItWork = (index, updates) => {
        setHowItWorks(howItWorks.map((h,i) => i === index? {...h,...updates } : h));
    };
    const deleteHowItWork = (index) => {
        setHowItWorks(howItWorks.filter((_,i) => i!== index));
    };

    const addTestimonial = () => {
        const newTestimonial = {
            name: '',
            role: '',
            company: '',
            content: '',
            rating: 5,
            avatar: '',
            enable: true
        };
        setTestimonials([...testimonials, newTestimonial]);
    };

    const updateTestimonial = (index, updates) => {
        setTestimonials(testimonials.map((t,i) => i === index ? { ...t, ...updates } : t));
    };

    const deleteTestimonial = (index) => {
        setTestimonials(testimonials.filter((_,i) => i !== index));
    };

    const addFeature = () => {
        const newFeature = {
            id: `feature-${Date.now()}-${Math.random().toString(16).slice(2)}`, // stable unique id
            title: '',
            description: '',
            icon: 'Star',
            enable: true
        };
        setWhyChooseUs([...whyChooseUs, newFeature]);
    };

    const updateFeature = (index, updates) => {
        setWhyChooseUs(whyChooseUs.map((f,i) => i === index ? { ...f, ...updates } : f));
    };

    const deleteFeature = (index) => {
        setWhyChooseUs(whyChooseUs.filter((_,i) => i !== index));
    };

    const addStat = () => {
        const newStat = {
            label: '',
            value: '',
            description: '',
            enable: true
        };
        setStats([...stats, newStat]);
        setIsEditing(newStat.length + 1);
    };

    const updateStat = (index, updates) => {
        setStats(stats.map((s,i) => i === index ? { ...s, ...updates } : s));
    };

    const deleteStat = (index) => {
        setStats(stats.filter((_,i) => i !== index));
    };

    const addDemoVideo = () => {
		setDemoVideosSection(section => ({
			...section,
			demoVideos: [
				...section.demoVideos,
				{
					id: `feature-${Date.now()}-${Math.random().toString(16).slice(2)}`, // stable unique id
					title: '',
					description: '',
					videoUrl: '',
					thumbnailUrl: '',
					cta: { text: '', link: '' }
				}
			]
		}));
    };
	logger.log("demoVideosSection",demoVideosSection);
    const updateDemoVideo = (index, updates) => {
        setDemoVideosSection(section => ({
            ...section,
            demoVideos: section.demoVideos.map((v, i) => i === index ? { ...v, ...updates } : v)
        }));
    };
    const deleteDemoVideo = (index) => {
        setDemoVideosSection(section => ({
            ...section,
            demoVideos: section.demoVideos.filter((_, i) => i !== index)
        }));
    };

    const handleSaveChanges = () => {
		dispatch(updateHomePageContent({
			HeroContent: heroSection,
			Testimonials: testimonials,
			whyChooseUs: whyChooseUs.filter(f => f.title.trim() !== '' ||  f.description.trim() !== '' || f.icon.trim() !== ''),
			statistics: stats,
			howItWorks: howItWorks,
            demoVideos: demoVideosSection
		}));
	};

    useEffect(()=>{
        if(HomePageContent){
            setHeroSection(HomePageContent.HeroContent)
            setTestimonials(HomePageContent.Testimonials)
            setWhyChooseUs(HomePageContent.whyChooseUs)
			setHowItWorks(HomePageContent.howItWorks)
            setStats(HomePageContent.statistics)
            setDemoVideosSection(HomePageContent.DemoVideos || { title: '', description: '', demoVideos: [], enable: true });
        }
    },[HomePageContent])
    useEffect(()=>{
        dispatch(fetchHomePageContent());
    },[])
	logger.log("HomePageContent loaded successfully!",whyChooseUs);
	

    // Helper: List of available icons for selection
	const ICON_OPTIONS = [
		'Star', 'Shield', 'Lock', 'Clock', 'FolderPlus', 'Globe', 'Edit3', 'Eye', 'Quote', 'BarChart3', 'Save', 'Plus', 'Trash2'
		// Add more Lucide icon names as needed
	];

	// Icon selection grid component
	function IconGridSelector({ value, onChange }) {
		return (
			<div className="grid grid-cols-5 gap-3 py-2">
				{ICON_OPTIONS.map(iconName => {
					const IconComp = LucideIcons[iconName];
					return (
						<button
							key={iconName}
							type="button"
							onClick={() => onChange(iconName)}
							className={`flex flex-col items-center justify-center border rounded-md p-2 hover:bg-indigo-50 dark:hover:bg-indigo-900
							${value === iconName ? 'border-indigo-500 bg-indigo-100 dark:bg-indigo-800' : 'border-gray-200 dark:border-gray-700'}`}
						>
							<IconComp className="h-6 w-6 mb-1" />
							<span className="text-xs">{iconName}</span>
						</button>
					);
				})}
			</div>
		);
	}

    const renderHeroSection = () => (
        <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Hero Section Content</h3>
                <div className="grid grid-cols-1 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Main Title</label>
                        <input
                            type="text"
                            value={heroSection?.title}
                            onChange={(e) => setHeroSection({ ...heroSection, title: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Subtitle</label>
                        <input
                            type="text"
                            value={heroSection?.subtitle}
                            onChange={(e) => setHeroSection({ ...heroSection, subtitle: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <textarea
                            rows={3}
                            value={heroSection?.description}
                            onChange={(e) => setHeroSection({ ...heroSection, description: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">CTA Button Text</label>
                            <input
                                type="text"
                                value={heroSection?.ctaText}
                                onChange={(e) => setHeroSection({ ...heroSection, ctaText: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">CTA Link</label>
                            <input
                                type="text"
                                value={heroSection?.ctaLink}
                                onChange={(e) => setHeroSection({ ...heroSection, ctaLink: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>
                    <div className='flex flex-col gap-4 justify-center items-center'>
						<label className="block text-sm font-medium text-gray-700 mb-2">Background Image</label>
						<select
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							value={heroSection?.backgroundImage}
							onChange={(e) => setHeroSection({ ...heroSection, backgroundImage: e.target.value })}
						>
							<option value="">Select Background Image</option>
							{medias.map((media) => (
								<option key={media.id} value={media.url}>
									{media.name}
								</option>
							))}
						</select>
						{
							heroSection?.backgroundImage && (
								<img
									src={heroSection?.backgroundImage}
									alt="Preview"
									className="mb-2 h-min w-min object-cover"
								/>
							)
						}
						<div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">backGroundImageAlt</label>
                            <input
                                type="text"
                                value={heroSection?.backgroundImageAlt}
                                onChange={(e) => setHeroSection({ ...heroSection, backgroundImageAlt: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
					</div>
                    <div className='flex flex-col gap-4 justify-center items-center'>
						<label className="block text-sm font-medium text-gray-700 mb-2">Demo Video File</label>
						<select
							className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
							value={heroSection?.demoVideo}
							onChange={(e) => setHeroSection({ ...heroSection, demoVideo: e.target.value })}
						>
							<option value="">Select Demo Video</option>
							{medias
								.filter(media => media.type && media.type.startsWith('video'))
								.map((media) => (
									<option key={media._id} value={media.url}>
										{media.name}
									</option>
								))}
						</select>
						{heroSection?.demoVideo && (
							<video
								src={heroSection.demoVideo}
								controls
								className="mt-2 w-full max-w-md rounded shadow"
							/>
						)}
					</div>
                </div>
            </div>
        </div>
    );

    const renderTestimonials = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Customer Testimonials</h3>
                <button
                    onClick={addTestimonial}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
					<Plus className="h-4 w-4 mr-2" />
					Add Testimonial
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6">
                <SortableList
                    items={testimonials}
                    onReorder={(newList) => setTestimonials(newList)}
                    getId={(item) => item._id ?? `item-${Math.random()}`} // ensure unique
                    renderItem={(testimonial, index) => (
                        <div key={index} className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-start mb-4">
                                <h4 className="text-md font-medium text-gray-900">
                                    {testimonial.name || 'New Testimonial'}
                                </h4>
                                <div className="flex space-x-2">
                                    <button
                                    onClick={() => setIsEditing(isEditing === index ? null : index)}
                                    className="text-indigo-600 hover:text-indigo-900"
                                    >
                                        <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => deleteTestimonial(index)}
                                        className="text-red-600 hover:text-red-900"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {isEditing === index ? (
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="grid grid-cols-2 gap-4">
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
											<input
												type="text"
												value={testimonial.name}
												onChange={(e) => updateTestimonial(index, { name: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											/>
										</div>
										<div>
											<label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
											<input
												type="text"
												value={testimonial.role}
												onChange={(e) => updateTestimonial(index, { role: e.target.value })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
											/>
										</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            id={`enable-${index}`}
                                            type="checkbox"
                                            checked={testimonial.enable !== false}
                                            onChange={(e)=> updateTestimonial(index,{ enable: e.target.checked })}
                                            className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                        />
                                        <label htmlFor={`enable-${index}`} className="text-sm text-gray-700">Enabled (show on site)</label>
                                    </div>
                                    <div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
										<input
											type="text"
											value={testimonial.company}
											onChange={(e) => updateTestimonial(index, { company: e.target.value })}
										 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Testimonial Content</label>
                                        <textarea
                                            rows={3}
                                            value={testimonial.content}
                                            onChange={(e) => updateTestimonial(index, { content: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Rating (1-5)</label>
                                            <select
												value={testimonial.rating}
												onChange={(e) => updateTestimonial(index, { rating: parseInt(e.target.value) })}
												className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            >
												{[1, 2, 3, 4, 5].map((num,i) => (
													<option key={i} value={num}>{num} Star{num > 1 ? 's' : ''}</option>
												))}
                                            </select>
                                        </div>
                                        <div className='flex gap-4 justify-center items-center'>
											<div className='flex flex-col w-full flex-1'>
												<label className="block text-sm font-medium text-gray-700 mb-1">Avatar URL</label>
												<select
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
													value={testimonial?.avatar || "https://example.com/avatar.jpg"}
													onChange={(e) => updateTestimonial(index, { avatar: e.target.value })}
												>
													<option value="">Select Avatar</option>
													{medias.map((media,i) => (
														<option key={i} value={media.url}>
															{media.name}
														</option>
													))}
												</select>
											</div>
											{
												testimonial?.avatar && (
													<img
														src={testimonial?.avatar}
														alt={`Avatar of ${testimonial?.name}`}
														className="mb-2 h-20 w-20 object-cover rounded-md"
													/>
												)
											}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <span className="text-sm font-medium text-gray-900">{testimonial.name}</span>
                                        <span className="text-sm text-gray-500">•</span>
                                        <span className="text-sm text-gray-500">{testimonial.role}</span>
                                        <span className="text-sm text-gray-500">•</span>
                                        <span className="text-sm text-gray-500">{testimonial.company}</span>
                                        {testimonial.enable === false && (
                                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-200 text-gray-700">Disabled</span>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-700">{testimonial.content}</p>
                                    <div className="flex items-center">
                                        {[...Array(testimonial.rating)].map((_, i) => (
                                            <span key={i} className="text-yellow-400">★</span>
                                        ))}
                                        {[...Array(5 - testimonial.rating)].map((_, i) => (
                                            <span key={i} className="text-gray-300">★</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                        </div>
                    )}
                />
            </div>
        </div>
    );

    const renderFeatures = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Why Choose Us Features</h3>
                <button
                    onClick={addFeature}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Feature
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SortableList
                    items={whyChooseUs}
                    onReorder={(newList) => setWhyChooseUs(newList)}
                    getId={(item) => item._id || item.id || `Choose-${Math.random()}`} // use stable id
                    renderItem={(choosing,index)=>(
                        <div key={index} className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-start mb-4">
                                <h4 className="text-md font-medium text-gray-900">
                                    {choosing.title || 'New Feature'}
                                </h4>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => setIsEditing(isEditing === index ? null : index)}
                                        className="text-indigo-600 hover:text-indigo-900"
                                    >
                                        <Edit3 className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => deleteFeature(index)}
                                        className="text-red-600 hover:text-red-900"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {isEditing === index ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                        <input
                                            type="text"
                                            value={choosing.title}
                                            onChange={(e) => updateFeature(index, { title: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                        <textarea
                                            rows={3}
                                            value={choosing.description}
                                            onChange={(e) => updateFeature(index, { description: e.target.value })}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
                                        <IconGridSelector
                                            value={choosing.icon}
                                            onChange={icon => updateFeature(index, { icon })}
                                        />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            id={`enable-${index}`}
                                            type="checkbox"
                                            checked={choosing.enable !== false}
                                            onChange={(e)=> updateFeature(index,{ enable: e.target.checked })}
                                            className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                        />
                                        <label htmlFor={`enable-${index}`} className="text-sm text-gray-700">Enabled (show on site)</label>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                      {LucideIcons[choosing.icon] && React.createElement(LucideIcons[choosing.icon], { className: "h-5 w-5" })}
                                      <span className="text-sm font-medium">{choosing.title}</span>
                                    </div>
                                    <p className="text-sm text-gray-700">{choosing.description}</p>
                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <span>Icon: {choosing.icon}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                
                />
            </div>
        </div>
    );
    const renderHowIteWorks = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">How It Works</h3>
                <button
                    onClick={addNewHowItWork}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add How It Works Step
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				<SortableList
					items={howItWorks}
					onReorder={(newList) => setHowItWorks(newList)}
					getId={(item) => item._id || item.title || `item-${Math.random()}`} // ensure unique
					renderItem={(howItWork,index)=>(
						<div key={index} className="bg-white shadow rounded-lg p-6">
							<div className="flex justify-between items-start mb-4">
								<h4 className="text-md font-medium text-gray-900">
									{howItWork.title || 'New How It Works Step'}
								</h4>
								<div className="flex space-x-2">
									<button
										onClick={() => setIsEditing(isEditing === index ? null : index)}
										className="text-indigo-600 hover:text-indigo-900"
									>
										<Edit3 className="h-4 w-4" />
									</button>
									<button
										onClick={() => deleteHowItWork(index)}
										className="text-red-600 hover:text-red-900"
									>
										<Trash2 className="h-4 w-4" />
									</button>
								</div>
							</div>

							{isEditing === index ? (
								<div className="space-y-4">
									<div>
										<label htmlFor='title' className="block text-sm font-medium text-gray-700 mb-1">Title</label>
										<input
											type="text"
											value={howItWork.title}
											onChange={(e) => updateHowItWork(index, { title: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
										<textarea
											rows={3}
											value={howItWork.description}
											onChange={(e) => updateHowItWork(index, { description: e.target.value })}
											className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
										/>
									</div>
									<div>
										<label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
										<IconGridSelector
											value={howItWork.icon}
											onChange={icon => updateHowItWork(index, { icon })}
										/>
									</div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            id={`enable-${index}`}
                                            type="checkbox"
                                            checked={howItWork.enable !== false}
                                            onChange={(e)=> updateHowItWork(index,{ enable: e.target.checked })}
                                            className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                        />
                                        <label htmlFor={`enable-${index}`} className="text-sm text-gray-700">Enabled (show on site)</label>
                                    </div>
								</div>
							) : (
								<div className="space-y-2">
									<p className="text-sm text-gray-700">{howItWork.description}</p>
									<div className="flex items-center justify-between text-xs text-gray-500">
										<span>Icon: {howItWork.icon}</span>
									</div>
								</div>
							)}
						</div>
					)}
				/>
            </div>
        </div>
    );

    const renderStats = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Statistics Section</h3>
                <button
                    onClick={addStat}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Statistic Item
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats && stats.length > 0 && (
                        <SortableList
                            items={stats}
                            onReorder={(newList) => setStats(newList)}
                            getId={(item) => item._id || item.title || `item-${Math.random()}`} // ensure unique
                            renderItem={(stat,index)=>(
                                <div key={index} className="bg-white shadow rounded-lg p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <h4 className="text-md font-medium text-gray-900">
                                            {stat.label || 'New Stat'}
                                        </h4>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => setIsEditing(isEditing === index ? null : index)}
                                                className="text-indigo-600 hover:text-indigo-900"
                                            >
                                                <Edit3 className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => deleteStat(index)}
                                                className="text-red-600 hover:text-red-900"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {isEditing === index ? (
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
                                                <input
                                                    type="text"
                                                    value={stat.label}
                                                    onChange={(e) => updateStat(index, { label: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                                                <input
                                                    type="text"
                                                    value={stat.value}
                                                    onChange={(e) => updateStat(index, { value: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="2.5M+, 99.9%, etc."
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                                <input
                                                    type="text"
                                                    value={stat.description}
                                                    onChange={(e) => updateStat(index, { description: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    id={`enable-${index}`}
                                                    type="checkbox"
                                                    checked={stat.enable !== false}
                                                    onChange={(e)=> updateStat(index,{ enable: e.target.checked })}
                                                    className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                                                />
                                                <label htmlFor={`enable-${index}`} className="text-sm text-gray-700">Enabled (show on site)</label>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <div className="text-2xl font-bold text-indigo-600">{stat.value}</div>
                                            <p className="text-sm text-gray-700">{stat.description}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        />
                    )
                }
                
            </div>
        </div>
    );

    const renderDemoVideosSection = () => (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">Demo Video Section</h3>
                <button
                    onClick={addDemoVideo}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Demo Video
                </button>
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Section Title</label>
                <input
                    type="text"
                    value={demoVideosSection.title}
                    onChange={e => setDemoVideosSection(s => ({ ...s, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </div>
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Section Description</label>
                <textarea
                    rows={2}
                    value={demoVideosSection.description}
                    onChange={e => setDemoVideosSection(s => ({ ...s, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </div>
            <div className="mb-4 flex items-center gap-2">
                <input
                    id="enable-demo-section"
                    type="checkbox"
                    checked={demoVideosSection.enable !== false}
                    onChange={e => setDemoVideosSection(s => ({ ...s, enable: e.target.checked }))}
                    className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                />
                <label htmlFor="enable-demo-section" className="text-sm text-gray-700">Enabled (show on site)</label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{
					demoVideosSection && demoVideosSection.demoVideos && demoVideosSection.demoVideos.length > 0 && (
						<SortableList
							items={demoVideosSection.demoVideos}
                            onReorder={(newList) => setDemoVideosSection(s => ({ ...s, demoVideos: newList }))}
                            getId={(item) => item._id ?? `item-${Math.random()}`} // ensure unique
							renderItem={((video, index) => (
								<div key={index} className="bg-white shadow rounded-lg p-6">
									<div className="flex justify-between items-start mb-4">
										<h4 className="text-md font-medium text-gray-900">{video.title || 'New Demo Video'}</h4>
										<div className="flex space-x-2">
											<button
												onClick={() => setIsEditing(isEditing === index ? null : index)}
												className="text-indigo-600 hover:text-indigo-900"
											>
												<Edit3 className="h-4 w-4" />
											</button>
											<button
												onClick={() => deleteDemoVideo(index)}
												className="text-red-600 hover:text-red-900"
											>
												<Trash2 className="h-4 w-4" />
											</button>
										</div>
									</div>
									{isEditing === index ? (
										<div className="space-y-4">
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
												<input
													type="text"
													value={video.title}
													onChange={e => updateDemoVideo(index, { title: e.target.value })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												/>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
												<textarea
													rows={2}
													value={video.description}
													onChange={e => updateDemoVideo(index, { description: e.target.value })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												/>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Video</label>
												<select
													value={video.videoUrl}
													onChange={e => updateDemoVideo(index, { videoUrl: e.target.value })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												>
													<option value="">Select Video</option>
													{medias.filter(m => m.type && m.type.startsWith('video')).map((media) => (
														<option key={media._id} value={media.url}>{media.name}</option>
													))}
												</select>
												{video.videoUrl && (
													<video src={video.videoUrl} controls className="mt-2 w-full max-w-md rounded shadow" />
												)}
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">Thumbnail</label>
												<select
													value={video.thumbnailUrl}
													onChange={e => updateDemoVideo(index, { thumbnailUrl: e.target.value })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												>
													<option value="">Select Thumbnail</option>
													{medias.filter(m => m.type && m.type.startsWith('image')).map((media) => (
														<option key={media._id} value={media.url}>{media.name}</option>
													))}
												</select>
												{video.thumbnailUrl && (
													<img src={video.thumbnailUrl} alt="Thumbnail" className="mt-2 h-20 w-20 object-cover rounded" />
												)}
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">CTA Text</label>
												<input
													type="text"
													value={video.cta?.text || ''}
													onChange={e => updateDemoVideo(index, { cta: { ...video.cta, text: e.target.value } })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												/>
											</div>
											<div>
												<label className="block text-sm font-medium text-gray-700 mb-1">CTA Link</label>
												<input
													type="text"
													value={video.cta?.link || ''}
													onChange={e => updateDemoVideo(index, { cta: { ...video.cta, link: e.target.value } })}
													className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
												/>
											</div>
										</div>
									) : (
										<div className="space-y-2">
											<div className="flex items-center gap-2">
												{video.thumbnailUrl && (
													<img src={video.thumbnailUrl} alt="Thumbnail" className="h-10 w-10 object-cover rounded" />
												)}
												<span className="text-sm font-medium">{video.title}</span>
											</div>
											<p className="text-sm text-gray-700">{video.description}</p>
											{video.videoUrl && (
												<video src={video.videoUrl} controls className="mt-2 w-full max-w-xs rounded shadow" />
											)}
											<div className="flex items-center text-xs text-gray-500">
												<span>CTA: {video.cta?.text}</span>
												<span className="ml-2">Link: {video.cta?.link}</span>
											</div>
										</div>
									)}
								</div>
							))}
						/>
					)
				}
                {/* {demoVideosSection.demoVideos.map((video, index) => (
                    <div key={index} className="bg-white shadow rounded-lg p-6">
                        <div className="flex justify-between items-start mb-4">
                            <h4 className="text-md font-medium text-gray-900">{video.title || 'New Demo Video'}</h4>
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => setIsEditing(isEditing === index ? null : index)}
                                    className="text-indigo-600 hover:text-indigo-900"
                                >
                                    <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                    onClick={() => deleteDemoVideo(index)}
                                    className="text-red-600 hover:text-red-900"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        {isEditing === index ? (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                    <input
                                        type="text"
                                        value={video.title}
                                        onChange={e => updateDemoVideo(index, { title: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                    <textarea
                                        rows={2}
                                        value={video.description}
                                        onChange={e => updateDemoVideo(index, { description: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Video</label>
                                    <select
                                        value={video.videoUrl}
                                        onChange={e => updateDemoVideo(index, { videoUrl: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="">Select Video</option>
                                        {medias.filter(m => m.type && m.type.startsWith('video')).map((media) => (
                                            <option key={media._id} value={media.url}>{media.name}</option>
                                        ))}
                                    </select>
                                    {video.videoUrl && (
                                        <video src={video.videoUrl} controls className="mt-2 w-full max-w-md rounded shadow" />
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Thumbnail</label>
                                    <select
                                        value={video.thumbnailUrl}
                                        onChange={e => updateDemoVideo(index, { thumbnailUrl: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="">Select Thumbnail</option>
                                        {medias.filter(m => m.type && m.type.startsWith('image')).map((media) => (
                                            <option key={media._id} value={media.url}>{media.name}</option>
                                        ))}
                                    </select>
                                    {video.thumbnailUrl && (
                                        <img src={video.thumbnailUrl} alt="Thumbnail" className="mt-2 h-20 w-20 object-cover rounded" />
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">CTA Text</label>
                                    <input
                                        type="text"
                                        value={video.cta?.text || ''}
                                        onChange={e => updateDemoVideo(index, { cta: { ...video.cta, text: e.target.value } })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">CTA Link</label>
                                    <input
                                        type="text"
                                        value={video.cta?.link || ''}
                                        onChange={e => updateDemoVideo(index, { cta: { ...video.cta, link: e.target.value } })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    {video.thumbnailUrl && (
                                        <img src={video.thumbnailUrl} alt="Thumbnail" className="h-10 w-10 object-cover rounded" />
                                    )}
                                    <span className="text-sm font-medium">{video.title}</span>
                                </div>
                                <p className="text-sm text-gray-700">{video.description}</p>
                                {video.videoUrl && (
                                    <video src={video.videoUrl} controls className="mt-2 w-full max-w-xs rounded shadow" />
                                )}
                                <div className="flex items-center text-xs text-gray-500">
                                    <span>CTA: {video.cta?.text}</span>
                                    <span className="ml-2">Link: {video.cta?.link}</span>
                                </div>
                            </div>
                        )}
                    </div>
                ))} */}
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-gray-900">Home Page Content</h1>
                <div className="flex space-x-3">
                    <button 
                        onClick={handleSaveChanges}
                        className="inline-flex gap-2 items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
						{
							isLoading && <Spinner className="h-4 w-4 mr-2" />
						}
                        <Save className="h-4 w-4 mr-2" />
                        Save All Changes
                    </button>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="bg-white shadow rounded-lg">
                <div className="border-b border-gray-200">
                    <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => (setActiveTab(tab.id),setIsEditing(null))}
                                    className={`${
                                        activeTab === tab.id
                                        ? 'border-indigo-500 text-indigo-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
                                >
                                    {
                                        tab.icon ? <Icon className="h-4 w-4 mr-2" /> : null
                                    }
                                    {tab.name}
                                </button>
                            );
                        })}
                    </nav>
                </div>

                <div className="p-6">
                    {activeTab === 'hero' && renderHeroSection()}
                    {activeTab === 'testimonials' && renderTestimonials()}
                    {activeTab === 'features' && renderFeatures()}
                    {activeTab === 'howItWorks' && renderHowIteWorks()}
                    {activeTab === 'stats' && renderStats()}
                    {activeTab === 'demoVideos' && renderDemoVideosSection()}
                </div>
            </div>
        </div>
    );
};