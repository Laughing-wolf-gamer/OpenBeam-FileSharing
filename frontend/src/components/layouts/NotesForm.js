import React, { useEffect, useRef, useState } from 'react';
import { editorInputTool, fontType, postWritingFontSize } from '../../config';
import { useTheme } from '../../contexts/ThemeContext';

const NotesForm = ({ onChangeNotes }) => {
	const{isDarkMode} = useTheme();
	const imageInputRef = useRef(null);
	const videoInputRef = useRef(null);
	const webglInputRef = useRef(null);
	const [html, setHtml] = useState('');
	const [mediaFiles, setMediaFiles] = useState(null);
	const editorRef = useRef(null);
	const [selectedLanguage, setSelectedLanguage] = useState('javascript');
	const [showModal, setShowModal] = useState(false);
	const savedSelection = useRef(null); // Save selection here

	const saveSelection = () => {
		const selection = window.getSelection();
		if (selection.rangeCount > 0) {
			savedSelection.current = selection.getRangeAt(0);
		}
	};

	const restoreSelection = () => {
		const selection = window.getSelection();
		if (savedSelection.current) {
			selection.removeAllRanges();
			selection.addRange(savedSelection.current);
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
	};

	useEffect(() => {
		if (editorRef.current) {
			setHtml(editorRef.current.innerHTML);
		}
	}, []);

	const handleFileChange = (e) => {
		const files = Array.from(e.target.files);
		const type = files[0].type;
		let contentType = 'file';

		if (type.startsWith('image/')) contentType = 'image';
		else if (type.startsWith('video/')) contentType = 'video';
		else if (files[0].name.endsWith('.zip') || files[0].name.toLowerCase().includes('webgl'))
			contentType = 'webgl';

		setMediaFiles({
			file: files[0],
			url: URL.createObjectURL(files[0]),
			type: contentType,
			name: files[0].name,
		});
	};

	useEffect(() => {
		onChangeNotes?.(html, mediaFiles);
	}, [html, mediaFiles]);

	const handleEditorInput = () => {
		setHtml(editorRef.current.innerHTML);
	};

	return (
		<div className='w-full'>
			{/* Toolbar */}
			<div className="flex flex-wrap gap-2 mb-4 items-center bg-primary-50 dark:bg-primary-900/20 p-3 rounded-md border border-zinc-600">
				<select
					className="px-3 py-1.5 rounded-md bg-primary-50 dark:bg-primary-900/20 text-gray-800 dark:text-white text-sm border border-gray-300"
					onChange={(e) => exec("fontName", e.target.value)}
				>
					<option value={fontType[0].value}>Font</option>
					{fontType.map((font, index) => (
						<option key={index} value={font.value}>
							{font.label}
						</option>
					))}
				</select>

				<select
					className="px-3 py-1.5 rounded-md bg-primary-50 dark:bg-primary-900/20 text-gray-800 dark:text-white text-sm border border-gray-300"
					onChange={(e) => exec("fontSize", e.target.value)}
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
							key={i}
							onClick={() => exec(cmd.value)}
							className="px-2.5 py-1 text-sm bg-primary-600 hover:bg-primary-700 text-white rounded-md transition"
						>
							{cmd.label}
						</button>
					))}
				</div>

				<button
					className="px-2.5 py-1 text-sm bg-success-600 hover:bg-success-700 text-white rounded-md transition"
					onClick={() => {
						saveSelection(); // Save selection before opening modal
						setShowModal(true);
					}}
					title="Insert Link"
				>
					🔗
				</button>
			</div>


			{/* Editable Area */}
			<div
				ref={editorRef}
				contentEditable
				className="min-h-[200px] w-full bg-primary-50 dark:bg-primary-900/20 p-4 rounded-md border border-gray-300 dark:bg-gray-800 dark:text-white"
				onInput={handleEditorInput}
			/>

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
