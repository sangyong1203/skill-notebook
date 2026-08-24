import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, CheckSquare, Grid2X2, List, Plus, Search, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import {
  createProcess,
  deleteProcess,
  deleteProcesses,
  getProcesses,
  reorderProcesses,
  updateProcess,
} from "./api";
import { ProcessBuilderDialog } from "./components/ProcessBuilderDialog";
import { ProcessGroup } from "./components/ProcessGroup";
import type { ViewMode } from "../skills/types";
import type { ProcessInput, SavedProcess } from "./types";

const PROCESS_VIEW_MODE_KEY = "skill-notebook:process-view-mode";

function getInitialViewMode(): ViewMode {
  const storedMode = window.localStorage.getItem(PROCESS_VIEW_MODE_KEY);
  return storedMode === "card" || storedMode === "table" ? storedMode : "table";
}

interface ProcessesPanelProps {
  onNotice: (message: string) => void;
  onViewModeChange: (viewMode: ViewMode) => void;
}

export function ProcessesPanel({ onNotice, onViewModeChange }: ProcessesPanelProps) {
  const [processes, setProcesses] = useState<SavedProcess[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [draftQuery, setDraftQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingProcess, setEditingProcess] = useState<SavedProcess | null>(null);
  const [deletingProcess, setDeletingProcess] = useState<SavedProcess | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const favoriteProcesses = processes.filter((process) => process.isFavorite);
  const regularProcesses = processes.filter((process) => !process.isFavorite);

  useEffect(() => {
    void loadProcesses("");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(PROCESS_VIEW_MODE_KEY, viewMode);
    onViewModeChange(viewMode);
  }, [viewMode, onViewModeChange]);

  async function loadProcesses(query: string) {
    setIsLoading(true);
    setError("");

    try {
      setProcesses(await getProcesses(query));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "프로세스 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = draftQuery.trim();
    setAppliedQuery(query);
    setSelectedIds(new Set());
    void loadProcesses(query);
  }

  function clearSearch() {
    setDraftQuery("");
    setAppliedQuery("");
    setSelectedIds(new Set());
    void loadProcesses("");
  }

  async function handleSave(input: ProcessInput, processId?: number) {
    if (processId) {
      await updateProcess(processId, input);
      onNotice("프로세스를 수정했습니다.");
    } else {
      await createProcess(input);
      onNotice("프로세스를 저장했습니다.");
    }

    await loadProcesses(appliedQuery);
  }

  async function handleCopy(process: SavedProcess) {
    try {
      await navigator.clipboard.writeText(process.content);
      setCopiedId(process.id);
      onNotice("프로세스 내용을 복사했습니다.");
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      onNotice("클립보드에 복사하지 못했습니다.");
    }
  }

  async function handleToggleFavorite(process: SavedProcess) {
    try {
      await updateProcess(process.id, { isFavorite: !process.isFavorite });
      onNotice(process.isFavorite ? "즐겨찾기를 해제했습니다." : "즐겨찾기에 추가했습니다.");
      await loadProcesses(appliedQuery);
    } catch (requestError) {
      onNotice(requestError instanceof Error ? requestError.message : "변경하지 못했습니다.");
    }
  }

  function toggleSelection(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectionMode() {
    setSelectionMode((current) => !current);
    setSelectedIds(new Set());
  }

  async function handleSingleDelete() {
    if (!deletingProcess) return;
    setIsDeleting(true);

    try {
      await deleteProcess(deletingProcess.id);
      setDeletingProcess(null);
      onNotice("프로세스를 삭제했습니다.");
      await loadProcesses(appliedQuery);
    } catch (requestError) {
      onNotice(requestError instanceof Error ? requestError.message : "삭제하지 못했습니다.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleBulkDelete() {
    setIsDeleting(true);

    try {
      const result = await deleteProcesses([...selectedIds]);
      setSelectedIds(new Set());
      setBulkDeleteOpen(false);
      onNotice(`${result.deletedCount}개의 프로세스를 삭제했습니다.`);
      await loadProcesses(appliedQuery);
    } catch (requestError) {
      onNotice(requestError instanceof Error ? requestError.message : "삭제하지 못했습니다.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleReorder(groupProcesses: SavedProcess[]) {
    const previousProcesses = processes;
    const positions = new Map(groupProcesses.map((process, index) => [process.id, index]));
    setProcesses(
      processes
        .map((process) => ({ ...process, sortOrder: positions.get(process.id) ?? process.sortOrder }))
        .sort((left, right) => left.isFavorite === right.isFavorite ? left.sortOrder - right.sortOrder : left.isFavorite ? -1 : 1),
    );

    try {
      await reorderProcesses(groupProcesses.map((process) => process.id));
    } catch (requestError) {
      setProcesses(previousProcesses);
      onNotice(requestError instanceof Error ? requestError.message : "순서를 저장하지 못했습니다.");
    }
  }

  const dragDisabled = selectionMode || Boolean(appliedQuery);

  return (
    <div className="tab-panel" role="tabpanel" aria-label="프로세스">
      <section className="page-heading">
        <div><h2>나의 프로세스</h2><p>여러 Skill을 조합해 완성된 AI 명령 흐름을 저장하세요.</p></div>
        <button className="button button-primary add-button" type="button" onClick={() => { setEditingProcess(null); setBuilderOpen(true); }}><Plus size={18} /> 프로세스 생성</button>
      </section>

      <section className="toolbar" aria-label="프로세스 목록 도구">
        <form className="search-form" onSubmit={handleSearch}>
          <Search size={18} /><input aria-label="프로세스 검색" value={draftQuery} onChange={(event) => setDraftQuery(event.target.value)} placeholder="제목 또는 결과 검색 후 Enter" maxLength={200} />
          {draftQuery ? <button className="search-clear" type="button" aria-label="검색어 지우기" onClick={clearSearch}><X size={16} /></button> : null}
        </form>
        <div className="toolbar-actions">
          <button className={`button ${selectionMode ? "button-active" : "button-secondary"}`} type="button" onClick={toggleSelectionMode}><CheckSquare size={17} /><span className="desktop-label">{selectionMode ? "선택 종료" : "다중 선택"}</span></button>
          <div className="view-toggle" aria-label="프로세스 보기 모드">
            <button className={viewMode === "card" ? "is-active" : ""} type="button" aria-label="카드 보기" onClick={() => setViewMode("card")}><Grid2X2 size={17} /></button>
            <button className={viewMode === "table" ? "is-active" : ""} type="button" aria-label="테이블 보기" onClick={() => setViewMode("table")}><List size={18} /></button>
          </div>
        </div>
      </section>

      {appliedQuery ? <div className="search-status"><span>“{appliedQuery}” 검색 결과 {processes.length}개</span><button className="text-button" type="button" onClick={clearSearch}>검색 해제</button></div> : null}

      {isLoading ? <div className="state-panel"><span className="loader" /> 목록을 불러오는 중...</div> : error ? <div className="state-panel error-state"><p>{error}</p><button className="button button-secondary" type="button" onClick={() => loadProcesses(appliedQuery)}>다시 시도</button></div> : processes.length === 0 ? (
        <div className="state-panel empty-state"><span className="empty-icon"><BookOpen size={25} /></span><h3>{appliedQuery ? "검색 결과가 없습니다" : "첫 프로세스를 만들어 보세요"}</h3><p>{appliedQuery ? "다른 검색어를 입력해 보세요." : "Skill을 원하는 순서로 조합해 저장할 수 있습니다."}</p></div>
      ) : (
        <div className="skills-list">
          {favoriteProcesses.length > 0 ? <ProcessGroup title="즐겨찾기" processes={favoriteProcesses} viewMode={viewMode} selectionMode={selectionMode} selectedIds={selectedIds} copiedId={copiedId} dragDisabled={dragDisabled} onReorder={handleReorder} onSelect={toggleSelection} onCopy={handleCopy} onToggleFavorite={handleToggleFavorite} onEdit={(process) => { setEditingProcess(process); setBuilderOpen(true); }} onDelete={setDeletingProcess} headerAction={selectionMode ? <button className="button button-danger group-delete-button" type="button" disabled={selectedIds.size === 0} onClick={() => setBulkDeleteOpen(true)}><Trash2 size={16} /> 선택 삭제 ({selectedIds.size})</button> : undefined} /> : null}
          {regularProcesses.length > 0 ? <ProcessGroup title={favoriteProcesses.length > 0 ? "모든 프로세스" : "프로세스 목록"} processes={regularProcesses} viewMode={viewMode} selectionMode={selectionMode} selectedIds={selectedIds} copiedId={copiedId} dragDisabled={dragDisabled} onReorder={handleReorder} onSelect={toggleSelection} onCopy={handleCopy} onToggleFavorite={handleToggleFavorite} onEdit={(process) => { setEditingProcess(process); setBuilderOpen(true); }} onDelete={setDeletingProcess} headerAction={selectionMode && favoriteProcesses.length === 0 ? <button className="button button-danger group-delete-button" type="button" disabled={selectedIds.size === 0} onClick={() => setBulkDeleteOpen(true)}><Trash2 size={16} /> 선택 삭제 ({selectedIds.size})</button> : undefined} /> : null}
        </div>
      )}

      <ProcessBuilderDialog open={builderOpen} editingProcess={editingProcess} onOpenChange={setBuilderOpen} onSave={handleSave} onNotice={onNotice} />
      <ConfirmDialog open={Boolean(deletingProcess)} onOpenChange={(open) => { if (!open) setDeletingProcess(null); }} title="프로세스를 삭제할까요?" description={`“${deletingProcess?.title ?? ""}”을 삭제하면 복구할 수 없습니다.`} onConfirm={handleSingleDelete} isPending={isDeleting} />
      <ConfirmDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen} title={`${selectedIds.size}개의 프로세스를 삭제할까요?`} description="선택한 프로세스는 삭제 후 복구할 수 없습니다." onConfirm={handleBulkDelete} isPending={isDeleting} />
    </div>
  );
}
