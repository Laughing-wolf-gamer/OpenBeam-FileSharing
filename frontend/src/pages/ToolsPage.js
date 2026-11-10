import { useRef, useState, useCallback, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/Button";
import { useToast } from "../hooks/use-toast";
import SEOManager from "../hooks/SEOManager";
import { CLIENT_URL } from "../config";
import GIF from "gif.js";
import { reportToolUsage } from '../utils/toolActivity';
import {
	ImageIcon,
	FileType,
	Video,
	Crown,
	Download,
	Sparkles,
	UploadCloud,
	Scissors,
	Lock,
	Film,
	Search,
	Shield,
	FileImage,
	Crop,
	Maximize,
	FileText,
	FileStack,
	Archive,
	Eraser,
	Eye,
	File,
	FileSearch,
} from "lucide-react";

/* ---------------- Utils ---------------- */

const downloadBlob = (blob, name) => {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const formatFileSize = (bytes = 0) => {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getFileTypeLabel = (file) => {
	if (!file) return "Unknown";
	if (file.type?.startsWith("image/")) return "Image";
	if (file.type?.startsWith("video/")) return "Video";
	if (file.type === "application/pdf") return "PDF";
	if (file.type?.startsWith("audio/")) return "Audio";
	return "File";
};

const useToolLimit = (user) => {
	const [uses, setUses] = useState(0);
	const hasSub = !!user?.hasActiveSubscription;
	const maxFreeUses = 5;
	const canUse = hasSub || uses < maxFreeUses;

	const increment = useCallback(() => {
		if (!hasSub) setUses((v) => Math.min(v + 1, maxFreeUses));
	}, [hasSub]);

	return { uses, hasSub, canUse, increment, maxFreeUses };
};

const fileToImage = (file) =>
	new Promise((res, rej) => {
		const img = new Image();
		const url = URL.createObjectURL(file);

		img.onload = () => {
			URL.revokeObjectURL(url);
			res(img);
		};

		img.onerror = () => {
			URL.revokeObjectURL(url);
			rej(new Error("Could not load image"));
		};

		img.src = url;
	});

const convertImage = async (file, type, quality = 0.8) => {
	const img = await fileToImage(file);
	const canvas = document.createElement("canvas");
	canvas.width = img.naturalWidth;
	canvas.height = img.naturalHeight;

	const ctx = canvas.getContext("2d");
	ctx.drawImage(img, 0, 0);

	return new Promise((res, rej) => {
		canvas.toBlob(
			(blob) => (blob ? res(blob) : rej(new Error("Image conversion failed"))),
			type,
			quality
		);
	});
};

const captureFrameAtTime = (video, time) =>
	new Promise((resolve, reject) => {
		const canvas = document.createElement("canvas");

		video.onseeked = () => {
			canvas.width = video.videoWidth;
			canvas.height = video.videoHeight;

			const ctx = canvas.getContext("2d");
			ctx.drawImage(video, 0, 0);

			canvas.toBlob((blob) => {
				if (blob) resolve(blob);
				else reject(new Error("Frame capture failed"));
			}, "image/png");
		};

		video.onerror = () => reject(new Error("Could not capture video frame"));
		video.currentTime = time;
	});

const createVideoThumbnail = (file) =>
	new Promise((resolve, reject) => {
		const video = document.createElement("video");
		const url = URL.createObjectURL(file);

		video.src = url;
		video.muted = true;
		video.playsInline = true;
		video.preload = "metadata";

		video.onloadedmetadata = () => {
			video.currentTime = Math.min(1, video.duration || 0);
		};

		video.onseeked = () => {
			const canvas = document.createElement("canvas");
			canvas.width = video.videoWidth;
			canvas.height = video.videoHeight;

			const ctx = canvas.getContext("2d");
			ctx.drawImage(video, 0, 0);

			canvas.toBlob((blob) => {
				URL.revokeObjectURL(url);
				if (blob) resolve(blob);
				else reject(new Error("Thumbnail generation failed"));
			}, "image/jpeg", 0.8);
		};

		video.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("Could not preview video"));
		};
	});

/* ---------------- UI ---------------- */

const ToolCard = ({
	title,
	desc,
	tag,
	icon,
	accent = "from-primary-500 to-violet-600",
	children,
}) => (
	<section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-950">
		<div className={`h-1.5 bg-gradient-to-r ${accent}`} />

		<div className="p-5 sm:p-6">
			<div className="flex items-start justify-between gap-4">
				<div className="flex items-start gap-3">
					<div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-lg`}>
						{icon}
					</div>

					<div>
						<h2 className="text-lg font-black text-neutral-900 dark:text-white">
							{title}
						</h2>
						<p className="mt-1 text-sm text-neutral-500 dark:text-white/60">
							{desc}
						</p>
					</div>
				</div>

				<span className="shrink-0 rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-bold text-neutral-600 dark:bg-white/10 dark:text-white/70">
					{tag}
				</span>
			</div>

			<div className="mt-5">{children}</div>
		</div>
	</section>
);

const PremiumFileInput = ({ accept, multiple = false, onChange, label, subLabel }) => (
	<label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-6 text-center hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
		<UploadCloud className="h-7 w-7 text-primary-600 dark:text-primary-300" />

		<p className="mt-2 text-sm font-bold text-neutral-900 dark:text-white">
			{label}
		</p>

		<p className="mt-1 text-xs text-neutral-500 dark:text-white/50">
			{subLabel || "Click to browse from your device"}
		</p>

		<input
			type="file"
			accept={accept}
			multiple={multiple}
			onChange={onChange}
			className="hidden"
		/>
	</label>
);

const ResultBox = ({ title, blob, fileName }) => {
	if (!blob) return null;

	return (
		<div className="mt-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-500/20 dark:bg-green-500/10">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-sm font-bold text-green-700 dark:text-green-400">
						{title}
					</p>
					<p className="text-xs text-green-700/70 dark:text-green-400/80">
						Ready to download.
					</p>
				</div>

				<Button variant="outline" onClick={() => downloadBlob(blob, fileName)}>
					<Download className="mr-2 h-4 w-4" />
					Download
				</Button>
			</div>
		</div>
	);
};

const ComingSoonTool = ({ title, icon }) => (
	<ToolCard
		title={title}
		desc="This tool workspace is ready for integration."
		tag="Soon"
		icon={icon || <Sparkles className="h-5 w-5" />}
	>
		<div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center dark:border-white/10 dark:bg-white/5">
			<p className="text-sm font-bold text-neutral-900 dark:text-white">
				{title} coming soon
			</p>
			<p className="mt-1 text-xs text-neutral-500 dark:text-white/50">
				Processing logic can be added here without changing the main layout.
			</p>
		</div>
	</ToolCard>
);

/* ---------------- Main ---------------- */

export const ToolsPage = () => {
	const { user } = useAuth();
	const { toast } = useToast();

	const { uses, hasSub, canUse, increment, maxFreeUses } = useToolLimit(user);
	const [loading, setLoading] = useState(false);

	const [search, setSearch] = useState("");
	const [selectedTool, setSelectedTool] = useState("compress");

	const [imgFile, setImgFile] = useState(null);
	const [compressed, setCompressed] = useState(null);

	const [convertFile, setConvertFile] = useState(null);
	const [format, setFormat] = useState("image/png");
	const [converted, setConverted] = useState(null);

	const [videoURL, setVideoURL] = useState(null);
	const [duration, setDuration] = useState(0);
	const [startTime, setStartTime] = useState(0);
	const [endTime, setEndTime] = useState(0);

	const [frame, setFrame] = useState(null);
	const [framePreview, setFramePreview] = useState("");

	const [gifBlob, setGifBlob] = useState(null);
	const [gifPreview, setGifPreview] = useState("");
	const [gifFps, setGifFps] = useState(8);
	const [gifWidth, setGifWidth] = useState(420);

	const [previewFile, setPreviewFile] = useState(null);
	const [previewURL, setPreviewURL] = useState("");
	const [previewThumb, setPreviewThumb] = useState(null);
	const [previewThumbURL, setPreviewThumbURL] = useState("");

	const videoRef = useRef(null);

	const toolGroups = [
		{
			title: "Image",
			icon: "🖼",
			tools: [
				{ id: "compress", name: "Compress", icon: <Scissors className="h-5 w-5" /> },
				{ id: "convert", name: "Convert", icon: <FileType className="h-5 w-5" /> },
				{ id: "blur", name: "Blur Sensitive", icon: <Shield className="h-5 w-5" /> },
				{ id: "crop", name: "Crop", icon: <Crop className="h-5 w-5" /> },
				{ id: "resize", name: "Resize", icon: <Maximize className="h-5 w-5" /> },
				{ id: "image-pdf", name: "Image → PDF", icon: <FileImage className="h-5 w-5" /> },
			],
		},
		{
			title: "Video",
			icon: "🎥",
			tools: [
				{ id: "gif", name: "Video → GIF", icon: <Film className="h-5 w-5" /> },
				{ id: "frame", name: "Extract Frame", icon: <Video className="h-5 w-5" /> },
				{ id: "trim-video", name: "Trim Video", icon: <Scissors className="h-5 w-5" /> },
			],
		},
		{
			title: "PDF",
			icon: "📄",
			tools: [
				{ id: "merge-pdf", name: "Merge PDF", icon: <FileStack className="h-5 w-5" /> },
				{ id: "split-pdf", name: "Split PDF", icon: <FileText className="h-5 w-5" /> },
				{ id: "compress-pdf", name: "Compress PDF", icon: <Archive className="h-5 w-5" /> },
			],
		},
		{
			title: "File",
			icon: "📁",
			tools: [
				{ id: "file-preview", name: "File Preview", icon: <FileSearch className="h-5 w-5" /> },
			],
		},
		{
			title: "Security",
			icon: "🔒",
			tools: [
				{ id: "blur", name: "Blur Sensitive", icon: <Shield className="h-5 w-5" /> },
				{ id: "metadata", name: "Metadata Cleaner", icon: <Eraser className="h-5 w-5" /> },
			],
		},
	];

	const filteredGroups = toolGroups
		.map((group) => ({
			...group,
			tools: group.tools.filter((tool) =>
				tool.name.toLowerCase().includes(search.toLowerCase())
			),
		}))
		.filter((group) => group.tools.length > 0);

	const selectedToolData =
		toolGroups.flatMap((group) => group.tools).find((tool) => tool.id === selectedTool) ||
		toolGroups[0].tools[0];

	const usagePercent = Math.min((uses / maxFreeUses) * 100, 100);

	useEffect(() => {
		if (!frame) {
			setFramePreview("");
			return;
		}

		const url = URL.createObjectURL(frame);
		setFramePreview(url);

		return () => URL.revokeObjectURL(url);
	}, [frame]);

	useEffect(() => {
		if (!gifBlob) {
			setGifPreview("");
			return;
		}

		const url = URL.createObjectURL(gifBlob);
		setGifPreview(url);

		return () => URL.revokeObjectURL(url);
	}, [gifBlob]);

	useEffect(() => {
		if (!previewFile) {
			setPreviewURL("");
			return;
		}

		const url = URL.createObjectURL(previewFile);
		setPreviewURL(url);

		return () => URL.revokeObjectURL(url);
	}, [previewFile]);

	useEffect(() => {
		if (!previewThumb) {
			setPreviewThumbURL("");
			return;
		}

		const url = URL.createObjectURL(previewThumb);
		setPreviewThumbURL(url);

		return () => URL.revokeObjectURL(url);
	}, [previewThumb]);

	const runAction = async (fn, msg) => {
		if (!canUse) {
			toast({
				title: "Free limit reached",
				description: "Upgrade to Premium to keep using tools without limits.",
			});
			return;
		}

		setLoading(true);

		try {
			await fn();
			increment();
			reportToolUsage(selectedTool);
			toast({ title: "Success", description: msg });
		} catch (e) {
			toast({
				title: "Error",
				description: e?.message || "Something went wrong",
			});
		} finally {
			setLoading(false);
		}
	};

	const loadVideo = (file) => {
		if (!file) return;

		if (videoURL) URL.revokeObjectURL(videoURL);

		const url = URL.createObjectURL(file);

		setVideoURL(url);
		setFrame(null);
		setGifBlob(null);
		setStartTime(0);
		setEndTime(0);
	};

	const captureRangeFrame = async () => {
		if (!videoRef.current) throw new Error("Please choose a video first.");
		const mid = (startTime + endTime) / 2;
		return captureFrameAtTime(videoRef.current, mid);
	};

	const exportGifFromRange = async () => {
		if (!videoRef.current) throw new Error("Please choose a video first.");

		const video = videoRef.current;
		const from = Math.min(startTime, endTime);
		const to = Math.max(startTime, endTime);
		const selectedDuration = Math.max(to - from, 0.5);

		const fps = Number(gifFps) || 8;
		const frameCount = Math.min(Math.ceil(selectedDuration * fps), 80);
		const delay = 1000 / fps;

		const scale = gifWidth / video.videoWidth;
		const width = gifWidth;
		const height = Math.round(video.videoHeight * scale);

		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;

		const ctx = canvas.getContext("2d");

		const gif = new GIF({
			workers: 2,
			quality: 10,
			width,
			height,
			workerScript: "/gif.worker.js",
		});

		const seekTo = (time) =>
			new Promise((resolve) => {
				video.onseeked = resolve;
				video.currentTime = time;
			});

		for (let i = 0; i < frameCount; i++) {
			const t = from + (i / Math.max(frameCount - 1, 1)) * selectedDuration;

			await seekTo(t);
			ctx.drawImage(video, 0, 0, width, height);

			gif.addFrame(ctx, {
				copy: true,
				delay,
			});
		}

		return new Promise((resolve, reject) => {
			gif.on("finished", resolve);
			gif.on("abort", () => reject(new Error("GIF export cancelled")));
			gif.render();
		});
	};
	const renderVideoWorkspace = (mode = "gif") => (
		<ToolCard
			title={mode === "gif" ? "Video to GIF" : "Extract Frame"}
			desc={
				mode === "gif"
					? "Select a video range and export it as a shareable GIF."
					: "Capture a clean PNG frame from your selected video range."
			}
			tag={mode === "gif" ? "GIF" : "Video"}
			icon={mode === "gif" ? <Film className="h-5 w-5" /> : <Video className="h-5 w-5" />}
			accent="from-pink-500 to-orange-500"
		>
			<PremiumFileInput
				accept="video/*"
				label={videoURL ? "Video selected" : "Choose video file"}
				onChange={(e) => loadVideo(e.target.files?.[0])}
			/>

			{videoURL && (
				<video
					ref={videoRef}
					src={videoURL}
					className="mt-4 w-full rounded-2xl border border-neutral-200 bg-black dark:border-white/10"
					controls
					onLoadedMetadata={(e) => {
						const d = e.target.duration || 0;
						setDuration(d);
						setEndTime(d);
					}}
				/>
			)}

			{videoURL && (
				<div className="mt-5 grid gap-4 md:grid-cols-2">
					<div>
						<label className="text-xs font-semibold text-neutral-500 dark:text-white/50">
							Start: {startTime.toFixed(1)}s
						</label>

						<input
							type="range"
							min="0"
							max={duration}
							step="0.1"
							value={startTime}
							onChange={(e) => {
								const v = Number(e.target.value);
								setStartTime(v);
								if (v > endTime) setEndTime(v);
								if (videoRef.current) videoRef.current.currentTime = v;
							}}
							className="mt-2 w-full"
						/>
					</div>

					<div>
						<label className="text-xs font-semibold text-neutral-500 dark:text-white/50">
							End: {endTime.toFixed(1)}s
						</label>

						<input
							type="range"
							min="0"
							max={duration}
							step="0.1"
							value={endTime}
							onChange={(e) => {
								const v = Number(e.target.value);
								setEndTime(v);
								if (v < startTime) setStartTime(v);
								if (videoRef.current) videoRef.current.currentTime = v;
							}}
							className="mt-2 w-full"
						/>
					</div>
				</div>
			)}

			{videoURL && (
				<div className="mt-4 rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600 dark:bg-white/5 dark:text-white/60">
					Selected range:{" "}
					<span className="font-bold text-neutral-900 dark:text-white">
						{startTime.toFixed(1)}s → {endTime.toFixed(1)}s
					</span>
				</div>
			)}

			{mode === "gif" && (
				<div className="mt-4 grid gap-3 sm:grid-cols-2">
					<select
						value={gifFps}
						onChange={(e) => setGifFps(Number(e.target.value))}
						className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white"
					>
						<option value={6}>6 FPS</option>
						<option value={8}>8 FPS</option>
						<option value={10}>10 FPS</option>
						<option value={12}>12 FPS</option>
					</select>

					<select
						value={gifWidth}
						onChange={(e) => setGifWidth(Number(e.target.value))}
						className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white"
					>
						<option value={320}>320px</option>
						<option value={420}>420px</option>
						<option value={540}>540px</option>
					</select>
				</div>
			)}

			<div className="mt-4 flex flex-col gap-3 sm:flex-row">
				{mode === "gif" ? (
					<Button
						disabled={!videoURL || !canUse || loading}
						onClick={() =>
							runAction(async () => {
								const blob = await exportGifFromRange();
								setGifBlob(blob);
							}, "GIF exported successfully")
						}
					>
						<Film className="mr-2 h-4 w-4" />
						Export GIF
					</Button>
				) : (
					<Button
						disabled={!videoURL || !canUse || loading}
						onClick={() =>
							runAction(async () => {
								const blob = await captureRangeFrame();
								setFrame(blob);
							}, "Frame captured successfully")
						}
					>
						<Video className="mr-2 h-4 w-4" />
						Capture Frame
					</Button>
				)}

				{mode === "gif" && gifBlob && (
					<Button variant="outline" onClick={() => downloadBlob(gifBlob, "openbeam-gif-export.gif")}>
						<Download className="mr-2 h-4 w-4" />
						Download GIF
					</Button>
				)}

				{mode === "frame" && frame && (
					<Button variant="outline" onClick={() => downloadBlob(frame, "frame.png")}>
						<Download className="mr-2 h-4 w-4" />
						Download Frame
					</Button>
				)}
			</div>

			{mode === "gif" && gifPreview && (
				<img src={gifPreview} alt="GIF preview" className="mt-5 w-full rounded-2xl border border-neutral-200 dark:border-white/10" />
			)}

			{mode === "frame" && framePreview && (
				<img src={framePreview} alt="Captured frame preview" className="mt-5 w-full rounded-2xl border border-neutral-200 dark:border-white/10" />
			)}
		</ToolCard>
	);

	const VideoWorkspace = ({ mode = "gif" }) => (
		<ToolCard
			title={mode === "gif" ? "Video to GIF" : "Extract Frame"}
			desc={
				mode === "gif"
					? "Select a video range and export it as a shareable GIF."
					: "Capture a clean PNG frame from your selected video range."
			}
			tag={mode === "gif" ? "GIF" : "Video"}
			icon={mode === "gif" ? <Film className="h-5 w-5" /> : <Video className="h-5 w-5" />}
			accent="from-pink-500 to-orange-500"
		>
			<PremiumFileInput
				accept="video/*"
				label={videoURL ? "Video selected" : "Choose video file"}
				onChange={(e) => loadVideo(e.target.files?.[0])}
			/>

			{videoURL && (
				<video
					ref={videoRef}
					src={videoURL}
					className="mt-4 w-full rounded-2xl border border-neutral-200 bg-black dark:border-white/10"
					controls
					onLoadedMetadata={(e) => {
						const d = e.target.duration || 0;
						setDuration(d);
						setEndTime(d);
					}}
				/>
			)}

			{videoURL && (
				<div className="mt-5 grid gap-4 md:grid-cols-2">
					<div>
						<label className="text-xs font-semibold text-neutral-500 dark:text-white/50">
							Start: {startTime.toFixed(1)}s
						</label>

						<input
							type="range"
							min="0"
							max={duration}
							step="0.1"
							value={startTime}
							onChange={(e) => {
								const v = Number(e.target.value);
								setStartTime(v);
								if (v > endTime) setEndTime(v);
								if (videoRef.current) videoRef.current.currentTime = v;
							}}
							className="mt-2 w-full"
						/>
					</div>

					<div>
						<label className="text-xs font-semibold text-neutral-500 dark:text-white/50">
							End: {endTime.toFixed(1)}s
						</label>

						<input
							type="range"
							min="0"
							max={duration}
							step="0.1"
							value={endTime}
							onChange={(e) => {
								const v = Number(e.target.value);
								setEndTime(v);
								if (v < startTime) setStartTime(v);
								if (videoRef.current) videoRef.current.currentTime = v;
							}}
							className="mt-2 w-full"
						/>
					</div>
				</div>
			)}

			{videoURL && (
				<div className="mt-4 rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600 dark:bg-white/5 dark:text-white/60">
					Selected range:{" "}
					<span className="font-bold text-neutral-900 dark:text-white">
						{startTime.toFixed(1)}s → {endTime.toFixed(1)}s
					</span>
				</div>
			)}

			{mode === "gif" && (
				<div className="mt-4 grid gap-3 sm:grid-cols-2">
					<select
						value={gifFps}
						onChange={(e) => setGifFps(Number(e.target.value))}
						className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white"
					>
						<option value={6}>6 FPS</option>
						<option value={8}>8 FPS</option>
						<option value={10}>10 FPS</option>
						<option value={12}>12 FPS</option>
					</select>

					<select
						value={gifWidth}
						onChange={(e) => setGifWidth(Number(e.target.value))}
						className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-white/5 dark:text-white"
					>
						<option value={320}>320px</option>
						<option value={420}>420px</option>
						<option value={540}>540px</option>
					</select>
				</div>
			)}

			<div className="mt-4 flex flex-col gap-3 sm:flex-row">
				{mode === "gif" ? (
					<Button
						disabled={!videoURL || !canUse || loading}
						onClick={() =>
							runAction(async () => {
								const blob = await exportGifFromRange();
								setGifBlob(blob);
							}, "GIF exported successfully")
						}
					>
						<Film className="mr-2 h-4 w-4" />
						Export GIF
					</Button>
				) : (
					<Button
						disabled={!videoURL || !canUse || loading}
						onClick={() =>
							runAction(async () => {
								const blob = await captureRangeFrame();
								setFrame(blob);
							}, "Frame captured successfully")
						}
					>
						<Video className="mr-2 h-4 w-4" />
						Capture Frame
					</Button>
				)}

				{mode === "gif" && gifBlob && (
					<Button variant="outline" onClick={() => downloadBlob(gifBlob, "openbeam-gif-export.gif")}>
						<Download className="mr-2 h-4 w-4" />
						Download GIF
					</Button>
				)}

				{mode === "frame" && frame && (
					<Button variant="outline" onClick={() => downloadBlob(frame, "frame.png")}>
						<Download className="mr-2 h-4 w-4" />
						Download Frame
					</Button>
				)}
			</div>

			{mode === "gif" && gifPreview && (
				<img src={gifPreview} alt="GIF preview" className="mt-5 w-full rounded-2xl border border-neutral-200 dark:border-white/10" />
			)}

			{mode === "frame" && framePreview && (
				<img src={framePreview} alt="Captured frame preview" className="mt-5 w-full rounded-2xl border border-neutral-200 dark:border-white/10" />
			)}
		</ToolCard>
	);

	const FilePreviewWorkspace = () => (
		<ToolCard
			title="File Preview Generator"
			desc="Generate previews and metadata before sharing files."
			tag="Preview"
			icon={<Eye className="h-5 w-5" />}
			accent="from-cyan-500 to-blue-600"
		>
			<PremiumFileInput
				accept="image/*,video/*,audio/*,application/pdf"
				label={previewFile ? previewFile.name : "Choose file to preview"}
				subLabel="Images, videos, PDFs, audio, and common files"
				onChange={async (e) => {
					const file = e.target.files?.[0] || null;

					setPreviewFile(file);
					if (file) reportToolUsage('file-preview');
					setPreviewThumb(null);

					if (file?.type?.startsWith("video/")) {
						try {
							const thumb = await createVideoThumbnail(file);
							setPreviewThumb(thumb);
						} catch {
							setPreviewThumb(null);
						}
					}
				}}
			/>

			{previewFile && (
				<div className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-white/10 dark:bg-white/5">
					<div className="flex items-start gap-3">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white">
							<File className="h-5 w-5" />
						</div>

						<div className="min-w-0">
							<p className="truncate text-sm font-bold text-neutral-900 dark:text-white">
								{previewFile.name}
							</p>

							<p className="mt-1 text-xs text-neutral-500 dark:text-white/50">
								{getFileTypeLabel(previewFile)} • {formatFileSize(previewFile.size)}
							</p>

							<p className="mt-1 text-xs text-neutral-500 dark:text-white/50">
								Type: {previewFile.type || "Unknown"}
							</p>
						</div>
					</div>
				</div>
			)}

			{previewFile?.type?.startsWith("image/") && previewURL && (
				<img
					src={previewURL}
					alt="File preview"
					className="mt-5 max-h-[520px] w-full rounded-2xl border border-neutral-200 object-contain dark:border-white/10"
				/>
			)}

			{previewFile?.type?.startsWith("video/") && (
				<div className="mt-5 grid gap-4 lg:grid-cols-2">
					{previewThumbURL && (
						<div>
							<p className="mb-2 text-xs font-semibold text-neutral-500 dark:text-white/50">
								Generated Thumbnail
							</p>

							<img
								src={previewThumbURL}
								alt="Video thumbnail"
								className="w-full rounded-2xl border border-neutral-200 dark:border-white/10"
							/>
						</div>
					)}

					{previewURL && (
						<div>
							<p className="mb-2 text-xs font-semibold text-neutral-500 dark:text-white/50">
								Video Preview
							</p>

							<video
								src={previewURL}
								controls
								className="w-full rounded-2xl border border-neutral-200 bg-black dark:border-white/10"
							/>
						</div>
					)}
				</div>
			)}

			{previewFile?.type === "application/pdf" && previewURL && (
				<iframe
					src={previewURL}
					title="PDF Preview"
					className="mt-5 h-[520px] w-full rounded-2xl border border-neutral-200 dark:border-white/10"
				/>
			)}

			{previewFile?.type?.startsWith("audio/") && previewURL && (
				<audio src={previewURL} controls className="mt-5 w-full" />
			)}

			{previewThumb && (
				<ResultBox
					title="Preview thumbnail ready"
					blob={previewThumb}
					fileName="openbeam-preview-thumbnail.jpg"
				/>
			)}
		</ToolCard>
	);

	const renderWorkspace = () => {
		switch (selectedTool) {
			case "compress":
				return (
					<ToolCard title="Compress Image" desc="Reduce image size while keeping good quality." tag="Image" icon={<ImageIcon className="h-5 w-5" />}>
						<PremiumFileInput
							accept="image/*"
							label={imgFile ? imgFile.name : "Choose image to compress"}
							onChange={(e) => {
								setImgFile(e.target.files?.[0] || null);
								setCompressed(null);
							}}
						/>

						<div className="mt-4">
							<Button
								disabled={!imgFile || !canUse || loading}
								onClick={() =>
									runAction(async () => {
										const blob = await convertImage(imgFile, "image/jpeg", 0.7);
										setCompressed(blob);
									}, "Image compressed successfully")
								}
							>
								<Scissors className="mr-2 h-4 w-4" />
								Compress
							</Button>
						</div>

						<ResultBox title="Compressed image ready" blob={compressed} fileName="compressed.jpg" />
					</ToolCard>
				);

			case "convert":
				return (
					<ToolCard title="Convert Image" desc="Convert images to PNG, JPEG, or WEBP." tag="Format" icon={<FileType className="h-5 w-5" />} accent="from-violet-500 to-fuchsia-600">
						<PremiumFileInput
							accept="image/*"
							label={convertFile ? convertFile.name : "Choose image to convert"}
							onChange={(e) => {
								setConvertFile(e.target.files?.[0] || null);
								setConverted(null);
							}}
						/>

						<select
							value={format}
							onChange={(e) => setFormat(e.target.value)}
							className="mt-4 h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 outline-none dark:border-white/10 dark:bg-white/5 dark:text-white"
						>
							<option value="image/png">PNG</option>
							<option value="image/jpeg">JPEG</option>
							<option value="image/webp">WEBP</option>
						</select>

						<div className="mt-4">
							<Button
								disabled={!convertFile || !canUse || loading}
								onClick={() =>
									runAction(async () => {
										const blob = await convertImage(convertFile, format, 0.9);
										setConverted(blob);
									}, "Image converted successfully")
								}
							>
								<FileType className="mr-2 h-4 w-4" />
								Convert
							</Button>
						</div>

						<ResultBox title="Converted image ready" blob={converted} fileName={`converted.${format.split("/")[1]}`} />
					</ToolCard>
				);

			case "gif":
				return renderVideoWorkspace("gif");

			case "frame":
				return renderVideoWorkspace("frame");

			case "file-preview":
				return <FilePreviewWorkspace />;

			default:
				return (
					<ComingSoonTool
						title={selectedToolData?.name || "Tool"}
						icon={selectedToolData?.icon}
					/>
				);
		}
	};

	return (
		<div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
			<SEOManager
				title="Free File Tools | OpenBeam"
				description="Use OpenBeam's browser-based tools to work with images, videos, and files without uploading them to a server."
				canonical={`${CLIENT_URL}/tools`}
			/>
			<div className="overflow-hidden rounded-3xl border border-primary-200/70 bg-gradient-to-br from-primary-50 via-white to-violet-50 shadow-sm dark:border-white/10 dark:from-primary-950/30 dark:via-neutral-950 dark:to-violet-950/20">
				<div className="p-6 text-center sm:p-8">
					<div className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-primary-700 shadow-sm dark:bg-white/10 dark:text-primary-300">
						<Sparkles className="h-3.5 w-3.5" />
						OpenBeam Tools
					</div>

					<h1 className="mt-4 text-3xl font-black tracking-tight text-neutral-900 dark:text-white sm:text-4xl">
						OpenBeam Tools
					</h1>

					<p className="mt-3 text-sm font-medium text-neutral-600 dark:text-white/60">
						Compress • Convert • Secure • PDF • Video
					</p>

					<div className="mx-auto mt-6 max-w-xl">
						<div className="flex h-12 items-center gap-3 rounded-2xl border border-neutral-200 bg-white px-4 shadow-sm dark:border-white/10 dark:bg-white/10">
							<Search className="h-5 w-5 text-neutral-400" />

							<input
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								placeholder="Search tools..."
								className="h-full flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-white"
							/>
						</div>
					</div>
				</div>
			</div>

			<div className="rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-neutral-950">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-violet-600 text-white">
							{hasSub ? <Crown className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
						</div>

						<div>
							<p className="text-sm font-bold text-neutral-900 dark:text-white">
								{hasSub ? "Unlimited tools enabled" : `Free uses: ${uses}/${maxFreeUses}`}
							</p>

							<p className="text-xs text-neutral-500 dark:text-white/50">
								{hasSub ? "Premium active" : "Upgrade for unlimited usage"}
							</p>
						</div>
					</div>

					{!hasSub && (
						<div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10 sm:max-w-xs">
							<div
								className="h-full rounded-full bg-gradient-to-r from-primary-500 to-violet-600"
								style={{ width: `${usagePercent}%` }}
							/>
						</div>
					)}
				</div>
			</div>

			<div className="space-y-6">
				{filteredGroups.length > 0 ? (
					filteredGroups.map((group) => (
						<section key={group.title}>
							<div className="mb-3 flex items-center gap-2">
								<span className="text-xl">{group.icon}</span>

								<h2 className="text-lg font-black text-neutral-900 dark:text-white">
									{group.title}
								</h2>
							</div>

							<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
								{group.tools.map((tool) => {
									const active = selectedTool === tool.id;

									return (
										<button
											key={`${group.title}-${tool.id}`}
											type="button"
											onClick={() => setSelectedTool(tool.id)}
											className={`rounded-2xl border p-4 text-left transition ${
												active
													? "border-primary-500 bg-primary-500/10 shadow-sm"
													: "border-neutral-200 bg-white hover:border-primary-300 dark:border-white/10 dark:bg-neutral-950 dark:hover:border-primary-400"
											}`}
										>
											<div
												className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${
													active
														? "bg-gradient-to-br from-primary-500 to-violet-600 text-white"
														: "bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-white"
												}`}
											>
												{tool.icon}
											</div>

											<p className="text-sm font-bold text-neutral-900 dark:text-white">
												{tool.name}
											</p>
										</button>
									);
								})}
							</div>
						</section>
					))
				) : (
					<div className="rounded-3xl border border-neutral-200 bg-white p-6 text-center dark:border-white/10 dark:bg-neutral-950">
						<p className="font-bold text-neutral-900 dark:text-white">
							No tools found
						</p>

						<p className="mt-1 text-sm text-neutral-500 dark:text-white/50">
							Try searching for image, video, PDF, file, or security.
						</p>
					</div>
				)}
			</div>

			<div className="pt-2">{renderWorkspace()}</div>
		</div>
	);
};
