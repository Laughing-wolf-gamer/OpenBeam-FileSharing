import React, { useRef, useEffect, useCallback } from 'react';

const BLOCKS = [
	{ label: 'H1', block: 'H1' },
	{ label: 'H2', block: 'H2' },
	{ label: 'H3', block: 'H3' },
	{ label: 'H4', block: 'H4' },
	{ label: 'P', block: 'P' }
];

const ToolbarButton = ({ onClick, active, label, title }) => (
	<button
		type="button"
		onClick={onClick}
		title={title || label}
		className={`px-2 py-1 text-xs rounded border border-gray-300 bg-white hover:bg-gray-100 transition ${active ? 'bg-primary-600 text-white border-primary-600' : ''}`}
	>
		{label}
	</button>
);

export const CustomEditor = ({ value, onChange, placeholder = 'Write your content...' }) => {
	const ref = useRef(null);

	const exec = useCallback((cmd, val = null) => {
		ref.current?.focus();
		document.execCommand(cmd, false, val);
		// trigger change
		if (ref.current) onChange(ref.current.innerHTML);
	}, [onChange]);

	const setBlock = blk => {
		exec('formatBlock', blk);
	};

	const insertLink = () => {
		const url = prompt('Enter URL');
		if (!url) return;
		exec('createLink', url);
	};

	const insertImage = () => {
		const url = prompt('Image URL');
		if (!url) return;
		exec('insertImage', url);
	};

	const insertCodeBlock = () => {
		ref.current?.focus();
		const sel = window.getSelection();
		if (!sel || sel.rangeCount === 0) {
			exec('insertHTML', '<pre><code>// code</code></pre>');
			return;
		}
		const range = sel.getRangeAt(0);
		const wrapper = document.createElement('pre');
		const code = document.createElement('code');
		code.textContent = sel.toString() || '// code';
		wrapper.appendChild(code);
		range.deleteContents();
		range.insertNode(wrapper);
		sel.removeAllRanges();
		const newRange = document.createRange();
		newRange.selectNodeContents(code);
		sel.addRange(newRange);
		onChange(ref.current.innerHTML);
	};

	const wrapBlock = tag => {
		ref.current?.focus();
		const sel = window.getSelection();
		if (!sel || sel.rangeCount === 0) return;
		const range = sel.getRangeAt(0);
		const container = document.createElement(tag);
		container.innerHTML = range.toString();
		range.deleteContents();
		range.insertNode(container);
		onChange(ref.current.innerHTML);
	};

	const clearFormatting = () => {
		const html = ref.current.innerHTML
		.replace(/<\/?(span|b|strong|i|em|u|strike|font)[^>]*>/gi, '')
		.replace(/ style="[^"]*"/g, '');
		ref.current.innerHTML = html;
		onChange(ref.current.innerHTML);
	};

	const handleInput = () => {
		onChange(ref.current.innerHTML);
	};

	const handleKey = e => {
		if (e.ctrlKey || e.metaKey) {
			switch (e.key.toLowerCase()) {
				case 'b': e.preventDefault(); exec('bold'); break;
				case 'i': e.preventDefault(); exec('italic'); break;
				case 'u': e.preventDefault(); exec('underline'); break;
				default: break;
			}
		}
	};

	useEffect(() => {
		if (ref.current && value !== ref.current.innerHTML) {
			ref.current.innerHTML = value || '';
		}
	}, [value]);

	return (
		<div className="border rounded bg-white">
		<div className="flex flex-wrap gap-1 p-2 border-b bg-gray-50">
			{BLOCKS.map(b => (
				<ToolbarButton key={b.label} label={b.label} onClick={() => setBlock(b.block)} />
			))}
			<ToolbarButton label="B" title="Bold" onClick={() => exec('bold')} />
			<ToolbarButton label="I" title="Italic" onClick={() => exec('italic')} />
			<ToolbarButton label="U" title="Underline" onClick={() => exec('underline')} />
			<ToolbarButton label="S" title="Strike" onClick={() => exec('strikeThrough')} />
			<ToolbarButton label="OL" title="Ordered List" onClick={() => exec('insertOrderedList')} />
			<ToolbarButton label="UL" title="Unordered List" onClick={() => exec('insertUnorderedList')} />
			<ToolbarButton label="“”" title="Blockquote" onClick={() => wrapBlock('blockquote')} />
			<ToolbarButton label="Code" title="Code Block" onClick={insertCodeBlock} />
			<ToolbarButton label="Link" title="Insert Link" onClick={insertLink} />
			<ToolbarButton label="Img" title="Insert Image" onClick={insertImage} />
			<ToolbarButton label="Clr" title="Clear Formatting" onClick={clearFormatting} />
		</div>
		<div
			ref={ref}
			className="min-h-[320px] max-h-[700px] overflow-y-auto p-4 prose dark:prose-invert focus:outline-none"
			contentEditable
			onInput={handleInput}
			onKeyDown={handleKey}
			data-placeholder={placeholder}
			suppressContentEditableWarning
		/>
			<style>{`
				[contenteditable][data-placeholder]:empty:before {
					content: attr(data-placeholder);
					color: #9ca3af;
					pointer-events: none;
				}
				.prose pre { background:#1f2937; color:#f1f5f9; padding:.75rem 1rem; border-radius:.375rem; }
				.prose code { background:#f3f4f6; padding:2px 4px; border-radius:4px; }
			`}</style>
		</div>
	);
};