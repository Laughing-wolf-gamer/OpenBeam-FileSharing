import { memo, useEffect, useRef } from "react";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CiTrash } from "react-icons/ci";
import { FaChevronDown, FaChevronRight, FaFileAlt, FaFolder } from "react-icons/fa";
import { formatBytes } from "../../config";
import { toast } from "../../hooks/use-toast";

const DragHandle = memo(function DragHandle({ attributes, listeners }) {
    return (
        <span
            {...attributes}
            {...listeners}
            className="text-gray-400 dark:text-gray-500 cursor-grab active:cursor-grabbing select-none px-1"
            aria-label="Drag to reorder"
            title="Drag to reorder"
        >
			⋮⋮
        </span>
    );
});

const SortableTreeNode = memo(function SortableTreeNode({
    node,
    rootIndex,
    isExpanded,
    isShowAll,
    toggleExpand,
    toggleShowAll,
    handleRemoveNode,
    VISIBLE_LIMIT,
    level,
    maxDepth,
}) {
	const didNotifyVisibleLimitRef = useRef(false);
	const isFolder = node.type === "folder";
	const expandedNow = isFolder ? isExpanded(node.path) : false;
	const children = isFolder ? (node.children || []) : [];
	const showAllNow = isFolder ? isShowAll(node.path) : false;
	const hasOverflow = isFolder ? children.length > VISIBLE_LIMIT : false;
	const dragDisabled = level === 0;
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: node.id, disabled: dragDisabled });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
    };

    const basePadding = `pl-${Math.min(level * 3, 10)}`;

    useEffect(() => {
        if (!isFolder) return;
        if (!expandedNow) return;
        if (!hasOverflow) return;
        if (showAllNow) return;
        if (didNotifyVisibleLimitRef.current) return;

        didNotifyVisibleLimitRef.current = true;
        const remainingCount = children.length - VISIBLE_LIMIT;
        toast({
            variant: "info",
            title: "Visible limit",
            description: `Showing first ${VISIBLE_LIMIT} items in “${node.name}”. Click “+${remainingCount} more” to view all.`,
        });
    }, [isFolder, expandedNow, hasOverflow, showAllNow, children.length, VISIBLE_LIMIT, node.name]);

    if (isFolder) {

        const visible = expandedNow
            ? showAllNow
                ? children
                : children.slice(0, VISIBLE_LIMIT)
            : [];

        return (
            <li ref={setNodeRef} style={style}>
                <div
                    className={`group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 transition ${basePadding}`}
                >
                    <div className="flex items-center gap-1 min-w-0">
						{!dragDisabled && (
							<DragHandle attributes={attributes} listeners={listeners} />
						)}
                        <button
                            onClick={() => toggleExpand(node.path)}
                            className="flex items-center gap-2 min-w-0"
                        >
                            {expandedNow ? (
                                <FaChevronDown className="w-4 h-4 text-gray-500" />
                            ) : (
                                <FaChevronRight className="w-4 h-4 text-gray-500" />
                            )}
                            <FaFolder className="w-4 h-4 text-blue-500 shrink-0" />
                            <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                                {node.name}
                            </span>
                            <span className="hidden sm:inline text-xs text-gray-500 ml-1">
                                ({children.length})
                            </span>
                        </button>
                    </div>

                    <button
                        onClick={() => handleRemoveNode(rootIndex, node)}
                        className="opacity-0 group-hover:opacity-100 transition text-red-500 hover:text-red-600"
                    >
                        <CiTrash className="w-4 h-4" />
                    </button>
                </div>

                {expandedNow && level + 1 < maxDepth && (
                    <div className="mt-1">
                        <FileTree
                            nodes={visible}
                            rootIndex={rootIndex}
                            isExpanded={isExpanded}
                            isShowAll={isShowAll}
                            toggleExpand={toggleExpand}
                            toggleShowAll={toggleShowAll}
                            handleRemoveNode={handleRemoveNode}
                            VISIBLE_LIMIT={VISIBLE_LIMIT}
                            level={level + 1}
                            maxDepth={maxDepth}
                        />
                        {hasOverflow && (
                            <button
                                onClick={() => toggleShowAll(node.path)}
                                className="ml-6 text-xs text-blue-500 hover:underline"
                            >
                                {showAllNow
                                    ? "Show less"
                                    : `+${children.length - VISIBLE_LIMIT} more`}
                            </button>
                        )}
                    </div>
                )}

                {expandedNow && level + 1 >= maxDepth && (
                    <div className="ml-6 text-xs text-gray-400">
                        Max depth reached
                    </div>
                )}
            </li>
        );
    }

    return (
        <li ref={setNodeRef} style={style}>
            <div
                className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition ${basePadding}`}
            >
                <div className="flex items-center gap-1 min-w-0">
					{!dragDisabled && (
						<DragHandle attributes={attributes} listeners={listeners} />
					)}
                    <div className="flex items-center gap-2 min-w-0">
                        <FaFileAlt className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="truncate text-sm text-gray-700 dark:text-gray-300">
                            {node.name}
                        </span>
                        <span className="hidden sm:inline text-xs text-gray-400">
                            {formatBytes(node.size)}
                        </span>
                    </div>
                </div>

                <button
                    onClick={() => handleRemoveNode(rootIndex, node)}
                    className="opacity-0 group-hover:opacity-100 transition text-red-500 hover:text-red-600"
                >
                    <CiTrash className="w-4 h-4" />
                </button>
            </div>
        </li>
    );
});
const FileTree = memo(function FileTree({
    nodes,
    rootIndex,
    isExpanded,
    isShowAll,
    toggleExpand,
    toggleShowAll,
    handleRemoveNode,
    VISIBLE_LIMIT,
    level = 0,
    maxDepth = 2 // <-- Add this prop with default value
}) {
    return (
        <SortableContext items={nodes.map((n) => n.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-1">
                {nodes.map((node) => (
                    <SortableTreeNode
                        key={node.id}
                        node={node}
                        rootIndex={rootIndex}
                        isExpanded={isExpanded}
                        isShowAll={isShowAll}
                        toggleExpand={toggleExpand}
                        toggleShowAll={toggleShowAll}
                        handleRemoveNode={handleRemoveNode}
                        VISIBLE_LIMIT={VISIBLE_LIMIT}
                        level={level}
                        maxDepth={maxDepth}
                    />
                ))}
            </ul>
        </SortableContext>
    );
});
export default memo(FileTree);