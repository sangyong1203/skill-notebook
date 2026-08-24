import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { Skill } from "../types";
import { SkillActions } from "./SkillActions";

interface SortableSkillRowProps {
  skill: Skill;
  selectionMode: boolean;
  selected: boolean;
  copied: boolean;
  dragDisabled: boolean;
  onSelect: (id: number) => void;
  onCopy: (skill: Skill) => void;
  onToggleFavorite: (skill: Skill) => void;
  onEdit: (skill: Skill) => void;
  onDelete: (skill: Skill) => void;
}

export function SortableSkillRow(props: SortableSkillRowProps) {
  const { skill, selectionMode, selected, dragDisabled, onSelect } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: skill.id,
    disabled: dragDisabled,
  });
  const verticalTransform = transform ? { ...transform, x: 0 } : null;
  const style = { transform: CSS.Transform.toString(verticalTransform), transition };

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`${selected ? "is-selected" : ""} ${isDragging ? "is-dragging" : ""}`}
    >
      {selectionMode ? (
        <td className="selection-cell">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(skill.id)}
            aria-label={`${skill.title} 선택`}
          />
        </td>
      ) : null}
      <td className="drag-cell">
        <button
          className="drag-handle"
          type="button"
          aria-label={`${skill.title} 순서 변경`}
          title={dragDisabled ? "검색 또는 다중 선택 중에는 정렬할 수 없습니다" : "드래그하여 정렬"}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
      </td>
      <td className="title-cell"><strong>{skill.title}</strong></td>
      <td><p className="table-content-preview">{skill.content}</p></td>
      <td className="actions-cell"><SkillActions {...props} /></td>
    </tr>
  );
}
