import React, { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "../ui/Card";
import { LazyLoadImage } from "react-lazy-load-image-component";
import 'react-lazy-load-image-component/src/effects/blur.css';
import { Eye, FolderOpen } from "lucide-react";
import { Button } from "../ui/Button";
import { formatBytes, getTimeAgo } from "../../config";

const FolderCard = memo(function FolderCard({
    folder,
    index,
    isSelected,
    viewMode,
    toggleFolderSelection,
    handlePreviewFolder,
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

    const handleSelect = () =>
        toggleFolderSelection(folder.folderId);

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
        >
            <Card
                onClick={handleSelect}
                className={`
                    cursor-pointer
                    transition-all
                    hover:shadow-lg
                    ${isSelected
                        ? "ring-2 ring-primary-500"
                        : ""
                    }
                `}
            >

                <div className="relative aspect-video">

                    {folder.thumbnail ? (
                        <LazyLoadImage
                            src={folder.thumbnail}
                            alt={folder.name}
                            className="
                                w-full
                                h-full
                                object-cover
                                rounded-t-lg
                            "
                            effect="blur"
                        />
                    ) : (
                        <div className="
                            w-full
                            h-full
                            flex
                            items-center
                            justify-center
                            bg-gray-100
                            dark:bg-gray-800
                            rounded-t-lg
                        ">
                            <FolderOpen className="h-16 w-16 text-gray-400" />
                        </div>
                    )}

                </div>

                <CardContent className="p-4">

                    <div className="flex justify-between">

                        <div className="flex-1 min-w-0">

                            <h3 className="
                                text-lg
                                font-medium
                                truncate
                            ">
                                {folder.name}
                            </h3>

                            <p className="
                                text-sm
                                text-gray-500
                                truncate
                            ">
                                {folder.description}
                            </p>

                        </div>

                    </div>

                    <div className="
                        mt-2
                        space-y-1
                        text-sm
                        text-gray-600
                    ">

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

                    <Button
                        variant="outline"
                        size="sm"
                        fullWidth
                        onClick={handlePreview}
                        leftIcon={
                            <Eye className="h-4 w-4" />
                        }
                    >
                        Download and Share
                    </Button>

                </CardContent>

            </Card>
        </motion.div>
    );
});

export default FolderCard;