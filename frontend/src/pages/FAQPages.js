import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search,
    ChevronDown,
    ChevronUp,
    HelpCircle,
    Mail,
    Book,
    Zap,
    Users,
    Settings,
    FolderUp,
    ShieldCheck,
    Bell,
    UserCircle,
    Shield,
    CreditCard,
    ArrowUpRight,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { fetchLegalSettings, setHelpFullAndNotFaqs } from '../store-slice/legal-slice';
import SEOManager from '../hooks/SEOManager';
import { CLIENT_URL } from '../config';
import { useLocation } from 'react-router-dom';

// Small helpers
const useDebouncedValue = (value, delay = 180) => {
    const [v, setV] = useState(value);
    useEffect(() => {
        const id = setTimeout(() => setV(value), delay);
        return () => clearTimeout(id);
    }, [value, delay]);
    return v;
};

const getCategoryIcon = (iconName) => {
    const icons = {
        HelpCircle,
        FolderUp,
        ShieldCheck,
        Bell,
        UserCircle,
        Shield,
        CreditCard,
        Zap,
        Settings,
        Users
    };
    return icons[iconName] || HelpCircle;
};

const highlight = (text, q) => {
    if (!q) return text;
    try {
        const parts = String(text).split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
        return parts.map((p, i) =>
            p.toLowerCase() === q.toLowerCase()
                ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-700 px-0.5 rounded">{p}</mark>
                : <span key={i}>{p}</span>
        );
    } catch {
        return text;
    }
};

export const FAQPage = () => {
    const {
        isLoading,
        faqsMeta,
        faqCategories = [],
        faqs = [],
    } = useSelector(state => state.legalSetting);
    const dispatch = useDispatch();
    const location = useLocation();

    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedFAQ, setExpandedFAQ] = useState(null);

    // Load data
    useEffect(() => {
        dispatch(fetchLegalSettings());
    }, [dispatch]);

    // Debounce search for smoother typing
    const debouncedQuery = useDebouncedValue(searchQuery, 200);

    // Filtered FAQs (category + search)
    const filteredFAQs = useMemo(() => {
        const q = debouncedQuery.trim().toLowerCase();
        return (faqs || []).filter(faq => {
            const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
            if (!matchesCategory) return false;
            if (!q) return true;
            return (
                faq.question?.toLowerCase().includes(q) ||
                faq.answer?.toLowerCase().includes(q) ||
                (Array.isArray(faq.tags) && faq.tags.some(t => String(t).toLowerCase().includes(q)))
            );
        });
    }, [faqs, selectedCategory, debouncedQuery]);

    // Scroll to FAQ if #faq-<id> present
    useEffect(() => {
        if (!location.hash) return;
        const el = document.querySelector(location.hash);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            const id = location.hash.replace('#faq-', '');
            setExpandedFAQ(id);
        }
    }, [location]);

    const toggleFAQ = (faqId) => {
        setExpandedFAQ(expandedFAQ === faqId ? null : faqId);
    };

    const markHelpful = (faqId, helpful) => {
        dispatch(setHelpFullAndNotFaqs({ faqId, helpful }));
    };

    const stats = useMemo(() => ({
        totalQuestions: faqs.length || 0,
        totalCategories: faqCategories.length || 0,
        lastUpdated: faqsMeta?.lastUpdated ? new Date(faqsMeta.lastUpdated).toLocaleDateString() : null
    }), [faqs, faqCategories, faqsMeta]);

    const selectedCategoryTitle = useMemo(() => {
		return selectedCategory === 'all' ? 'All Questions'
            : faqCategories.find(c => c.name === selectedCategory)?.name || selectedCategory
	}, [selectedCategory, faqCategories]);

    return (
        <div className="bg-gray-50 dark:bg-gray-900">
            <SEOManager
                title={faqsMeta?.title || 'Frequently Asked Questions – Openbeam'}
                description={faqsMeta?.description || 'Find answers to common questions about OpenBeam.'}
                keywords={faqsMeta?.keywords || 'FAQs, OpenBeam, Help Center'}
                canonical={`${CLIENT_URL}/faq`}
            />

            {/* Hero */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 -z-10 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 opacity-90" />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                    <div className="text-center text-white">
                        <motion.h1
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-3xl sm:text-5xl dark:text-white text-gray-800 font-extrabold tracking-tight"
                        >
                            Frequently Asked Questions
                        </motion.h1>
                        <motion.h3
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="mt-3 text-base sm:text-lg dark:text-white text-gray-800 opacity-95"
                        >
                            Find quick answers and tips to get the most out of OpenBeam.
                        </motion.h3>

                        {/* Search */}
                        <div className="mt-6 max-w-2xl mx-auto">
                            <Input
                                type="text"
                                placeholder="Search FAQs..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                leftIcon={<Search className="h-5 w-5" />}
                                fullWidth
                            />
                            <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-white/90">
                                <span>{stats.totalQuestions} questions</span>
                                <span>•</span>
                                <span>{stats.totalCategories} categories</span>
                                {stats.lastUpdated && (
                                    <>
                                        <span>•</span>
                                        <span>Updated {stats.lastUpdated}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories (scrollable pills) */}
            <div className="sticky top-0 z-10 bg-gray-50/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-200 dark:border-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                        <button
                            onClick={() => setSelectedCategory('all')}
                            className={`whitespace-nowrap px-3 py-1.5 rounded-full border text-sm ${
                                selectedCategory === 'all'
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                            }`}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <Book className="h-4 w-4" /> All
                            </span>
                        </button>

                        {faqCategories.map((category) => {
                            const Icon = getCategoryIcon(category.icon);
                            const isActive = selectedCategory === category.name;
                            return (
                                <button
                                    key={category._id}
                                    onClick={() => setSelectedCategory(category.name)}
                                    className={`whitespace-nowrap px-3 py-1.5 rounded-full border text-sm ${
                                        isActive
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                                    }`}
                                    title={category.name}
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        <Icon className="h-4 w-4" />
                                        {category.name}
                                        <span className={`ml-1 rounded-full px-1.5 text-[10px] ${isActive ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-700'}`}>
                                            {faqs.filter(f => f.category === category.name).length}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Main content */}
            <div className="py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* FAQs */}
                    <div className="lg:col-span-8">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                {selectedCategoryTitle}
                            </h2>
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                {filteredFAQs.length} result{filteredFAQs.length !== 1 ? 's' : ''}
                            </span>
                        </div>

                        {!isLoading && filteredFAQs.length === 0 ? (
                            <Card>
                                <CardContent className="p-12 text-center">
                                    <HelpCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                                        No results found
                                    </h3>
                                    <p className="text-gray-500 dark:text-gray-400">
                                        Try a different search or choose another category.
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-4">
                                <AnimatePresence>
                                    {filteredFAQs.map((faq, index) => {
                                        const isOpen = expandedFAQ === faq._id;
                                        return (
                                            <motion.div
                                                key={faq._id}
                                                id={`faq-${faq._id}`}
                                                initial={{ opacity: 0, y: 16 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -16 }}
                                                transition={{ delay: index * 0.03 }}
                                            >
                                                <Card className={`transition-colors ${isOpen ? 'border-indigo-300 dark:border-indigo-700' : ''}`}>
                                                    <CardContent className="p-0">
                                                        <button
                                                            onClick={() => toggleFAQ(faq._id)}
                                                            className="w-full p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                                                            aria-expanded={isOpen}
                                                            aria-controls={`panel-${faq._id}`}
                                                        >
                                                            <div className="flex items-center justify-between gap-4">
                                                                <h3 className="text-lg font-medium text-gray-900 dark:text-white pr-4">
                                                                    {highlight(faq.question, debouncedQuery)}
                                                                </h3>
                                                                {isOpen ? (
                                                                    <ChevronUp className="h-5 w-5 text-gray-500 flex-shrink-0" />
                                                                ) : (
                                                                    <ChevronDown className="h-5 w-5 text-gray-500 flex-shrink-0" />
                                                                )}
                                                            </div>
                                                        </button>

                                                        <AnimatePresence>
                                                            {isOpen && (
                                                                <motion.div
                                                                    id={`panel-${faq._id}`}
                                                                    initial={{ opacity: 0, height: 0 }}
                                                                    animate={{ opacity: 1, height: 'auto' }}
                                                                    exit={{ opacity: 0, height: 0 }}
                                                                    transition={{ duration: 0.2 }}
                                                                >
                                                                    <div className="px-6 pb-6">
                                                                        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                                                                            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                                                                                {highlight(faq.answer, debouncedQuery)}
                                                                            </p>

                                                                            {/* Tags */}
                                                                            {Array.isArray(faq.tags) && faq.tags.length > 0 && (
                                                                                <div className="flex flex-wrap gap-2 mb-4">
                                                                                    {faq.tags.map((tag, i) => (
                                                                                        <span
                                                                                            key={i}
                                                                                            className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full"
                                                                                        >
                                                                                            {tag}
                                                                                        </span>
                                                                                    ))}
                                                                                </div>
                                                                            )}

                                                                            {/* Helpful */}
                                                                            <div className="flex items-center justify-between">
                                                                                <div className="flex items-center gap-3">
                                                                                    <span className="text-sm text-gray-500 dark:text-gray-400">Was this helpful?</span>
                                                                                    <div className="flex gap-2">
                                                                                        <Button
                                                                                            variant="outline"
                                                                                            size="sm"
                                                                                            onClick={() => markHelpful(faq._id, true)}
                                                                                        >
                                                                                            👍 {faq.helpfull}
                                                                                        </Button>
                                                                                        <Button
                                                                                            variant="outline"
                                                                                            size="sm"
                                                                                            onClick={() => markHelpful(faq._id, false)}
                                                                                        >
                                                                                            👎 {faq.notHelpful}
                                                                                        </Button>
                                                                                    </div>
                                                                                </div>
                                                                                <span className="text-xs text-gray-400">
                                                                                    Updated {faq.lastUpdated ? new Date(faq.lastUpdated).toLocaleDateString() : '—'}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </CardContent>
                                                </Card>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>

                    {/* Sidebar: Need more help */}
                    <aside className="lg:col-span-4">
                        <div className="sticky top-24 space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Still need help?</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-gray-600 dark:text-gray-300 mb-4">
                                        Can’t find what you’re looking for? Our team is here to help.
                                    </p>
                                    <div className="grid grid-cols-1 gap-3">
                                        <a
                                            href="/contact"
                                            className="inline-flex items-center justify-center gap-2 rounded-md border px-3 dark:text-blue-200 py-2 hover:bg-gray-50 dark:hover:bg-gray-800"
                                        >
                                            <Mail className="h-4 w-4" /> Contact support
                                            <ArrowUpRight className="h-4 w-4" />
                                        </a>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};