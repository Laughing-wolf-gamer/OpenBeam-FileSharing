import { Button } from "./ui/Button";

const PresetItem = ({ preset, isActive, applyPreset }) => {
	return (
		<div
		className={`flex items-center justify-between p-2 rounded-lg border transition hover:shadow-sm
			${isActive ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : ""}
		`}
		>
		{/* LEFT: Preview */}
		<div className="flex items-center gap-3 overflow-hidden">

			{/* 🎨 Color */}
			<div
			className="w-4 h-4 rounded-full border flex-shrink-0"
			style={{ backgroundColor: preset.primaryColor || "#000" }}
			/>

			{/* 🖼 Logo */}
			{preset.logoUrl ? (
			<img
				src={preset.logoUrl}
				alt="logo"
				className="h-5 w-5 object-contain flex-shrink-0 rounded"
			/>
			) : (
			<div className="h-5 w-5 flex items-center justify-center text-[10px] text-gray-400 border rounded">
				L
			</div>
			)}

			{/* 🌄 Background Preview (tiny strip) */}
			{preset.backgroundUrl ? (
			<div
				className="h-5 w-10 rounded bg-cover bg-center border flex-shrink-0"
				style={{ backgroundImage: `url(${preset.backgroundUrl})` }}
			/>
			) : (
			<div className="h-5 w-10 flex items-center justify-center text-[10px] text-gray-400 border rounded">
				BG
			</div>
			)}

			{/* 🆔 + Date */}
			<div className="flex flex-col overflow-hidden">
			<span className="text-xs truncate max-w-[100px] text-gray-700 dark:text-gray-300">
				{preset._id.slice(0, 8)}
			</span>

			{preset.createdAt && (
				<span className="text-[10px] text-gray-400">
				{new Date(preset.createdAt).toLocaleDateString()}
				</span>
			)}
			</div>
		</div>

		{/* RIGHT: Action */}
		<Button
			size="sm"
			disabled={isActive}
			onClick={() => applyPreset(preset)}
		>
			{isActive ? "Active" : "Apply"}
		</Button>
		</div>
	);
};

export default PresetItem;