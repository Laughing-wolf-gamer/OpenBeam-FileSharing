import { CiTrash } from "react-icons/ci";
import { CardContent } from "../ui/Card";
import { lazy, memo, useCallback, useMemo } from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { restrictToFirstScrollableAncestor, restrictToVerticalAxis } from "@dnd-kit/modifiers";
const FileTree = lazy(() => import('./FileTree'));
const FolderPanel = memo(function FolderPanel({
	folder,
	index,
	handleRemoveRootFolder,
	handleRemoveNode,
	handleReorderNode,
	isExpanded,
	isShowAll,
	toggleExpand,
	toggleShowAll,
	VISIBLE_LIMIT,
	maxDepth = 6
}) {
	const progress = useMemo(()=>{return (folder.uploadedFiles / folder.totalFiles) * 100 || 0}, [folder.uploadedFiles, folder.totalFiles]);

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: { distance: 8 },
		})
	);

	const onDragEnd = useCallback(
		(event) => {
			const { active, over } = event;
			if (!over || active?.id === over?.id) return;
			handleReorderNode?.(index, active.id, over.id);
		},
		[handleReorderNode, index]
	);

	return (
		<CardContent className="rounded-xl border bg-white dark:bg-gray-900 shadow-sm p-4 space-y-3">
			
			{/* Header */}
			<div className="flex items-center justify-between">
				<h3 className="font-semibold text-gray-900 dark:text-white truncate">
					{folder.name}
				</h3>

				<button
					onClick={() => handleRemoveRootFolder(index)}
					className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1"
				>
					<CiTrash className="w-4 h-4" />
				</button>
			</div>

			{/* Progress */}
			<div>
				<div className="flex justify-between text-xs text-gray-500 mb-1">
					<span>{folder.uploadedFiles} uploaded</span>
					<span>{folder.totalFiles} total</span>
				</div>

				<div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
					<div
						className="h-full bg-blue-500 transition-all duration-300"
						style={{ width: `${progress}%` }}
					/>
				</div>
			</div>

			{/* Tree */}
			<div className="max-h-[300px] overflow-auto pr-1">
				<DndContext
					sensors={sensors}
					collisionDetection={closestCenter}
					onDragEnd={onDragEnd}
					modifiers={[restrictToVerticalAxis, restrictToFirstScrollableAncestor]}
				>
					<FileTree
						nodes={folder.tree}
						rootIndex={index}
						isExpanded={isExpanded}
						isShowAll={isShowAll}
						toggleExpand={toggleExpand}
						toggleShowAll={toggleShowAll}
						handleRemoveNode={handleRemoveNode}
						VISIBLE_LIMIT={VISIBLE_LIMIT}
						maxDepth={maxDepth} // <-- Limit depth to 6
					/>
				</DndContext>
			</div>
		</CardContent>
	);
});
export default FolderPanel;