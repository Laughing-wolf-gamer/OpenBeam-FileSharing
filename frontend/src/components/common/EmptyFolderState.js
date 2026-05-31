import { FolderOpen } from "lucide-react";
import { Button } from "../ui/Button";
import { Card, CardContent } from "../ui/Card";
import { memo } from "react";

const EmptyFolderState = memo(
function EmptyFolderState({
    hasActiveFilters,
    clearFilters
}) {

    const filtered = hasActiveFilters();

    return (
        <Card>

            <CardContent className="
                p-12
                text-center
            ">

                <FolderOpen
                    className="
                        h-12
                        w-12
                        mx-auto
                        mb-4
                        text-gray-400
                    "
                />

                <h3 className="
                    text-lg
                    font-medium
                    mb-2 dark:text-white
                ">
                    No folders found
                </h3>

                <p className="text-gray-500">

                    {filtered
                        ? "Try adjusting your filters."
                        : "Upload folders to get started!"
                    }

                </p>

                {filtered && (
                    <Button
                        variant="outline"
                        className="mt-4"
                        onClick={clearFilters}
                    >
                        Clear All Filters
                    </Button>
                )}

            </CardContent>

        </Card>
    );
});
export default EmptyFolderState;