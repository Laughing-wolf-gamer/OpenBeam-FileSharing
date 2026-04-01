import { memo } from "react";
import { CiTrash } from "react-icons/ci";
import { FaChevronDown, FaChevronRight, FaFileAlt, FaFolder } from "react-icons/fa";
import { formatBytes } from "../../config";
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
        <ul className="space-y-1">
            {nodes.map((node, index) => {
                const key = node.path || `${node.name}-${index}`;
                const basePadding = `pl-${Math.min(level * 3, 10)}`;

                if (node.type === "folder") {
                    const expandedNow = isExpanded(node.path);
                    const children = node.children || [];
                    const showAllNow = isShowAll(node.path);

                    const visible = expandedNow
                        ? showAllNow
                            ? children
                            : children.slice(0, VISIBLE_LIMIT)
                        : [];

                    const hasOverflow = children.length > VISIBLE_LIMIT;

                    return (
                        <li key={key}>
                            <div
                                className={`group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 transition ${basePadding}`}
                            >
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
                                <button
                                    onClick={() => handleRemoveNode(rootIndex, node)}
                                    className="opacity-0 group-hover:opacity-100 transition text-red-500 hover:text-red-600"
                                >
                                    <CiTrash className="w-4 h-4" />
                                </button>
                            </div>

                            {/* CHILDREN */}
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
                                        maxDepth={maxDepth} // <-- Pass maxDepth down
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

                // FILE UI
                return (
                    <li key={key}>
                        <div
                            className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition ${basePadding}`}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <FaFileAlt className="w-4 h-4 text-gray-400 shrink-0" />
                                <span className="truncate text-sm text-gray-700 dark:text-gray-300">
                                    {node.name}
                                </span>
                                <span className="hidden sm:inline text-xs text-gray-400">
                                    {formatBytes(node.size)}
                                </span>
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
            })}
        </ul>
    );
});
export default memo(FileTree);