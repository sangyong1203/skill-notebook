import { useEffect, useState } from "react";
import { AppHeader } from "../../components/layout/AppHeader";
import { NavigationTabs, type TabType } from "../../components/layout/NavigationTabs";
import { Toast } from "../../components/Toast";
import { logout } from "../auth/api";
import { ProcessesPanel } from "../processes/ProcessesPanel";
import { SkillsPanel } from "./SkillsPanel";
import type { ViewMode } from "./types";

interface SkillsPageProps {
  onLogout: () => void;
}

export function SkillsPage({ onLogout }: SkillsPageProps) {
  const [activeTab, setActiveTab] = useState<TabType>("skills");
  const [skillViewMode, setSkillViewMode] = useState<ViewMode>("card");
  const [processViewMode, setProcessViewMode] = useState<ViewMode>("table");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      onLogout();
    }
  }

  const currentViewMode = activeTab === "skills" ? skillViewMode : processViewMode;

  return (
    <div className={`app-shell view-${currentViewMode}`}>
      <AppHeader onLogout={handleLogout} />

      <main className="main-content">
        <NavigationTabs activeTab={activeTab} onChangeTab={setActiveTab} />

        <div hidden={activeTab !== "skills"}>
          <SkillsPanel
            onNotice={setToast}
            onViewModeChange={setSkillViewMode}
            onUnauthorized={onLogout}
          />
        </div>

        <div hidden={activeTab !== "processes"}>
          <ProcessesPanel
            onNotice={setToast}
            onViewModeChange={setProcessViewMode}
          />
        </div>
      </main>

      <Toast message={toast} />
    </div>
  );
}
