import { BookOpen, LogOut } from "lucide-react";

interface AppHeaderProps {
  onLogout: () => void;
}

export function AppHeader({ onLogout }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-icon">
          <BookOpen size={21} />
        </span>
        <div>
          <h1>Skill Notebook</h1>
          <p>AI commands, ready when you are.</p>
        </div>
      </div>
      <button className="button button-ghost" type="button" onClick={onLogout}>
        <LogOut size={17} />
        <span className="desktop-label">로그아웃</span>
      </button>
    </header>
  );
}

