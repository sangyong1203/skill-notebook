import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { ViewMode } from "../../skills/types";
import type { ReactNode } from "react";
import type { SavedProcess } from "../types";
import { SortableProcessItem } from "./SortableProcessItem";

interface ProcessGroupProps {
  title: string;
  processes: SavedProcess[];
  viewMode: ViewMode;
  selectionMode: boolean;
  selectedIds: Set<number>;
  copiedId: number | null;
  dragDisabled: boolean;
  onReorder: (processes: SavedProcess[]) => void;
  onSelect: (id: number) => void;
  onCopy: (process: SavedProcess) => void;
  onToggleFavorite: (process: SavedProcess) => void;
  onEdit: (process: SavedProcess) => void;
  onDelete: (process: SavedProcess) => void;
  headerAction?: ReactNode;
}

export function ProcessGroup(props: ProcessGroupProps) {
  const { title, processes, viewMode, selectionMode, selectedIds, copiedId, dragDisabled, onReorder, headerAction } = props;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) {
      return;
    }

    const oldIndex = processes.findIndex((process) => process.id === event.active.id);
    const newIndex = processes.findIndex((process) => process.id === event.over?.id);

    if (oldIndex >= 0 && newIndex >= 0) {
      onReorder(arrayMove(processes, oldIndex, newIndex));
    }
  }

  const itemProps = {
    viewMode,
    selectionMode,
    dragDisabled,
    onSelect: props.onSelect,
    onCopy: props.onCopy,
    onToggleFavorite: props.onToggleFavorite,
    onEdit: props.onEdit,
    onDelete: props.onDelete,
  };

  return (
    <section className="skill-group" aria-label={title}>
      <div className="group-heading">
        <div className="group-title"><h2>{title}</h2><span>{processes.length}</span></div>
        {headerAction ? <div className="group-action">{headerAction}</div> : null}
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={processes.map((process) => process.id)} strategy={viewMode === "card" ? rectSortingStrategy : verticalListSortingStrategy}>
          {viewMode === "card" ? (
            <div className="skill-card-grid">
              {processes.map((process) => (
                <SortableProcessItem key={process.id} process={process} selected={selectedIds.has(process.id)} copied={copiedId === process.id} {...itemProps} />
              ))}
            </div>
          ) : (
            <div className="skill-table-shell">
              <table className="skill-table process-table">
                <thead><tr>{selectionMode ? <th className="selection-cell"><span className="sr-only">선택</span></th> : null}<th className="drag-cell"><span className="sr-only">정렬</span></th><th>제목</th><th>저장된 생성 결과</th><th className="actions-cell">작업</th></tr></thead>
                <tbody>
                  {processes.map((process) => (
                    <SortableProcessItem key={process.id} process={process} selected={selectedIds.has(process.id)} copied={copiedId === process.id} {...itemProps} />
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
