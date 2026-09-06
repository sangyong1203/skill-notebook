import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, Trash2 } from "lucide-react";
import { ApiError } from "../../lib/api";
import {
  createSkill,
  deleteSkill,
  deleteSkills,
  getSkills,
  reorderSkills,
  updateSkill,
} from "./api";
import { SkillFormDialog } from "./components/SkillFormDialog";
import { SkillGroup } from "./components/SkillGroup";
import { SkillHeading } from "./components/SkillHeading";
import { SkillToolbar } from "./components/SkillToolbar";
import { SkillDeleteDialogs } from "./components/SkillDeleteDialogs";
import type { Skill, SkillInput, ViewMode } from "./types";

const VIEW_MODE_KEY = "skill-notebook:view-mode";

function getInitialViewMode(): ViewMode {
  const storedMode = window.localStorage.getItem(VIEW_MODE_KEY);

  if (storedMode === "card" || storedMode === "table") {
    return storedMode;
  }

  return window.matchMedia("(max-width: 800px)").matches ? "card" : "table";
}

interface SkillsPanelProps {
  onNotice: (message: string) => void;
  onViewModeChange: (viewMode: ViewMode) => void;
  onUnauthorized: () => void;
}

export function SkillsPanel({
  onNotice,
  onViewModeChange,
  onUnauthorized,
}: SkillsPanelProps) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [draftQuery, setDraftQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [deletingSkill, setDeletingSkill] = useState<Skill | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const favoriteSkills = skills.filter((skill) => skill.isFavorite);
  const regularSkills = skills.filter((skill) => !skill.isFavorite);

  useEffect(() => {
    void loadSkills("");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(VIEW_MODE_KEY, viewMode);
    onViewModeChange(viewMode);
  }, [viewMode, onViewModeChange]);

  async function loadSkills(query: string) {
    setIsLoading(true);
    setError("");

    try {
      setSkills(await getSkills(query));
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onUnauthorized();
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "목록을 불러오지 못했습니다.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = draftQuery.trim();
    setAppliedQuery(query);
    setSelectedIds(new Set());
    void loadSkills(query);
  }

  function clearSearch() {
    setDraftQuery("");
    setAppliedQuery("");
    setSelectedIds(new Set());
    void loadSkills("");
  }

  async function handleSave(input: SkillInput) {
    if (editingSkill) {
      await updateSkill(editingSkill.id, input);
      onNotice("Skill을 수정했습니다.");
    } else {
      await createSkill(input);
      onNotice("새 Skill을 추가했습니다.");
    }

    await loadSkills(appliedQuery);
  }

  async function handleToggleFavorite(skill: Skill) {
    try {
      await updateSkill(skill.id, { isFavorite: !skill.isFavorite });
      onNotice(
        skill.isFavorite
          ? "즐겨찾기를 해제했습니다."
          : "즐겨찾기에 추가했습니다.",
      );
      await loadSkills(appliedQuery);
    } catch (requestError) {
      onNotice(
        requestError instanceof Error
          ? requestError.message
          : "변경하지 못했습니다.",
      );
    }
  }

  async function handleDelete() {
    if (!deletingSkill) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteSkill(deletingSkill.id);
      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(deletingSkill.id);
        return next;
      });
      setDeletingSkill(null);
      onNotice("Skill을 삭제했습니다.");
      await loadSkills(appliedQuery);
    } catch (requestError) {
      onNotice(
        requestError instanceof Error
          ? requestError.message
          : "삭제하지 못했습니다.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleBulkDelete() {
    setIsDeleting(true);

    try {
      const result = await deleteSkills([...selectedIds]);
      setSelectedIds(new Set());
      setBulkDeleteOpen(false);
      onNotice(`${result.deletedCount}개의 Skill을 삭제했습니다.`);
      await loadSkills(appliedQuery);
    } catch (requestError) {
      onNotice(
        requestError instanceof Error
          ? requestError.message
          : "삭제하지 못했습니다.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleCopy(skill: Skill) {
    try {
      await navigator.clipboard.writeText(skill.content);
      setCopiedId(skill.id);
      onNotice("내용을 클립보드에 복사했습니다.");
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotice("클립보드에 복사하지 못했습니다.");
    }
  }

  function toggleSelection(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleSelectionMode() {
    setSelectionMode((current) => !current);
    setSelectedIds(new Set());
  }

  async function handleReorder(groupSkills: Skill[]) {
    const previousSkills = skills;
    const newPositions = new Map(
      groupSkills.map((skill, index) => [skill.id, index]),
    );
    const nextSkills = skills
      .map((skill) => ({
        ...skill,
        sortOrder: newPositions.get(skill.id) ?? skill.sortOrder,
      }))
      .sort((left, right) => {
        if (left.isFavorite !== right.isFavorite) {
          return left.isFavorite ? -1 : 1;
        }
        return left.sortOrder - right.sortOrder;
      });

    setSkills(nextSkills);

    try {
      await reorderSkills(groupSkills.map((skill) => skill.id));
    } catch (requestError) {
      setSkills(previousSkills);
      onNotice(
        requestError instanceof Error
          ? requestError.message
          : "순서를 저장하지 못했습니다.",
      );
    }
  }

  const dragDisabled = selectionMode || Boolean(appliedQuery);

  return (
    <div className="tab-panel" role="tabpanel" aria-label="Skills">
      <SkillHeading
        onCreateSkill={() => {
          setEditingSkill(null);
          setFormOpen(true);
        }}
      />

      <SkillToolbar
        draftQuery={draftQuery}
        onDraftQueryChange={setDraftQuery}
        onSearch={handleSearch}
        onClearSearch={clearSearch}
        selectionMode={selectionMode}
        onToggleSelectionMode={toggleSelectionMode}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {isLoading ? (
        <div className="state-panel">
          <span className="loader" /> 목록을 불러오는 중...
        </div>
      ) : error ? (
        <div className="state-panel error-state">
          <p>{error}</p>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => loadSkills(appliedQuery)}
          >
            다시 시도
          </button>
        </div>
      ) : skills.length === 0 ? (
        <div className="state-panel empty-state">
          <span className="empty-icon">
            <BookOpen size={25} />
          </span>
          <h3>{appliedQuery ? "검색 결과가 없습니다" : "첫 Skill을 만들어 보세요"}</h3>
          <p>
            {appliedQuery
              ? "다른 검색어를 입력해 보세요."
              : "반복해서 사용하는 AI 명령을 저장할 수 있습니다."}
          </p>
        </div>
      ) : (
        <div className="skills-list">
          {favoriteSkills.length > 0 ? (
            <SkillGroup
              title="즐겨찾기"
              skills={favoriteSkills}
              viewMode={viewMode}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              copiedId={copiedId}
              dragDisabled={dragDisabled}
              onReorder={handleReorder}
              onSelect={toggleSelection}
              onCopy={handleCopy}
              onToggleFavorite={handleToggleFavorite}
              onEdit={(skill) => {
                setEditingSkill(skill);
                setFormOpen(true);
              }}
              onDelete={setDeletingSkill}
              headerAction={
                selectionMode ? (
                  <button
                    className="button button-danger group-delete-button"
                    type="button"
                    disabled={selectedIds.size === 0}
                    onClick={() => setBulkDeleteOpen(true)}
                  >
                    <Trash2 size={16} /> 선택 삭제 ({selectedIds.size})
                  </button>
                ) : undefined
              }
            />
          ) : null}
          {regularSkills.length > 0 ? (
            <SkillGroup
              title={favoriteSkills.length > 0 ? "모든 Skill" : "Skill 목록"}
              skills={regularSkills}
              viewMode={viewMode}
              selectionMode={selectionMode}
              selectedIds={selectedIds}
              copiedId={copiedId}
              dragDisabled={dragDisabled}
              onReorder={handleReorder}
              onSelect={toggleSelection}
              onCopy={handleCopy}
              onToggleFavorite={handleToggleFavorite}
              onEdit={(skill) => {
                setEditingSkill(skill);
                setFormOpen(true);
              }}
              onDelete={setDeletingSkill}
              headerAction={
                selectionMode && favoriteSkills.length === 0 ? (
                  <button
                    className="button button-danger group-delete-button"
                    type="button"
                    disabled={selectedIds.size === 0}
                    onClick={() => setBulkDeleteOpen(true)}
                  >
                    <Trash2 size={16} /> 선택 삭제 ({selectedIds.size})
                  </button>
                ) : undefined
              }
            />
          ) : null}
        </div>
      )}

      <SkillFormDialog
        open={formOpen}
        skill={editingSkill}
        onOpenChange={setFormOpen}
        onSubmit={handleSave}
      />
      <SkillDeleteDialogs
        deletingSkill={deletingSkill}
        onCloseDeletingSkill={() => setDeletingSkill(null)}
        onConfirmDeleteSkill={handleDelete}
        bulkDeleteOpen={bulkDeleteOpen}
        onOpenChangeBulkDelete={setBulkDeleteOpen}
        selectedCount={selectedIds.size}
        onConfirmBulkDelete={handleBulkDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}

