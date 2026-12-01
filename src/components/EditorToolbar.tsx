import React from 'react';
import { Note, Notebook, EditorMode } from '../types';
import {
  FileText,
  Code2,
  Download,
  Save,
  Check,
  ExternalLink,
  History,
  Trash2,
  ChevronLeft,
  PanelLeft,
  Github,
} from 'lucide-react';
import { GitHubUser } from '../types';

interface EditorToolbarProps {
  note: Note;
  notebook?: Notebook;
  mode: EditorMode;
  onToggleMode: (mode: EditorMode) => void;
  onCommit: () => void;
  onOpenExportModal: () => void;
  onOpenCommitHistory: () => void;
  onDeleteNote: () => void;
  isSaving: boolean;
  onBackToNotes?: () => void;
  onToggleSidebar?: () => void;
  isSidebarVisible?: boolean;
  currentUser?: GitHubUser | null;
  onOpenAuthModal?: () => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  note,
  notebook,
  mode,
  onToggleMode,
  onCommit,
  onOpenExportModal,
  onOpenCommitHistory,
  onDeleteNote,
  isSaving,
  onBackToNotes,
  onToggleSidebar,
  isSidebarVisible,
  currentUser,
  onOpenAuthModal,
}) => {
  return (
    <header className="app-toolbar flex-none px-3 sm:px-6 py-2.5 border-b border-apple-borderLight dark:border-apple-borderDark bg-white/80 dark:bg-apple-sidebarDark/80 backdrop-blur-md flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2 md:gap-x-4 select-none">
      <div className="flex items-center justify-between gap-2 min-w-0">
        {/* Mobile account shortcut: keep it in a dedicated top row for easy reach. */}
        {onOpenAuthModal && (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="md:hidden inline-flex items-center justify-center gap-1.5 min-h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 text-xs font-semibold shadow-sm"
            title={currentUser && !currentUser.isDemo ? `Connected as ${currentUser.login}` : 'Connect GitHub'}
            aria-label={currentUser && !currentUser.isDemo ? `GitHub connected as ${currentUser.login}` : 'Sign in with GitHub'}
          >
            <Github className="w-4 h-4" />
            <span>{currentUser && !currentUser.isDemo ? 'Account' : 'Sign in'}</span>
          </button>
        )}

        {/* Left: Back button, Sidebar toggle, Breadcrumbs */}
        <div className="flex items-center gap-1.5 min-w-0">
        {/* Mobile Back Button to Notes List */}
        {onBackToNotes && (
          <button
            type="button"
            onClick={onBackToNotes}
            className="md:hidden p-1 -ml-1 text-amber-600 dark:text-amber-400 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-lg flex items-center gap-0.5 text-xs font-semibold"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Notes</span>
          </button>
        )}

        {/* Desktop Sidebar Toggle Button */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden md:flex p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition"
            title={isSidebarVisible ? 'Collapse Sidebar' : 'Show Sidebar'}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-1.5 text-xs text-neutral-400 font-medium truncate">
          <span className="text-neutral-600 dark:text-neutral-300 truncate max-w-[80px] sm:max-w-[140px]">
            {notebook?.name || 'Notebook'}
          </span>
          <span>/</span>
          <span className="font-mono text-neutral-800 dark:text-neutral-200 truncate max-w-[90px] sm:max-w-[160px]">
            {note.path}
          </span>
        </div>
        </div>
      </div>

      {/* Middle: Segmented Toggle Switch (Rich Text <-> Markdown). Wraps to its own row when the editor is narrow. */}
      <div className="flex flex-wrap items-center justify-between gap-2 md:ml-auto">
      <div className="segmented-control flex items-center bg-neutral-200/70 dark:bg-neutral-800/80 p-0.5 rounded-lg border border-neutral-300/40 dark:border-neutral-700/50 shadow-inner flex-none">
        <button
          type="button"
          onClick={() => onToggleMode('richtext')}
          className={`flex items-center gap-1 px-2 sm:px-3 py-1 text-xs font-semibold rounded-md transition-all ${
            mode === 'richtext'
              ? 'bg-white dark:bg-neutral-700 text-amber-700 dark:text-amber-300 shadow-sm'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
          }`}
          title="Rich Text (WYSIWYG)"
        >
          <FileText className="w-3.5 h-3.5" />
          <span className="hidden sm:inline md:hidden xl:inline">Rich Text</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleMode('markdown')}
          className={`flex items-center gap-1 px-2 sm:px-3 py-1 text-xs font-semibold rounded-md transition-all ${
            mode === 'markdown'
              ? 'bg-white dark:bg-neutral-700 text-amber-700 dark:text-amber-300 shadow-sm'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
          }`}
          title="Raw Markdown Editor"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline md:hidden xl:inline">Markdown</span>
        </button>
      </div>

      {/* Right: Actions (Git Commit, Export, History) */}
      <div className="flex flex-wrap items-center gap-1 sm:gap-2">
        {onOpenAuthModal && (
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="hidden md:flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition"
            title={currentUser && !currentUser.isDemo ? `Connected as ${currentUser.login}` : 'Connect GitHub'}
            aria-label={currentUser && !currentUser.isDemo ? `GitHub connected as ${currentUser.login}` : 'Sign in with GitHub'}
          >
            <Github className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{currentUser && !currentUser.isDemo ? 'GitHub' : 'Sign in'}</span>
          </button>
        )}

        {/* Git Sync / Commit Status Button */}
        {note.isDirty ? (
          <button
            type="button"
            onClick={onCommit}
            disabled={isSaving}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition disabled:opacity-50"
            title="Commit changes to Git"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Commit'}</span>
          </button>
        ) : (
          <div
            className="hidden lg:flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono px-2 py-1"
            title={`Git commit SHA: ${note.lastCommitSha || note.sha}`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Synced</span>
          </div>
        )}

        {/* Export Button (opens the Markdown / Word / PDF dialog) */}
        <button
          type="button"
          onClick={onOpenExportModal}
          className="flex items-center gap-1 px-2 sm:px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition"
          title="Export note (Markdown, Word, PDF)"
          aria-label="Export note"
        >
          <Download className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {/* View Git History */}
        <button
          type="button"
          onClick={onOpenCommitHistory}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          title="View Git Commit History"
        >
          <History className="w-4 h-4" />
        </button>

        {/* View on GitHub */}
        {notebook?.htmlUrl && (
          <a
            href={`${notebook.htmlUrl}/blob/${notebook.defaultBranch}/${note.path}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="Open markdown file on GitHub"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}

        {/* Delete note */}
        <button
          type="button"
          onClick={() => {
            if (
              confirm(
                `Delete "${note.title}"? This will delete ${note.path} from the Git repository.`
              )
            ) {
              onDeleteNote();
            }
          }}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
          title="Delete Note"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      </div>
    </header>
  );
};
