import { Check, Copy, Pencil, Star, Trash2 } from "lucide-react";
import type { Skill } from "../types";

interface SkillActionsProps {
  skill: Skill;
  copied: boolean;
  onCopy: (skill: Skill) => void;
  onToggleFavorite: (skill: Skill) => void;
  onEdit: (skill: Skill) => void;
  onDelete: (skill: Skill) => void;
}

export function SkillActions({
  skill,
  copied,
  onCopy,
  onToggleFavorite,
  onEdit,
  onDelete,
}: SkillActionsProps) {
  return (
    <div className="skill-actions">
      <button
        className={`icon-button favorite-button ${skill.isFavorite ? "is-favorite" : ""}`}
        type="button"
        aria-label={skill.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        title={skill.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        onClick={() => onToggleFavorite(skill)}
      >
        <Star size={17} fill={skill.isFavorite ? "currentColor" : "none"} />
      </button>
      <button
        className="icon-button"
        type="button"
        aria-label={`${skill.title} 내용 복사`}
        title="내용 복사"
        onClick={() => onCopy(skill)}
      >
        {copied ? <Check size={17} /> : <Copy size={17} />}
      </button>
      <button
        className="icon-button"
        type="button"
        aria-label={`${skill.title} 수정`}
        title="수정"
        onClick={() => onEdit(skill)}
      >
        <Pencil size={17} />
      </button>
      <button
        className="icon-button danger-icon-button"
        type="button"
        aria-label={`${skill.title} 삭제`}
        title="삭제"
        onClick={() => onDelete(skill)}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}
