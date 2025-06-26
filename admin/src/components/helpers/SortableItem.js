import {useSortable} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';

export const SortableItem = ({id, children}) => {
    const {attributes, listeners, setNodeRef, transform, transition} = useSortable({id});

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        touchAction: 'manipulation',
        cursor: 'grab'
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes}
        
            className="relative group"
        >
            <div
                {...listeners}
                className="absolute left-2 right-2 cursor-grab text-gray-400 hover:text-gray-600"
                title="Drag to reorder"
            >
                ☰
            </div>
            {children}
        </div>
    );
};
