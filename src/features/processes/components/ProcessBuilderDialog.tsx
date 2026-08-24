import { useEffect, useState, type DragEvent, type FormEvent } from "react";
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
  sortableKeyboardCoordinates,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, Check, Copy, GripVertical, Search, Trash2 } from "lucide-react";
import { Dialog } from "../../../components/Dialog";
import { getSkills } from "../../skills/api";
import type { Skill } from "../../skills/types";
import type { ProcessInput, SavedProcess } from "../types";

function buildProcessContent(skills: Skill[]): string {
  return skills.map((skill, index) => `${index + 1}. ${skill.content}`).join("\n\n");
}

interface SelectedSkillRowProps {
  skill: Skill;
  index: number;
  onRemove: (id: number) => void;
}

function SelectedSkillRow({ skill, index, onRemove }: SelectedSkillRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: skill.id,
  });
  const verticalTransform = transform ? { ...transform, x: 0 } : null;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(verticalTransform), transition }}
      className={`selected-skill-row ${isDragging ? "is-dragging" : ""}`}
    >
      <span className="selected-order">{index + 1}</span>
      <button
        className="drag-handle"
        type="button"
        aria-label={`${skill.title} 순서 변경`}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={17} />
      </button>
      <span className="selected-skill-title">{skill.title}</span>
      <button
        className="icon-button danger-icon-button"
        type="button"
        aria-label={`${skill.title} 선택 해제`}
        onClick={() => onRemove(skill.id)}
      >
        <Trash2 size={16} />
      </button>
    </li>
  );
}

interface ProcessBuilderDialogProps {
  open: boolean;
  editingProcess: SavedProcess | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: ProcessInput, processId?: number) => Promise<void>;
  onNotice: (message: string) => void;
}

export function ProcessBuilderDialog({
  open,
  editingProcess,
  onOpenChange,
  onSave,
  onNotice,
}: ProcessBuilderDialogProps) {
  const [step, setStep] = useState<"select" | "result">("select");
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([]);
  const [query, setQuery] = useState("");
  const [isLoadingSkills, setIsLoadingSkills] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    setError("");
    setCopied(false);

    if (editingProcess) {
      setStep("result");
      setTitle(editingProcess.title);
      setContent(editingProcess.content);
      return;
    }

    setStep("select");
    setSelectedSkills([]);
    setTitle("");
    setContent("");
    setQuery("");
    void loadAvailableSkills("");
  }, [open, editingProcess]);

  async function loadAvailableSkills(searchQuery: string) {
    setIsLoadingSkills(true);
    setError("");

    try {
      setSkills(await getSkills(searchQuery));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Skill을 불러오지 못했습니다.");
    } finally {
      setIsLoadingSkills(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadAvailableSkills(query.trim());
  }

  function addSkill(skill: Skill) {
    setSelectedSkills((current) =>
      current.some((selected) => selected.id === skill.id) ? current : [...current, skill],
    );
  }

  function removeSkill(id: number) {
    setSelectedSkills((current) => current.filter((skill) => skill.id !== id));
  }

  function toggleSkill(skill: Skill) {
    if (selectedSkills.some((selected) => selected.id === skill.id)) {
      removeSkill(skill.id);
    } else {
      addSkill(skill);
    }
  }

  function handleSourceDragStart(event: DragEvent<HTMLLIElement>, skill: Skill) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/skill-id", String(skill.id));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData("text/skill-id"));
    const skill = skills.find((item) => item.id === id);

    if (skill) {
      addSkill(skill);
    }
  }

  function handleSelectedDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) {
      return;
    }

    const oldIndex = selectedSkills.findIndex((skill) => skill.id === event.active.id);
    const newIndex = selectedSkills.findIndex((skill) => skill.id === event.over?.id);

    if (oldIndex >= 0 && newIndex >= 0) {
      setSelectedSkills(arrayMove(selectedSkills, oldIndex, newIndex));
    }
  }

  function generateResult() {
    if (selectedSkills.length === 0) {
      setError("프로세스에 추가할 Skill을 선택해 주세요.");
      return;
    }

    setContent(buildProcessContent(selectedSkills));
    setError("");
    setStep("result");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onNotice("프로세스 내용을 복사했습니다.");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotice("클립보드에 복사하지 못했습니다.");
    }
  }

  async function handleSave() {
    if (!title.trim() || !content.trim()) {
      setError("프로세스 제목과 내용을 모두 입력해 주세요.");
      return;
    }

    setError("");
    setIsPending(true);

    try {
      await onSave(
        { title: title.trim(), content: content.trim() },
        editingProcess?.id,
      );
      onOpenChange(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "프로세스를 저장하지 못했습니다.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingProcess ? "프로세스 수정" : step === "select" ? "프로세스 생성" : "생성 결과"}
      description={
        editingProcess
          ? "프로세스 제목과 저장된 결과를 편집하세요."
          : step === "select"
            ? "Skill을 체크하거나 오른쪽으로 드래그한 뒤 실행 순서를 정하세요."
            : "결과를 확인하고 제목을 입력한 뒤 저장하세요."
      }
      size={step === "select" ? "wide" : "large"}
    >
      {step === "select" ? (
        <div className="process-builder">
          <section className="builder-pane" aria-label="Skill 목록">
            <div className="builder-pane-heading">
              <h3>Skill 목록</h3>
              <span>{skills.length}</span>
            </div>
            <form className="builder-search" onSubmit={handleSearch}>
              <Search size={16} />
              <input
                aria-label="프로세스용 Skill 검색"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="검색 후 Enter"
              />
            </form>
            <ul className="builder-list source-list">
              {isLoadingSkills ? <li className="builder-empty">불러오는 중...</li> : null}
              {!isLoadingSkills && skills.length === 0 ? <li className="builder-empty">Skill이 없습니다.</li> : null}
              {skills.map((skill) => {
                const checked = selectedSkills.some((selected) => selected.id === skill.id);
                return (
                  <li
                    key={skill.id}
                    className={`source-skill-row ${checked ? "is-selected" : ""}`}
                    draggable
                    onDragStart={(event) => handleSourceDragStart(event, skill)}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSkill(skill)}
                      aria-label={`${skill.title} 선택`}
                    />
                    <div>
                      <strong>{skill.title}</strong>
                      <p>{skill.content}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="builder-pane selected-pane" aria-label="선택한 Skill">
            <div className="builder-pane-heading">
              <h3>선택한 Skill</h3>
              <span>{selectedSkills.length}</span>
            </div>
            <div
              className={`selected-dropzone ${selectedSkills.length === 0 ? "is-empty" : ""}`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              {selectedSkills.length === 0 ? (
                <div className="drop-hint">왼쪽 Skill을 이곳으로 드래그하거나 체크하세요.</div>
              ) : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleSelectedDragEnd}>
                  <SortableContext
                    items={selectedSkills.map((skill) => skill.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ul className="builder-list selected-list">
                      {selectedSkills.map((skill, index) => (
                        <SelectedSkillRow
                          key={skill.id}
                          skill={skill}
                          index={index}
                          onRemove={removeSkill}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </section>
          {error ? <p className="form-error builder-error" role="alert">{error}</p> : null}
          <div className="dialog-actions builder-actions">
            <button className="button button-secondary" type="button" onClick={() => onOpenChange(false)}>취소</button>
            <button className="button button-primary" type="button" onClick={generateResult} disabled={selectedSkills.length === 0}>생성</button>
          </div>
        </div>
      ) : (
        <div className="process-result-editor">
          <label className="field-label" htmlFor="process-title">프로세스 제목</label>
          <input
            className="text-input"
            id="process-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            placeholder="예: 주간 보고서 작성 프로세스"
            autoFocus
          />
          <div className="field-label-row">
            <label className="field-label" htmlFor="process-result">생성 결과</label>
            <span className="character-count">{content.length.toLocaleString()}자</span>
          </div>
          <textarea
            className="text-area process-content"
            id="process-result"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={500_000}
          />
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div className="dialog-actions result-actions">
            {!editingProcess ? (
              <button className="button button-secondary back-button" type="button" onClick={() => setStep("select")}>
                <ArrowLeft size={17} /> 뒤로가기
              </button>
            ) : null}
            <button className="button button-secondary" type="button" onClick={handleCopy} disabled={!content}>
              {copied ? <Check size={17} /> : <Copy size={17} />}
              {copied ? "복사됨" : "복사"}
            </button>
            <button className="button button-primary" type="button" onClick={handleSave} disabled={isPending}>
              {isPending ? "저장 중..." : "저장"}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
