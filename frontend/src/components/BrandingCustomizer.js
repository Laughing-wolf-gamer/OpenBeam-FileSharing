import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createBrandingPreset } from '../store-slice/branding-slice';
import { applyBrandConfig, DEFAULT_BRAND } from '../utils/branding';
import { Button } from './ui/Button';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';
import logger from '../utils/logger.utils';

const ColorInput = ({ label, value, onChange }) => (
	<label className="flex flex-col gap-1">
		<span className="text-xs font-medium text-gray-600 dark:text-gray-300">{label}</span>
		<input
			type="color"
			value={value}
			onChange={(e) => onChange(e.target.value)}
			className="h-8 w-full rounded cursor-pointer border border-gray-300 dark:border-gray-700"
		/>
	</label>
);

export const BrandingCustomizer = ({ baseShareUrl, fileId, onGenerate }) => {
	const dispatch = useDispatch();
	const { preset, loading, error } = useSelector((state) => state.branding);

	const [primaryColor, setPrimary] = useState(DEFAULT_BRAND.primaryColor);
	const [bgStart, setBgStart] = useState(DEFAULT_BRAND.backgroundStart);
	const [bgEnd, setBgEnd] = useState(DEFAULT_BRAND.backgroundEnd);
	const [textColor, setText] = useState(DEFAULT_BRAND.textColor);

	const [backgroundImage, setBgImage] = useState('');
	const [logoImage, setLogoImage] = useState('');
	const bgRef = useRef(null);
	const logoRef = useRef(null);

	const [brandedLink, setBrandedLink] = useState('');

	const updatePreview = () => {
		applyBrandConfig({
			primaryColor,
			backgroundStart: bgStart,
			backgroundEnd: bgEnd,
			textColor,
			backgroundImage,
		});
	};

	const handleLogoUpload = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setLogoImage(file);
	};
	const handleBgUpload = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		setBgImage(file);
	};

	const generateLink = () => {
		const formData = new FormData();
		if (logoImage) {
			formData.append('names', 'logo');
			formData.append('files', logoImage);
		}
		if (backgroundImage) {
			formData.append('names', 'background');
			formData.append('files', backgroundImage);
		}
		formData.append('fileId', fileId);
		formData.append('primaryColor', primaryColor);
		formData.append('backgroundStart', bgStart);
		formData.append('backgroundEnd', bgEnd);
		formData.append('textColor', textColor);

		dispatch(createBrandingPreset(formData));
	};

	useEffect(() => {
		if (preset && baseShareUrl) {
			logger.log('Generated branded link:', preset);
			const url = `${baseShareUrl}?brand=P${preset.id}`;
			setBrandedLink(url);
			onGenerate?.({ url });
			updatePreview();
		}
	}, [preset, baseShareUrl]);

	return (
		<div className="p-5 border rounded-2xl bg-white dark:bg-gray-900 shadow-sm space-y-5">
			<h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">🎨 Customize Branding</h3>

			{/* Color Pickers */}
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
				<ColorInput label="Primary" value={primaryColor} onChange={(v) => { setPrimary(v); updatePreview(); }} />
				<ColorInput label="Text" value={textColor} onChange={(v) => { setText(v); updatePreview(); }} />
				<ColorInput label="BG Start" value={bgStart} onChange={(v) => { setBgStart(v); updatePreview(); }} />
				<ColorInput label="BG End" value={bgEnd} onChange={(v) => { setBgEnd(v); updatePreview(); }} />
			</div>

			{/* Image Uploads */}
			<div className="space-y-3">
				<p className="text-xs font-semibold text-gray-600 dark:text-gray-300">Assets</p>
				
				<div className="flex gap-3 items-center">
					<Button onClick={() => bgRef.current?.click()} size="sm" variant="secondary" disabled={loading}>
						Upload Background
					</Button>
					<input ref={bgRef} type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
					{backgroundImage && (
						<div className="flex items-center gap-2">
							<LazyLoadImage
								src={typeof backgroundImage === 'string' ? backgroundImage : URL.createObjectURL(backgroundImage)}
								alt="Background Preview"
								className="h-10 w-16 object-cover rounded border"
								effect="blur"
							/>
							<Button size="xs" variant="ghost" onClick={() => { setBgImage(''); updatePreview(); }}>
								Remove
							</Button>
						</div>
					)}
				</div>

				<div className="flex gap-3 items-center">
					<Button onClick={() => logoRef.current?.click()} size="sm" variant="secondary" disabled={loading}>
						Upload Logo
					</Button>
					<input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
					{logoImage && (
						<div className="flex items-center gap-2">
							<LazyLoadImage
								src={typeof logoImage === 'string' ? logoImage : URL.createObjectURL(logoImage)}
								alt="Logo Preview"
								className="h-10 w-10 object-cover rounded border"
								effect="blur"
							/>
							<Button size="xs" variant="ghost" onClick={() => { setLogoImage(''); updatePreview(); }}>
								Remove
							</Button>
						</div>
					)}
				</div>
			</div>

			{/* Live Preview */}
			<div className="rounded-xl overflow-hidden border shadow-inner">
				<div
					className="flex items-center justify-center h-20"
					style={{
						background: `linear-gradient(135deg, ${bgStart}, ${bgEnd})`,
						color: textColor,
					}}
				>
					{logoImage ? (
						<img
							src={typeof logoImage === 'string' ? logoImage : URL.createObjectURL(logoImage)}
							alt="Logo"
							className="h-10 w-10 object-contain"
						/>
					) : (
						<span className="text-sm font-semibold">Preview</span>
					)}
				</div>
			</div>

			{/* Generate Button */}
			<Button disabled={loading} onClick={generateLink} size="sm" fullWidth>
				{loading ? 'Generating...' : '✨ Generate Branded Link'}
			</Button>

			{error && <div className="text-xs text-red-500 mt-2">{error}</div>}
			<p className="text-[11px] text-gray-500 dark:text-gray-400">
				Recipients will see your chosen colors, gradient, and optional images in the shared link.
			</p>
		</div>
	);
};

export default BrandingCustomizer;
