import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Skill, ViewMode } from "../types";
import type { ReactNode } from "react";
import { SortableSkillCard } from "./SortableSkillCard";
import { SortableSkillRow } from "./SortableSkillRow";

interface SkillGroupProps {
  title: string;
  skills: Skill[];
  viewMode: ViewMode;
  selectionMode: boolean;
  selectedIds: Set<number>;
  copiedId: number | null;
  dragDisabled: boolean;
  onReorder: (skills: Skill[]) => void;
  onSelect: (id: number) => void;
  onCopy: (skill: Skill) => void;
  onToggleFavorite: (skill: Skill) => void;
  onEdit: (skill: Skill) => void;
  onDelete: (skill: Skill) => void;
  headerAction?: ReactNode;
}

export function SkillGroup({
  title,
  skills,
  viewMode,
  selectionMode,
  selectedIds,
  copiedId,
  dragDisabled,
  onReorder,
  onSelect,
  onCopy,
  onToggleFavorite,
  onEdit,
  onDelete,
  headerAction,
}: SkillGroupProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = skills.findIndex((skill) => skill.id === active.id);
    const newIndex = skills.findIndex((skill) => skill.id === over.id);

    if (oldIndex >= 0 && newIndex >= 0) {
      onReorder(arrayMove(skills, oldIndex, newIndex));
    }
  }

  const sharedProps = {
    selectionMode,
    dragDisabled,
    onSelect,
    onCopy,
    onToggleFavorite,
    onEdit,
    onDelete,
  };

  return (
    <section className="skill-group" aria-label={title}>
      <div className="group-heading">
        <div className="group-title">
          <h2>{title}</h2>
          <span>{skills.length}</span>
        </div>
        {headerAction ? <div className="group-action">{headerAction}</div> : null}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={skills.map((skill) => skill.id)}
          strategy={viewMode === "card" ? rectSortingStrategy : verticalListSortingStrategy}
        >
          {viewMode === "card" ? (
            <div className="skill-card-grid">
              {skills.map((skill) => (
                <SortableSkillCard
                  key={skill.id}
                  skill={skill}
                  selected={selectedIds.has(skill.id)}
                  copied={copiedId === skill.id}
                  {...sharedProps}
                />
              ))}
            </div>
          ) : (
            <div className="skill-table-shell">
              <table className="skill-table">
                <thead>
                  <tr>
                    {selectionMode ? <th className="selection-cell"><span className="sr-only">선택</span></th> : null}
                    <th className="drag-cell"><span className="sr-only">정렬</span></th>
                    <th>제목</th>
                    <th>내용</th>
                    <th className="actions-cell">작업</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.map((skill) => (
                    <SortableSkillRow
                      key={skill.id}
                      skill={skill}
                      selected={selectedIds.has(skill.id)}
                      copied={copiedId === skill.id}
                      {...sharedProps}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SortableContext>
      </DndContext>
    </section>
  );
}
