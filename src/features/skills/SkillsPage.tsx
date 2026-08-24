import { useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  CheckSquare,
  Grid2X2,
  List,
  LogOut,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { ApiError } from "../../lib/api";
import { logout } from "../auth/api";
import { ProcessesPanel } from "../processes/ProcessesPanel";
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
import type { Skill, SkillInput, ViewMode } from "./types";

const VIEW_MODE_KEY = "skill-notebook:view-mode";

function getInitialViewMode(): ViewMode {
  const storedMode = window.localStorage.getItem(VIEW_MODE_KEY);

  if (storedMode === "card" || storedMode === "table") {
    return storedMode;
  }

  return window.matchMedia("(max-width: 800px)").matches ? "card" : "table";
}

interface SkillsPageProps {
  onLogout: () => void;
}

export function SkillsPage({ onLogout }: SkillsPageProps) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [activeTab, setActiveTab] = useState<"skills" | "processes">("skills");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [draftQuery, setDraftQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [processViewMode, setProcessViewMode] = useState<ViewMode>("table");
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
  }, [viewMode]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function loadSkills(query: string) {
    setIsLoading(true);
    setError("");

    try {
      setSkills(await getSkills(query));
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onLogout();
        return;
      }

      setError(requestError instanceof Error ? requestError.message : "목록을 불러오지 못했습니다.");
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
      setToast("Skill을 수정했습니다.");
    } else {
      await createSkill(input);
      setToast("새 Skill을 추가했습니다.");
    }

    await loadSkills(appliedQuery);
  }

  async function handleToggleFavorite(skill: Skill) {
    try {
      await updateSkill(skill.id, { isFavorite: !skill.isFavorite });
      setToast(skill.isFavorite ? "즐겨찾기를 해제했습니다." : "즐겨찾기에 추가했습니다.");
      await loadSkills(appliedQuery);
    } catch (requestError) {
      setToast(requestError instanceof Error ? requestError.message : "변경하지 못했습니다.");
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
      setToast("Skill을 삭제했습니다.");
      await loadSkills(appliedQuery);
    } catch (requestError) {
      setToast(requestError instanceof Error ? requestError.message : "삭제하지 못했습니다.");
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
      setToast(`${result.deletedCount}개의 Skill을 삭제했습니다.`);
      await loadSkills(appliedQuery);
    } catch (requestError) {
      setToast(requestError instanceof Error ? requestError.message : "삭제하지 못했습니다.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleCopy(skill: Skill) {
    try {
      await navigator.clipboard.writeText(skill.content);
      setCopiedId(skill.id);
      setToast("내용을 클립보드에 복사했습니다.");
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setToast("클립보드에 복사하지 못했습니다.");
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
    const newPositions = new Map(groupSkills.map((skill, index) => [skill.id, index]));
    const nextSkills = skills
      .map((skill) => ({ ...skill, sortOrder: newPositions.get(skill.id) ?? skill.sortOrder }))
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
      setToast(requestError instanceof Error ? requestError.message : "순서를 저장하지 못했습니다.");
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      onLogout();
    }
  }

  const dragDisabled = selectionMode || Boolean(appliedQuery);

  return (
    <div className={`app-shell view-${activeTab === "skills" ? viewMode : processViewMode}`}>
      <header className="app-header">
        <div className="brand">
          <span className="brand-icon"><BookOpen size={21} /></span>
          <div>
            <h1>Skill Notebook</h1>
            <p>AI commands, ready when you are.</p>
          </div>
        </div>
        <button className="button button-ghost" type="button" onClick={handleLogout}>
          <LogOut size={17} />
          <span className="desktop-label">로그아웃</span>
        </button>
      </header>

      <main className="main-content">
        <nav className="primary-tabs" aria-label="Notebook 메뉴">
          <button
            className={activeTab === "skills" ? "is-active" : ""}
            type="button"
            aria-current={activeTab === "skills" ? "page" : undefined}
            onClick={() => setActiveTab("skills")}
          >
            Skills
          </button>
          <button
            className={activeTab === "processes" ? "is-active" : ""}
            type="button"
            aria-current={activeTab === "processes" ? "page" : undefined}
            onClick={() => setActiveTab("processes")}
          >
            프로세스
          </button>
        </nav>

        <div
          className="tab-panel"
          role="tabpanel"
          aria-label="Skills"
          hidden={activeTab !== "skills"}
        >
        <section className="page-heading">
          <div>
            <h2>나의 Skill</h2>
            <p>자주 쓰는 명령을 저장하고 필요한 순간 바로 복사하세요.</p>
          </div>
          <button
            className="button button-primary add-button"
            type="button"
            onClick={() => {
              setEditingSkill(null);
              setFormOpen(true);
            }}
          >
            <Plus size={18} /> 새 Skill
          </button>
        </section>

        <section className="toolbar" aria-label="Skill 목록 도구">
          <form className="search-form" onSubmit={handleSearch}>
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="Skill 검색"
              value={draftQuery}
              onChange={(event) => setDraftQuery(event.target.value)}
              placeholder="제목 또는 내용 검색 후 Enter"
              maxLength={200}
            />
            {draftQuery ? (
              <button className="search-clear" type="button" aria-label="검색어 지우기" onClick={clearSearch}>
                <X size={16} />
              </button>
            ) : null}
          </form>
          <div className="toolbar-actions">
            <button
              className={`button ${selectionMode ? "button-active" : "button-secondary"}`}
              type="button"
              onClick={toggleSelectionMode}
            >
              <CheckSquare size={17} />
              <span className="desktop-label">{selectionMode ? "선택 종료" : "다중 선택"}</span>
            </button>
            <div className="view-toggle" aria-label="보기 모드">
              <button
                className={viewMode === "card" ? "is-active" : ""}
                type="button"
                aria-label="카드 보기"
                title="카드 보기"
                onClick={() => setViewMode("card")}
              ><Grid2X2 size={17} /></button>
              <button
                className={viewMode === "table" ? "is-active" : ""}
                type="button"
                aria-label="테이블 보기"
                title="테이블 보기"
                onClick={() => setViewMode("table")}
              ><List size={18} /></button>
            </div>
          </div>
        </section>

        {isLoading ? (
          <div className="state-panel"><span className="loader" /> 목록을 불러오는 중...</div>
        ) : error ? (
          <div className="state-panel error-state">
            <p>{error}</p>
            <button className="button button-secondary" type="button" onClick={() => loadSkills(appliedQuery)}>다시 시도</button>
          </div>
        ) : skills.length === 0 ? (
          <div className="state-panel empty-state">
            <span className="empty-icon"><BookOpen size={25} /></span>
            <h3>{appliedQuery ? "검색 결과가 없습니다" : "첫 Skill을 만들어 보세요"}</h3>
            <p>{appliedQuery ? "다른 검색어를 입력해 보세요." : "반복해서 사용하는 AI 명령을 저장할 수 있습니다."}</p>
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
                onEdit={(skill) => { setEditingSkill(skill); setFormOpen(true); }}
                onDelete={setDeletingSkill}
                headerAction={selectionMode ? (
                  <button className="button button-danger group-delete-button" type="button" disabled={selectedIds.size === 0} onClick={() => setBulkDeleteOpen(true)}>
                    <Trash2 size={16} /> 선택 삭제 ({selectedIds.size})
                  </button>
                ) : undefined}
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
                onEdit={(skill) => { setEditingSkill(skill); setFormOpen(true); }}
                onDelete={setDeletingSkill}
                headerAction={selectionMode && favoriteSkills.length === 0 ? (
                  <button className="button button-danger group-delete-button" type="button" disabled={selectedIds.size === 0} onClick={() => setBulkDeleteOpen(true)}>
                    <Trash2 size={16} /> 선택 삭제 ({selectedIds.size})
                  </button>
                ) : undefined}
              />
            ) : null}
          </div>
        )}
        </div>
        <div hidden={activeTab !== "processes"}>
          <ProcessesPanel onNotice={setToast} onViewModeChange={setProcessViewMode} />
        </div>
      </main>

      <SkillFormDialog
        open={formOpen}
        skill={editingSkill}
        onOpenChange={setFormOpen}
        onSubmit={handleSave}
      />
      <ConfirmDialog
        open={Boolean(deletingSkill)}
        onOpenChange={(open) => { if (!open) setDeletingSkill(null); }}
        title="Skill을 삭제할까요?"
        description={`“${deletingSkill?.title ?? ""}”을 삭제하면 복구할 수 없습니다.`}
        onConfirm={handleDelete}
        isPending={isDeleting}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`${selectedIds.size}개의 Skill을 삭제할까요?`}
        description="선택한 Skill은 삭제 후 복구할 수 없습니다. 저장된 프로세스 내용에는 영향을 주지 않습니다."
        onConfirm={handleBulkDelete}
        isPending={isDeleting}
      />
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}
