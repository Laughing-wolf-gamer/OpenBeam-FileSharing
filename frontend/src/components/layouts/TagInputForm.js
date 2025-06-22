import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
const TagInputForm = ({defaultTags,id = 'tag',placeholder = '',OnSubmit,isEditing = true,className = "w-full justify-between items-center mx-auto"}) => {
	// State to store the tags
	const [tags, setTags] = useState(defaultTags || []);
	const [input, setInput] = useState(''); // State for the input field

	// Function to add a new tag
	const addTag = () => {
		if (input && !tags.includes(input)) {
			setTags([...tags, input]);
			setInput(''); // Clear input after adding
		}

	};

	// Function to remove a tag
	const removeTag = (tagToRemove) => {
		setTags(tags.filter(tag => tag !== tagToRemove));
	};
	useEffect(()=> {
		if(OnSubmit){
			OnSubmit(tags);
		}
	},[tags])
	return (
		<div id={id} className={className}>
			<div className="flex flex-wrap gap-2">
				{/* Input field for tags */}
				<input
					type="text"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					onKeyDown={(e) => e.key === 'Enter' && addTag()} // Add tag on Enter key press
					className="border px-4 py-2 flex-1 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 dark:bg-gray-800 dark:text-white"
					placeholder={placeholder || 'Add a tag'}
				/>

				{/* Button to add the tag */}
				<button
					onClick={addTag}
					className="px-4 py-2 border border-gray-700 dark:border-gray-50 rounded-md bg-gray-50 dark:bg-zinc-800 text-gray-800 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
				>
					Add
				</button>
			</div>
			

			{/* Display the tags */}
			<div className="flex flex-wrap gap-2 mt-4">
				{tags.map((tag, index) => (
					<div
						key={index}
						className="bg-primary-50 dark:bg-primary-900/20 dark:bg-gray-800 dark:text-white px-4 py-2 rounded-full flex items-center space-x-2"
					>
						<span>{tag}</span>
						{
							isEditing && <button
								onClick={() => removeTag(tag)}
								className="text-gray-800 dark:text-white hover:scale-110 transition-all ease-in-out p-1 rounded-full"
							>
								<X size={20} />
							</button>
						}
						
					</div>
				))}
			</div>
		</div>
	);
};

export default TagInputForm;
