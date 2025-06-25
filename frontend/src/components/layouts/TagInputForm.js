import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

const TagInputForm = ({
    defaultTags = [],
    id = 'tag',
    placeholder = 'Add a tag',
    onChange,
    isEditing = true,
    className = "w-full justify-between items-center mx-auto"
}) => {
    const [tags, setTags] = useState(defaultTags);
    const [input, setInput] = useState('');

    const addTag = () => {
        const trimmed = input.trim();
        if (trimmed && !tags.includes(trimmed)) {
            setTags(prev => [...prev, trimmed]);
            setInput('');
        }
    };

    const removeTag = (tagToRemove) => {
        setTags(prev => prev.filter(tag => tag !== tagToRemove));
    };

    useEffect(() => {
        onChange?.(tags || []);
    }, [tags]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTag();
        } else if (e.key === 'Backspace' && input === '' && tags.length > 0) {
            // Optional UX: Remove last tag if input is empty and user presses backspace
            removeTag(tags[tags.length - 1]);
        }
    };

    return (
        <div id={id} className={`flex flex-col gap-3 ${className}`}>
            {/* Input + Button */}
            <div className="flex flex-wrap gap-2 items-center">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="border px-4 py-2 flex-1 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 text-zinc-700 dark:bg-gray-800 dark:text-white"
                    placeholder={placeholder}
                />
                <button
                    onClick={addTag}
                    type="button"
                    className="px-4 py-2 border border-gray-700 dark:border-gray-50 rounded-md bg-gray-50 dark:bg-zinc-800 text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                    Add
                </button>
            </div>

            {/* Tags Display */}
            <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag, index) => (
                    <div
                        key={index}
                        className="bg-gray-200 dark:bg-gray-700 text-sm text-gray-800 dark:text-white px-3 py-1 rounded-full flex items-center space-x-2"
                    >
                        <span>{tag}</span>
                        {isEditing && (
                            <button
                                onClick={() => removeTag(tag)}
                                className="hover:text-red-500 transition"
                                aria-label={`Remove tag ${tag}`}
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TagInputForm;
