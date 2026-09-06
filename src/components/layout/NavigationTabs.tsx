export type TabType = "skills" | "processes";

interface NavigationTabsProps {
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
}

export function NavigationTabs({ activeTab, onChangeTab }: NavigationTabsProps) {
  return (
    <nav className="primary-tabs" aria-label="Notebook 메뉴">
      <button
        className={activeTab === "skills" ? "is-active" : ""}
        type="button"
        aria-current={activeTab === "skills" ? "page" : undefined}
        onClick={() => onChangeTab("skills")}
      >
        Skills
      </button>
      <button
        className={activeTab === "processes" ? "is-active" : ""}
        type="button"
        aria-current={activeTab === "processes" ? "page" : undefined}
        onClick={() => onChangeTab("processes")}
      >
        프로세스
      </button>
    </nav>
  );
}

