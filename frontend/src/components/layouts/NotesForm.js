import React, { useEffect, useRef, useState } from 'react';
import { editorInputTool, fontType, postWritingFontSize } from '../../config';
import { useTheme } from '../../contexts/ThemeContext';
import { isBrowser } from '../../utils/browser';

const NotesForm = ({ onChangeNotes }) => {
	const{isDarkMode} = useTheme();
	const imageInputRef = useRef(null);
	const [html, setHtml] = useState('');
	const [mediaFiles, setMediaFiles] = useState(null);
	const editorRef = useRef(null);
    const [activeTools, setActiveTools] = useState({
        bold: false,
        italic: false,
        underline: false,
    });
    const [currentFont, setCurrentFont] = useState('');
    const [currentFontSize, setCurrentFontSize] = useState('');
	const [showModal, setShowModal] = useState(false);
	const savedSelection = useRef(null); // Save selection here

	const saveSelection = () => {
		if(isBrowser){
			const selection = window.getSelection();
			if (selection.rangeCount > 0) {
				savedSelection.current = selection.getRangeAt(0);
			}
		}
	};

	const restoreSelection = () => {
		if(isBrowser){
			const selection = window.getSelection();
			if (savedSelection.current) {
				selection.removeAllRanges();
				selection.addRange(savedSelection.current);
			}
		}
	};

	const handleModalSubmit = (inputValue) => {
		if (!inputValue) return;
		restoreSelection(); // Restore the text selection
		exec('createLink', inputValue);
	};

	const exec = (command, value = null) => {
		document.execCommand(command, false, value);
        setHtml(editorRef.current.innerHTML);

        // Update active tools
        if (['bold', 'italic', 'underline'].includes(command)) {
            setActiveTools((prev) => ({
                ...prev,
                [command]: document.queryCommandState(command),
            }));
        }

        // Font tracking
        if (command === 'fontName') setCurrentFont(value);
        if (command === 'fontSize') setCurrentFontSize(value);
	};

	useEffect(() => {
		if (editorRef.current) {
			setHtml(editorRef.current.innerHTML);
		}
	}, []);


	useEffect(() => {
		onChangeNotes?.(html, mediaFiles);
	}, [html, mediaFiles]);

	const handleEditorInput = () => {
		setHtml(editorRef.current.innerHTML);
	};
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            const imageUrl = URL.createObjectURL(file);

            // Insert the image
            restoreSelection();
            exec('insertImage', imageUrl);

            // Wait for DOM update, then resize the inserted image
            setTimeout(() => {
            const images = editorRef.current?.querySelectorAll(`img[src="${imageUrl}"]`);
            images.forEach(img => {
                img.style.maxWidth = '150px';  // or '100px'
                img.style.height = 'auto';
                img.style.margin = '4px 0';
                img.style.borderRadius = '6px';
            });
            }, 50); // slight delay to ensure execCommand is applied

            // Optional cleanup
            setTimeout(() => URL.revokeObjectURL(imageUrl), 10000);
        }
    };



	return (
		<div className='w-full'>
			{/* Toolbar */}
			<div className="flex flex-wrap gap-2 mb-4 items-center bg-white dark:bg-primary-900/20 p-3">
				<select
                    className={`px-3 py-1.5 rounded-md text-sm border-gray-200 ${
                        isDarkMode ? 'bg-gray-700 text-white' : 'bg-white text-gray-600'
                    } ${currentFont && 'ring-1 ring-primary-500'}`}
                    onChange={(e) => exec("fontName", e.target.value)}
                    value={currentFont || ''} // Controlled value
                >
                        <option value="">Font</option>
                        {fontType.map((font, index) => (
                            <option key={index} value={font.value} style={{ fontFamily: font.value }}>
                                {font.label}
                            </option>
                        ))}
                    </select>

				{/* Size Selector */}
                <select
                    className={`px-3 py-1.5 rounded-md text-sm border-gray-200 ${
                        isDarkMode ? 'bg-gray-700 text-white' : 'bg-white text-gray-600'
                    } ${currentFontSize && 'ring-1 ring-primary-500'}`}
                    onChange={(e) => exec("fontSize", e.target.value)}
                    value={currentFontSize || ''}
                >
                    <option value="">Size</option>
                    {postWritingFontSize.map((size, index) => (
                        <option key={index} value={size.value}>
                            {size.label}
                        </option>
                    ))}
                </select>

				<div className="flex flex-wrap gap-1 text-gray-800 dark:text-white">
					{editorInputTool.map((cmd, i) => (
                        <button
                            title={cmd.suffix}
                            key={i}
                            onClick={() => exec(cmd.value)}
                            className={`px-2.5 py-1 text-sm rounded-md transition ${
                                isDarkMode ? 'bg-gray-700 text-white' : 'bg-gray-300 text-gray-600'
                                } hover:bg-gray-400 ${
                                activeTools[cmd.value] ? 'ring-2 ring-primary-500 font-semibold' : ''
                            }`}
                        >
                            {cmd.label}
                        </button>
                    ))}
				</div>

				<button
					className="px-2.5 py-1 text-sm text-center bg-gray-300 hover:bg-gray-400 dark:bg-gray-700 text-gray-600 dark:text-white rounded-md transition"
					onClick={() => {
						saveSelection(); // Save selection before opening modal
						setShowModal(true);
					}}
					title="Insert Link"
				>
					🔗
				</button>
                <button
                    className="px-2.5 py-1 text-sm text-center bg-gray-300 hover:bg-gray-400 dark:bg-gray-700 text-gray-600 dark:text-white rounded-md transition"
                    onClick={() => imageInputRef.current.click()}
                    title="Insert Image"
                >
                    📷
                </button>
                <input
                    type="file"
                    accept="image/*"
                    ref={imageInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                />

			</div>


			{/* Editable Area */}
			<div className="relative">
                <div
                    ref={editorRef}
                    contentEditable
                    className="min-h-[200px] w-full bg-white dark:bg-primary-900/20 p-4 rounded-md border border-gray-300 dark:bg-gray-700 dark:text-white focus:outline-none"
                    onInput={handleEditorInput}
                    suppressContentEditableWarning={true}
                />

                {/* Placeholder */}
                {!html && (
                    <div
                        className="absolute top-4 left-4 text-gray-400 dark:text-gray-500 pointer-events-none select-none"
                    >
                        Write your notes here...
                    </div>
                )}
            </div>

			{showModal && (
				<Modal
					title={'Insert Link'}
					placeholder={'Enter URL...'}
					onClose={() => setShowModal(false)}
					onSubmit={handleModalSubmit}
				/>
			)}
            
		</div>
	);
};

const Modal = ({ title, placeholder, onClose, onSubmit }) => {
	const [value, setValue] = useState('');

	const handleSubmit = () => {
		onSubmit(value);
		onClose();
	};

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
			<div className="bg-white rounded-md p-6 w-full max-w-md shadow-lg text-black">
				<h2 className="text-lg font-semibold mb-4">{title}</h2>
				<textarea
					rows={4}
					value={value}
					onChange={(e) => setValue(e.target.value)}
					placeholder={placeholder}
					className="w-full border border-gray-300 rounded-md p-2 mb-4"
				/>
				<div className="flex justify-end gap-2">
					<button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded-md">Cancel</button>
					<button onClick={handleSubmit} className="px-4 py-2 bg-blue-500 text-white rounded-md">Insert</button>
				</div>
			</div>
		</div>
	);
};

export default NotesForm;
