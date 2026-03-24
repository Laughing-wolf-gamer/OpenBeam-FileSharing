const ToggleSwitch = ({ value, onChange, disabled, label }) => {
	return (
		<div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
			<button
				type="button"
				disabled={disabled}
				onClick={onChange}
				className={`relative inline-flex h-6 w-11 rounded-full transition ${
					value ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'
				}`}
			>
				<span
					className={`inline-block h-5 w-5 bg-white rounded-full transform transition ${
						value ? 'translate-x-5' : 'translate-x-0'
					}`}
				/>
			</button>
			<span>{label}</span>
		</div>
	);
};
export default ToggleSwitch;

/*  
<div className="flex items-center gap-1.5 sm:gap-2">
		<button
			type="button"
			role="switch"
			aria-checked={inZip}
			onClick={() => handleAddToZipChange(file.id, !inZip)}
			className={`relative inline-flex h-5 sm:h-6 w-10 sm:w-11 items-center leading-none p-0.5 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500
				${inZip ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-700'}`}
			title={inZip ? 'Remove from ZIP' : 'Add to ZIP'}
		>
			<span
				className={`pointer-events-none inline-block h-4 w-4 sm:h-5 sm:w-5 transform rounded-full bg-white shadow ring-0 transition
					${inZip ? 'translate-x-4 sm:translate-x-5' : 'translate-x-0'}`}
			/>
		</button>
		<span className="text-[11px] sm:text-xs text-gray-600 dark:text-gray-300">Add to ZIP</span>
	</div>
*/