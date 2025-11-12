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
            removeTag(tags[tags.length - 1]);
        }
    };

    return (
        <div id={id} className={`flex flex-col gap-3 sm:gap-4 ${className}`}>
            {/* Input + Button */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center w-full">
                <label htmlFor={`${id}-input`} className="sr-only">Add tag</label>
                <input
                    id={`${id}-input`}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={!isEditing}
                    className="border px-3 sm:px-4 py-2 sm:py-2.5 w-full rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400
                               text-sm sm:text-base text-zinc-700 dark:bg-gray-800 dark:text-white"
                    placeholder={placeholder}
                />
                <button
                    onClick={addTag}
                    type="button"
                    disabled={!isEditing}
                    className="w-full sm:w-auto px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 dark:border-gray-600 rounded-md
                               bg-gray-50 dark:bg-zinc-800 text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700
                               disabled:opacity-60 disabled:cursor-not-allowed transition text-sm sm:text-base"
                >
                    Add
                </button>
            </div>

            {/* Tags Display */}
            <div className="flex flex-wrap gap-2 sm:gap-3 mt-1 max-h-40 sm:max-h-48 overflow-y-auto">
                {tags.map((tag, index) => (
                    <div
                        key={index}
                        className="bg-gray-200 dark:bg-gray-700 text-xs sm:text-sm text-gray-800 dark:text-white
                                   px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full flex items-center gap-1.5 sm:gap-2
                                   max-w-full"
                    >
                        <span className="truncate max-w-[10rem] sm:max-w-[16rem] md:max-w-[22rem]">{tag}</span>
                        {isEditing && (
                            <button
                                onClick={() => removeTag(tag)}
                                className="hover:text-red-500 transition"
                                aria-label={`Remove tag ${tag}`}
                            >
                                <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TagInputForm;
