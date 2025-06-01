import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useClickAway } from 'react-use';
import { ChevronDown, MoreVertical } from 'lucide-react'; // optional icon
import { Button } from './Button';

export const Popover = ({ children }) => {
	const [open, setOpen] = useState(false);
	const popoverRef = useRef(null);

	useClickAway(popoverRef, () => setOpen(false));

	useEffect(() => {
		const escListener = (e) => e.key === 'Escape' && setOpen(false);
		document.addEventListener('keydown', escListener);
		return () => document.removeEventListener('keydown', escListener);
	}, []);

	return (
		<div className="relative inline-block text-left" ref={popoverRef}>
			<Button 
				onClick = {()=> setOpen(prev => !prev)}
				variant="ghost" size="sm">
				<MoreVertical className="h-4 w-4" />
			</Button>
			<AnimatePresence>
				{open && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 10 }}
						transition={{ duration: 0.2 }}
						className="absolute right-0 bottom-full mb-2 w-fit rounded-md shadow-lg ring-1 ring-black/10 z-50"
					>
						<div className="py-2 px-4 gap-3 flex flex-col">
							{children}
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			
		</div>
	);
};
