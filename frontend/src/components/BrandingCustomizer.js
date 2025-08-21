import { useState, useRef } from 'react';
import { applyBrandConfig, DEFAULT_BRAND } from '../utils/branding';
import { Button } from './ui/Button';
import logger from '../utils/logger.utils';
import axiosInstance from '../utils/axiosInstance';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import { useToast } from '../contexts/ToastingContext';

const ColorInput = ({label,value,onChange}) => (
	<label className="flex flex-col text-xs font-medium gap-1">
		<span>{label}</span>
		<input type="color" value={value} onChange={e=>onChange(e.target.value)} className="h-8 w-full cursor-pointer" />
	</label>
);

export const BrandingCustomizer = ({ baseShareUrl,fileId, onGenerate }) => {
	const {toast} = useToast();
	const [primaryColor,setPrimary] = useState(DEFAULT_BRAND.primaryColor);
	const [bgStart,setBgStart] = useState(DEFAULT_BRAND.backgroundStart);
	const [bgEnd,setBgEnd] = useState(DEFAULT_BRAND.backgroundEnd);
	const [textColor,setText] = useState(DEFAULT_BRAND.textColor);
	const[isImageUploading,setIsImageLoading] = useState(false);
	const [backgroundImage,setBgImage] = useState('');
	const [logoImage,setLogoImage] = useState('');
	const bgRef = useRef(null);
	const logoRef = useRef(null);
	const [brandedLink,setBrandedLink] = useState('');

	const updatePreview = () => {
		applyBrandConfig({primaryColor, backgroundStart:bgStart, backgroundEnd:bgEnd, textColor, backgroundImage});
	};
	const handleLogoUpload = async(e)=>{
		const file = e.target.files?.[0];
		if(!file) return;
		setLogoImage(file);
		return;
	}
	const handleBgUpload = async (e) => {
		const file = e.target.files?.[0];
		if(!file) return;
		setBgImage(file);
	};

	const generateLink = async () => {
		try {
			const formData = new FormData();
			if(logoImage){
				formData.append('names','logo');
				formData.append("files", logoImage);
			}
			if(backgroundImage){
				formData.append('names','background');
				formData.append("files", backgroundImage);
			}
			formData.append("fileId",fileId);
			formData.append("primaryColor", primaryColor);
			formData.append("backgroundStart", bgStart);
			formData.append("backgroundEnd", bgEnd);
			formData.append("textColor", textColor);

			const res = await axiosInstance.post('/branding/preset',formData);
			const data = res.data;
			const url = `${baseShareUrl}?brand=P${data.id}`;
			setBrandedLink(url);
			onGenerate?.({url});
		} catch (error) {
			logger.error("Error creating branding preset:", error);
			toast("error","Failed to create branding preset");
		}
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
			<div className="flex gap-2 text-xs items-center">
				<Button disabled={isImageUploading} onClick={()=>bgRef.current?.click()} size="sm" variant="secondary">Background Image</Button>
				<input ref={bgRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
				{backgroundImage && (
					<div className="flex items-center gap-2">
						<LazyLoadImage
							src={typeof backgroundImage === 'string' ? backgroundImage : URL.createObjectURL(backgroundImage)}
							alt="Background Preview"
							className="h-10 w-16 object-cover rounded border"
							effect='blur'
						/>
						<Button size="xs" variant="ghost" onClick={()=>{setBgImage(''); updatePreview();}}>Remove</Button>
					</div>
				)}
			</div>
			<div className="flex gap-2 text-xs items-center">
				<Button disabled={isImageUploading} onClick={()=>logoRef.current?.click()} size="sm" variant="secondary">Logo Image</Button>
				<input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
				{logoImage && (
					<div className="flex items-center gap-2">
						<LazyLoadImage
							src={typeof logoImage === 'string' ? logoImage : URL.createObjectURL(logoImage)}
							alt="Logo Preview"
							className="h-10 w-10 object-cover rounded border"
							effect='blur'
						/>
						<Button size="xs" variant="ghost" onClick={()=>{setLogoImage(''); updatePreview();}}>Remove</Button>
					</div>
				)}
			</div>
			<Button disabled={isImageUploading} onClick={generateLink} size="sm" fullWidth>Generate Branded Link</Button>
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
