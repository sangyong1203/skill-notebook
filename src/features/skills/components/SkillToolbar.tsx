import type { FormEvent } from "react";
import { CheckSquare, Grid2X2, List, Search, X } from "lucide-react";
import type { ViewMode } from "../types";

interface SkillToolbarProps {
  draftQuery: string;
  onDraftQueryChange: (query: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  onClearSearch: () => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export function SkillToolbar({
  draftQuery,
  onDraftQueryChange,
  onSearch,
  onClearSearch,
  selectionMode,
  onToggleSelectionMode,
  viewMode,
  onViewModeChange,
}: SkillToolbarProps) {
  return (
    <section className="toolbar" aria-label="Skill 목록 도구">
      <form className="search-form" onSubmit={onSearch}>
        <Search size={18} aria-hidden="true" />
        <input
          aria-label="Skill 검색"
          value={draftQuery}
          onChange={(event) => onDraftQueryChange(event.target.value)}
          placeholder="제목 또는 내용 검색 후 Enter"
          maxLength={200}
        />
        {draftQuery ? (
          <button
            className="search-clear"
            type="button"
            aria-label="검색어 지우기"
            onClick={onClearSearch}
          >
            <X size={16} />
          </button>
        ) : null}
      </form>
      <div className="toolbar-actions">
        <button
          className={`button ${selectionMode ? "button-active" : "button-secondary"}`}
          type="button"
          onClick={onToggleSelectionMode}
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
            onClick={() => onViewModeChange("card")}
          >
            <Grid2X2 size={17} />
          </button>
          <button
            className={viewMode === "table" ? "is-active" : ""}
            type="button"
            aria-label="테이블 보기"
            title="테이블 보기"
            onClick={() => onViewModeChange("table")}
          >
            <List size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

