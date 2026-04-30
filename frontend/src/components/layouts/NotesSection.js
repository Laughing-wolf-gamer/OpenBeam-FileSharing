import { useState } from "react";
import NotesForm from "./NotesForm";
import { ChevronRightIcon } from "lucide-react";

export default function NotesSection({ setNote }) {
	const [open, setOpen] = useState(false);

	return (
		<div className="border border-gray-200 dark:border-gray-800 rounded-xl p-3 sm:p-4">
			
			{/* Header / Toggle */}
			<button
				type="button"
				onClick={() => setOpen(!open)}
				className="w-full flex items-center justify-between text-left"
			>
				<span className="text-sm sm:text-base font-medium text-gray-700 dark:text-gray-300">
					Add a Message <span className="text-gray-400">(Optional)</span>
				</span>

				<span className="text-gray-500 text-sm flex items-center">
					<ChevronRightIcon className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`} />
				</span>
			</button>

			{/* Content */}
			{open && (
				<div className="mt-3">
					<NotesForm onChangeNotes={(value) => setNote(value)} />
				</div>
			)}
		</div>
	);
}