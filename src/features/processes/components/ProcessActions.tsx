import { Check, Copy, Pencil, Star, Trash2 } from "lucide-react";
import type { SavedProcess } from "../types";

interface ProcessActionsProps {
  process: SavedProcess;
  copied: boolean;
  onCopy: (process: SavedProcess) => void;
  onToggleFavorite: (process: SavedProcess) => void;
  onEdit: (process: SavedProcess) => void;
  onDelete: (process: SavedProcess) => void;
}

export function ProcessActions({
  process,
  copied,
  onCopy,
  onToggleFavorite,
  onEdit,
  onDelete,
}: ProcessActionsProps) {
  return (
    <div className="skill-actions process-actions-list">
      <button
        className={`icon-button favorite-button ${process.isFavorite ? "is-favorite" : ""}`}
        type="button"
        aria-label={process.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        title={process.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        onClick={() => onToggleFavorite(process)}
      >
        <Star size={17} fill={process.isFavorite ? "currentColor" : "none"} />
      </button>
      <button className="icon-button" type="button" aria-label={`${process.title} 복사`} title="복사" onClick={() => onCopy(process)}>
        {copied ? <Check size={17} /> : <Copy size={17} />}
      </button>
      <button className="icon-button" type="button" aria-label={`${process.title} 수정`} title="수정" onClick={() => onEdit(process)}>
        <Pencil size={17} />
      </button>
      <button className="icon-button danger-icon-button" type="button" aria-label={`${process.title} 삭제`} title="삭제" onClick={() => onDelete(process)}>
        <Trash2 size={17} />
      </button>
    </div>
  );
}
