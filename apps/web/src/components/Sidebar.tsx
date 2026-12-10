import {
  Archive,
  BookOpen,
  Download,
  Heart,
  LogOut,
  Plus,
  Sparkles,
} from "lucide-react";
import type { DictionaryStats, SessionUser, WordStatus } from "@lml/contracts";

interface SidebarProps {
  user: SessionUser;
  stats?: DictionaryStats | undefined;
  activeStatus?: WordStatus | undefined;
  favoritesOnly: boolean;
  onStatus(status?: WordStatus): void;
  onFavorites(): void;
  onAdd(): void;
  onExport(): void;
  onLogout(): void;
}

export function Sidebar({
  user,
  stats,
  activeStatus,
  favoritesOnly,
  onStatus,
  onFavorites,
  onAdd,
  onExport,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand__mark">
          <BookOpen aria-hidden="true" />
        </span>
        <span className="brand__text">
          LML <small>lexicon</small>
        </span>
      </div>

      <button
        className="button button--primary button--wide sidebar__add"
        onClick={onAdd}
      >
        <Plus size={17} /> Add a word <kbd>N</kbd>
      </button>

      <nav className="sidebar-nav" aria-label="Dictionary filters">
        <p className="nav-label">Library</p>
        <button
          className={!activeStatus && !favoritesOnly ? "is-active" : ""}
          onClick={() => onStatus(undefined)}
        >
          <Archive size={17} /> All words <span>{stats?.total ?? "—"}</span>
        </button>
        <button
          className={favoritesOnly ? "is-active" : ""}
          onClick={onFavorites}
        >
          <Heart size={17} /> Favorites <span>{stats?.favorites ?? "—"}</span>
        </button>

        <p className="nav-label">Knowledge</p>
        <button
          className={activeStatus === "new" ? "is-active" : ""}
          onClick={() => onStatus("new")}
        >
          <span className="status-dot status-dot--new" /> New{" "}
          <span>{stats?.new ?? "—"}</span>
        </button>
        <button
          className={activeStatus === "learning" ? "is-active" : ""}
          onClick={() => onStatus("learning")}
        >
          <span className="status-dot status-dot--learning" /> Learning
          <span>{stats?.learning ?? "—"}</span>
        </button>
        <button
          className={activeStatus === "known" ? "is-active" : ""}
          onClick={() => onStatus("known")}
        >
          <span className="status-dot status-dot--known" /> Known{" "}
          <span>{stats?.known ?? "—"}</span>
        </button>
      </nav>

      <div className="sidebar__bottom">
        <button
          className="sidebar-action"
          onClick={onExport}
          title="Download all words, translations, contexts and learning states as a JSON file"
        >
          <Download size={16} /> Download data (.json)
        </button>
        <div className="profile">
          <span className="profile__avatar">
            {user.displayName.slice(0, 1).toUpperCase()}
          </span>
          <span className="profile__copy">
            <strong>{user.displayName}</strong>
            <small>{user.email}</small>
          </span>
          <button
            className="icon-button"
            onClick={onLogout}
            aria-label="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
        <p className="sidebar__version">
          <Sparkles size={12} /> LML 2.0 · living vocabulary
        </p>
      </div>
    </aside>
  );
}
