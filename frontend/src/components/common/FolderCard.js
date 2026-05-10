import React, { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "../ui/Card";
import { LazyLoadImage } from "react-lazy-load-image-component";
import 'react-lazy-load-image-component/src/effects/blur.css';
import { Eye, FolderOpen, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { formatBytes, getTimeAgo } from "../../config";
import logger from "../../utils/logger.utils";

const FolderCard = memo(function FolderCard({
    folder,
    index,
    viewMode,
    handlePreviewFolder,
    handleDeleteFolder,
}) {

    const formattedDate = useMemo(
        () =>
            getTimeAgo(folder.createdAt),
        [folder.createdAt]
    );

    const formattedSize = useMemo(
        () => formatBytes(folder.totalFolderSize),
        [folder.totalFolderSize]
    );        

    const handlePreview = (e) => {
        e.stopPropagation();
        handlePreviewFolder(folder.folderId);
    };

    return (
		<motion.div
			key={folder.folderId}
			initial={{ opacity: 0, scale: 0.95 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{
				duration: 0.2,
				delay: index * 0.03
			}}
			className="w-full"
		>
			<Card
				className={`
					cursor-pointer
					transition-all
					hover:shadow-lg
					${viewMode === "list" ? "flex items-center" : ""}
				`}
			>
				{/* LIST VIEW */}
				{viewMode === "list" ? (
					<>
						{/* Thumbnail */}
						<div className="w-32 h-20 flex-shrink-0">
							{folder.thumbnail ? (
								<LazyLoadImage
									src={folder.thumbnail}
									alt={folder.name}
									className="w-full h-full object-cover rounded-l-lg"
									effect="blur"
								/>
							) : (
								<div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-l-lg">
									<FolderOpen className="h-8 w-8 text-gray-400" />
								</div>
							)}
						</div>

						{/* Content */}
						<CardContent className="flex flex-1 items-center justify-between p-4">
							<div className="min-w-0">
								<h3 className="text-lg font-medium truncate">
									{folder.name}
								</h3>

								<p className="text-sm text-gray-500 truncate">
									{folder.description}
								</p>

								<div className="text-xs text-gray-500 mt-1">
									{folder.totalFiles} files • {formattedSize}
								</div>

								<div className="text-xs text-gray-400">
									Uploaded {formattedDate}
								</div>
							</div>

							<div className="ml-4 space-y-2">
								<Button
									variant="outline"
									size="sm"
									onClick={handlePreview}
									leftIcon={<Eye className="h-4 w-4" />}
								>
									Open
								</Button>
								<Button
									variant="destructive"
									size="sm"
									onClick={() => handleDeleteFolder(folder.folderId)}
									leftIcon={<Trash2 className="h-4 w-4" />}
									className="text-error-600 hover:text-error-700"
								>
									Delete
								</Button>
							</div>
						</CardContent>
					</>
				) : (
					/* GRID VIEW — your existing design */
					<>
						<div className="relative aspect-video">
							{folder.thumbnail ? (
								<LazyLoadImage
									src={folder.thumbnail}
									alt={folder.name}
									className="w-full h-full object-cover rounded-t-lg"
									effect="blur"
								/>
							) : (
								<div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-t-lg">
									<FolderOpen className="h-16 w-16 text-gray-400" />
								</div>
							)}
						</div>

						<CardContent className="p-4">
							<div className="flex justify-between">
								<div className="flex-1 min-w-0">
									<h3 className="text-lg font-medium truncate">
										{folder.name}
									</h3>

									<p className="text-sm text-gray-500 truncate">
										{folder.description}
									</p>
								</div>
							</div>

							<div className="mt-2 space-y-1 text-sm text-gray-600">
								<div className="flex justify-between">
									<span>
										{folder.totalFiles} files
									</span>

									<span>
										{formattedSize}
									</span>
								</div>

								<div className="text-xs">
									Uploaded {formattedDate}
								</div>
							</div>
							<div
								className="space-y-3 mt-4"
							>
								<Button
									variant="outline"
									size="sm"
									fullWidth
									onClick={handlePreview}
									leftIcon={<Eye className="h-4 w-4" />}
								>
									Download and Share
								</Button>
								<Button
									variant="destructive"
									size="sm"
									fullWidth
									onClick={() => handleDeleteFolder(folder.folderId)}
									leftIcon={<Trash2 className="h-4 w-4" />}
								>
									Delete
								</Button>
							</div>
						</CardContent>
					</>
				)}
			</Card>
		</motion.div>
	);
});

export default FolderCard;