import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2, Edit3, Eye, Globe, Quote, BarChart3 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHomePageContent, updateHomePageContent } from '../store-slice/homepage-slice';
import { SortableList } from '../components/helpers/SortableList';


export const HomeContent = () => {
    const{
        HomePageContent,
    } = useSelector(state=> state.homepage)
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

    const[howItWorks,setHowItWorks] = useState([
        {
            title: 'Choose Files',
            description: 'Upload your files securely',
            icon: 'FolderPlus',
            order: 1
        },
        {
            title: 'Share Files',
            description: 'Share your files with your team or clients',
            icon: 'Zap',
            order: 2
        },
        {
            title: 'Download Files',
            description: 'Access your files securely and easily',
            icon: 'Download',
            order: 3
        }

    ])
    
    const tabs = [
        { id: 'hero', name: 'Hero Section', icon: Globe },
        { id: 'testimonials', name: 'Testimonials', icon: Edit3 },
        { id: 'features', name: 'Why Choose Us', icon: Plus },
        { id: 'howItWorks', name: 'How It Works', icon: Quote },
        { id: 'stats', name: 'Statistics', icon: BarChart3 }
    ];
    const addNewHowItWork = () => {
        const newHowItWork = {
            title: '',
            description: '',
            icon: 'FolderPlus',
            order: howItWorks.length + 1
        };
        setHowItWorks([...howItWorks, newHowItWork]);
        setIsEditing(howItWorks.length + 1);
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
            avatar: ''
        };
        setTestimonials([...testimonials, newTestimonial]);
        setIsEditing(testimonials.length + 1);
    };

    const updateTestimonial = (index, updates) => {
        setTestimonials(testimonials.map((t,i) => i === index ? { ...t, ...updates } : t));
    };

    const deleteTestimonial = (index) => {
        setTestimonials(testimonials.filter((_,i) => i !== index));
    };

    const addFeature = () => {
        const newFeature = {
            title: '',
            description: '',
            icon: 'Star',
            order: whyChooseUs.length + 1
        };
        setWhyChooseUs([...whyChooseUs, newFeature]);
        setIsEditing(whyChooseUs.length + 1);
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
            order: stats.length + 1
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

    const handleSaveChanges = ()=>{
        const data = {
            HeroContent:heroSection,
            Testimonials:testimonials,
            whyChooseUs:whyChooseUs,
            statistics:stats,
            howItWorks:howItWorks
        }
        dispatch(updateHomePageContent(data))
    }
    useEffect(()=>{
        if(HomePageContent){
            setHeroSection(HomePageContent.HeroContent)
            setTestimonials(HomePageContent.Testimonials)
            setWhyChooseUs(HomePageContent.whyChooseUs)
            setStats(HomePageContent.statistics)
        }
    },[HomePageContent])
    useEffect(()=>{
        dispatch(fetchHomePageContent());
    },[])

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
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Background Image URL</label>
                        <input
                            type="url"
                            value={heroSection?.backgroundImage || ''}
                            onChange={(e) => setHeroSection({ ...heroSection, backgroundImage: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="https://example.com/image.jpg"
                        />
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
                    getId={(item) => item._id || item.name || `item-${Math.random()}`} // ensure unique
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
                                            {[1, 2, 3, 4, 5].map(num => (
                                                <option key={num} value={num}>{num} Star{num > 1 ? 's' : ''}</option>
                                            ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Avatar URL</label>
                                            <input
                                                type="url"
                                                value={testimonial.avatar || ''}
                                                onChange={(e) => updateTestimonial(index, { avatar: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                placeholder="https://example.com/avatar.jpg"
                                            />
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
                    getId={(item) => item._id || item.title || `item-${Math.random()}`} // ensure unique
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
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Icon Name</label>
                                            <input
                                                type="text"
                                                value={choosing.icon}
                                                onChange={(e) => updateFeature(index, { icon: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                placeholder="Shield, Lock, Clock, etc."
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                                            <input
                                                type="number"
                                                value={choosing.order}
                                                onChange={(e) => updateFeature(index, { order: parseInt(e.target.value) })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <p className="text-sm text-gray-700">{choosing.description}</p>
                                    <div className="flex items-center justify-between text-xs text-gray-500">
                                        <span>Icon: {choosing.icon}</span>
                                        <span>Order: {choosing.order}</span>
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
                {howItWorks && howItWorks.length > 0 && (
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
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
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
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Icon Name</label>
                                                <input
                                                    type="text"
                                                    value={howItWork.icon}
                                                    onChange={(e) => updateHowItWork(index, { icon: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                    placeholder="Shield, Lock, Clock, etc."
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                                                <input
                                                    type="number"
                                                    value={howItWork.order}
                                                    onChange={(e) => updateHowItWork(index, { order: parseInt(e.target.value) })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <p className="text-sm text-gray-700">{howItWork.description}</p>
                                        <div className="flex items-center justify-between text-xs text-gray-500">
                                            <span>Icon: {howItWork.icon}</span>
                                            <span>Order: {howItWork.order}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    />
                )}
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
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Display Order</label>
                                                <input
                                                    type="number"
                                                    value={stat.order}
                                                    onChange={(e) => updateStat(index, { order: parseInt(e.target.value) })}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <div className="text-2xl font-bold text-indigo-600">{stat.value}</div>
                                            <p className="text-sm text-gray-700">{stat.description}</p>
                                            <div className="text-xs text-gray-500">Order: {stat.order}</div>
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

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-gray-900">Home Page Content</h1>
                <div className="flex space-x-3">
                    <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                    </button>
                    <button 
                        onClick={handleSaveChanges}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700">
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
                                    onClick={() => setActiveTab(tab.id)}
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
                </div>
            </div>
        </div>
    );
};