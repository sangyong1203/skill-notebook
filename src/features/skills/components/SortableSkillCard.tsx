import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { Skill } from "../types";
import { SkillActions } from "./SkillActions";

interface SortableSkillCardProps {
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

export function SortableSkillCard(props: SortableSkillCardProps) {
  const { skill, selectionMode, selected, dragDisabled, onSelect } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: skill.id,
    disabled: dragDisabled,
  });
  const verticalTransform = transform ? { ...transform, x: 0 } : null;
  const style = { transform: CSS.Transform.toString(verticalTransform), transition };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`skill-card ${selected ? "is-selected" : ""} ${isDragging ? "is-dragging" : ""}`}
    >
      <div className="skill-card-topline">
        {selectionMode ? (
          <label className="selection-control">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onSelect(skill.id)}
            />
            <span className="sr-only">{skill.title} 선택</span>
          </label>
        ) : null}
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
        <h3>{skill.title}</h3>
      </div>
      <p className="skill-content-preview">{skill.content}</p>
      <SkillActions {...props} />
    </article>
  );
}
