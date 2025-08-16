import React, { useState, useRef } from 'react';
import { encodeBrandConfig, applyBrandConfig, DEFAULT_BRAND } from '../utils/branding';
import { Button } from './ui/Button';

const ColorInput = ({label,value,onChange}) => (
	<label className="flex flex-col text-xs font-medium gap-1">
		<span>{label}</span>
		<input type="color" value={value} onChange={e=>onChange(e.target.value)} className="h-8 w-full cursor-pointer" />
	</label>
);

export const BrandingCustomizer = ({ baseShareUrl, onGenerate }) => {
	const [primaryColor,setPrimary] = useState(DEFAULT_BRAND.primaryColor);
	const [bgStart,setBgStart] = useState(DEFAULT_BRAND.backgroundStart);
	const [bgEnd,setBgEnd] = useState(DEFAULT_BRAND.backgroundEnd);
	const [textColor,setText] = useState(DEFAULT_BRAND.textColor);
	const [backgroundImage,setBgImage] = useState('');
	const bgRef = useRef(null);
	const [brandedLink,setBrandedLink] = useState('');

	const updatePreview = () => {
		applyBrandConfig({primaryColor, backgroundStart:bgStart, backgroundEnd:bgEnd, textColor, backgroundImage});
	};

	const handleBgUpload = (e) => {
		const file = e.target.files?.[0];
		if(!file) return;
		const reader = new FileReader();
		reader.onload = () => { setBgImage(reader.result); updatePreview(); };
		reader.readAsDataURL(file);
	};

	const generateLink = () => {
		const config = { primaryColor, backgroundStart:bgStart, backgroundEnd:bgEnd, textColor, backgroundImage };
		const token = encodeBrandConfig(config);
		const url = `${baseShareUrl}?brand=${token}`;
		setBrandedLink(url);
		if(onGenerate) onGenerate({url, token, config});
		updatePreview();
	};

	return (
		<div className="p-4 border rounded-lg bg-white dark:bg-gray-900 space-y-4">
			<h3 className="text-sm font-semibold">Branding</h3>
			<div className="grid grid-cols-2 gap-4">
				<ColorInput label="Primary" value={primaryColor} onChange={v=>{setPrimary(v); updatePreview();}} />
				<ColorInput label="Text" value={textColor} onChange={v=>{setText(v); updatePreview();}} />
				<ColorInput label="BG Start" value={bgStart} onChange={v=>{setBgStart(v); updatePreview();}} />
				<ColorInput label="BG End" value={bgEnd} onChange={v=>{setBgEnd(v); updatePreview();}} />
			</div>
			<div className="flex gap-2 text-xs">
				<Button onClick={()=>bgRef.current?.click()} size="sm" variant="secondary">Background Image</Button>
				<input ref={bgRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
			</div>
			<Button onClick={generateLink} size="sm" fullWidth>Generate Branded Link</Button>
			{brandedLink && (
				<div className="text-xs break-all mt-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
				{brandedLink}
				</div>
			)}
			<p className="text-[10px] text-gray-500">Recipients opening the branded link will see your colors, gradient and optional background image.</p>
		</div>
	);
};

export default BrandingCustomizer;
