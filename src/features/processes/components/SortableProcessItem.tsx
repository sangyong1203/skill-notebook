import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ViewMode } from "../../skills/types";
import type { SavedProcess } from "../types";
import { ProcessActions } from "./ProcessActions";

interface SortableProcessItemProps {
  process: SavedProcess;
  viewMode: ViewMode;
  selectionMode: boolean;
  selected: boolean;
  copied: boolean;
  dragDisabled: boolean;
  onSelect: (id: number) => void;
  onCopy: (process: SavedProcess) => void;
  onToggleFavorite: (process: SavedProcess) => void;
  onEdit: (process: SavedProcess) => void;
  onDelete: (process: SavedProcess) => void;
}

export function SortableProcessItem(props: SortableProcessItemProps) {
  const { process, viewMode, selectionMode, selected, copied, dragDisabled, onSelect } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: process.id,
    disabled: dragDisabled,
  });
  const verticalTransform = transform ? { ...transform, x: 0 } : null;
  const style = { transform: CSS.Transform.toString(verticalTransform), transition };
  const dragButton = (
    <button
      className="drag-handle"
      type="button"
      aria-label={`${process.title} 순서 변경`}
      title={dragDisabled ? "검색 또는 다중 선택 중에는 정렬할 수 없습니다" : "드래그하여 정렬"}
      {...attributes}
      {...listeners}
    >
      <GripVertical size={18} />
    </button>
  );

  if (viewMode === "card") {
    return (
      <article ref={setNodeRef} style={style} className={`skill-card process-card ${selected ? "is-selected" : ""} ${isDragging ? "is-dragging" : ""}`}>
        <div className="skill-card-topline">
          {selectionMode ? (
            <input type="checkbox" checked={selected} onChange={() => onSelect(process.id)} aria-label={`${process.title} 선택`} />
          ) : null}
          {dragButton}
          <h3>{process.title}</h3>
        </div>
        <p className="skill-content-preview process-content-preview">{process.content}</p>
        <ProcessActions
          process={process}
          copied={copied}
          onCopy={props.onCopy}
          onToggleFavorite={props.onToggleFavorite}
          onEdit={props.onEdit}
          onDelete={props.onDelete}
        />
      </article>
    );
  }

  return (
    <tr ref={setNodeRef} style={style} className={`${selected ? "is-selected" : ""} ${isDragging ? "is-dragging" : ""}`}>
      {selectionMode ? (
        <td className="selection-cell"><input type="checkbox" checked={selected} onChange={() => onSelect(process.id)} aria-label={`${process.title} 선택`} /></td>
      ) : null}
      <td className="drag-cell">{dragButton}</td>
      <td className="title-cell"><strong>{process.title}</strong></td>
      <td><p className="table-content-preview">{process.content}</p></td>
      <td className="actions-cell">
        <ProcessActions
          process={process}
          copied={copied}
          onCopy={props.onCopy}
          onToggleFavorite={props.onToggleFavorite}
          onEdit={props.onEdit}
          onDelete={props.onDelete}
        />
      </td>
    </tr>
  );
}
