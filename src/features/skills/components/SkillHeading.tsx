import { Plus } from "lucide-react";

interface SkillHeadingProps {
  onCreateSkill: () => void;
}

export function SkillHeading({ onCreateSkill }: SkillHeadingProps) {
  return (
    <section className="page-heading">
      <div>
        <p>자주 쓰는 명령을 저장하고 필요한 순간 바로 복사하세요.</p>
      </div>
      <button
        className="button button-primary add-button"
        type="button"
        onClick={onCreateSkill}
      >
        <Plus size={18} /> 새 Skill
      </button>
    </section>
  );
}

