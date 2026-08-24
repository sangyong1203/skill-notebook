import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "../../../components/Dialog";
import type { Skill, SkillInput } from "../types";

interface SkillFormDialogProps {
  open: boolean;
  skill: Skill | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: SkillInput) => Promise<void>;
}

export function SkillFormDialog({
  open,
  skill,
  onOpenChange,
  onSubmit,
}: SkillFormDialogProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(skill?.title ?? "");
      setContent(skill?.content ?? "");
      setError("");
    }
  }, [open, skill]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    setError("");
    setIsPending(true);

    try {
      await onSubmit({ title: title.trim(), content: content.trim() });
      onOpenChange(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "저장하지 못했습니다.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={skill ? "Skill 수정" : "새 Skill 추가"}
      description="AI에게 전달할 명령의 제목과 내용을 작성하세요."
      size="large"
    >
      <form className="skill-form" onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="skill-title">제목</label>
        <input
          className="text-input"
          id="skill-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          placeholder="예: 회의록 요약하기"
          autoFocus
        />
        <div className="field-label-row">
          <label className="field-label" htmlFor="skill-content">내용</label>
          <span className="character-count">{content.length.toLocaleString()} / 100,000</span>
        </div>
        <textarea
          className="text-area skill-content-input"
          id="skill-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={100_000}
          placeholder="AI에 복사해서 사용할 명령 내용을 입력하세요."
        />
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="dialog-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            취소
          </button>
          <button className="button button-primary" disabled={isPending}>
            {isPending ? "저장 중..." : "저장"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
