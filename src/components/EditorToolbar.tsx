import React, { useEffect, useRef, useState } from 'react';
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
  PanelLeftClose,
  Github,
  ChevronDown,
  Link2,
  Lock,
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
  onToggleAllPanels?: () => void;
  arePanelsVisible?: boolean;
  activeBranch?: string;
  currentUser?: GitHubUser | null;
  onOpenAuthModal?: () => void;
}

const MENU_WIDTH_PX = 256; // matches w-64 on the menu

const encodePath = (value: string) => value.split('/').map(encodeURIComponent).join('/');

/** Link to this note's file on GitHub, on the branch the note lives on. */
export const getNoteGitHubUrl = (notebook: Notebook, note: Note, activeBranch?: string): string => {
  const branch = note.branch || activeBranch || notebook.defaultBranch;
  return `${notebook.htmlUrl}/blob/${encodePath(branch)}/${encodePath(note.path)}`;
};

interface GitHubLinkMenuProps {
  note: Note;
  notebook: Notebook;
  activeBranch?: string;
}

/** The GitHub button by the note's heading: open or copy the link to this file on GitHub. */
const GitHubLinkMenu: React.FC<GitHubLinkMenuProps> = ({ note, notebook, activeBranch }) => {
  const [isOpen, setIsOpen] = useState(false);
  // Open the menu toward whichever side has room, so the editor pane never clips it.
  const [alignLeft, setAlignLeft] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const menuRef = useRef<HTMLDivElement>(null);

  const url = getNoteGitHubUrl(notebook, note, activeBranch);
  // A note created here but not yet committed has no file on GitHub yet.
  const isOnGitHub = Boolean(note.sha) && note.sha !== 'initial';

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // A new note (or branch) means a new link: drop any "copied" message and close the menu.
  useEffect(() => {
    setCopyState('idle');
    setIsOpen(false);
  }, [url, isOnGitHub]);

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  const itemClass =
    'w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50 disabled:hover:bg-transparent';

  return (
    <div ref={menuRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => {
          if (!isOpen && menuRef.current) {
            const buttonRect = menuRef.current.getBoundingClientRect();
            const toolbar = menuRef.current.closest('header');
            const toolbarLeft = toolbar ? toolbar.getBoundingClientRect().left : 0;
            setAlignLeft(buttonRect.right - MENU_WIDTH_PX < toolbarLeft + 8);
          }
          setIsOpen((previous) => !previous);
        }}
        className="flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition"
        title="Open or copy this note's GitHub link"
        aria-label="GitHub link for this note"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Github className="w-3.5 h-3.5" />
        <span className="hidden lg:inline">{copyState === 'copied' ? 'Link copied' : 'GitHub'}</span>
        <ChevronDown className="w-3 h-3 text-neutral-400" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className={`absolute ${alignLeft ? 'left-0' : 'right-0'} mt-1 w-64 z-50 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg py-1`}
        >
          <a
            role="menuitem"
            href={isOnGitHub ? url : undefined}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!isOnGitHub}
            onClick={(event) => {
              if (!isOnGitHub) {
                event.preventDefault();
                return;
              }
              setIsOpen(false);
            }}
            className={`${itemClass} ${isOnGitHub ? '' : 'opacity-50 cursor-not-allowed'}`}
          >
            <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
            <span>Open file on GitHub</span>
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={handleCopy}
            disabled={!isOnGitHub}
            className={itemClass}
          >
            {copyState === 'copied' ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Link2 className="w-3.5 h-3.5 text-neutral-400" />
            )}
            <span>
              {copyState === 'copied' ? 'Link copied' : copyState === 'failed' ? 'Could not copy the link' : 'Copy GitHub link'}
            </span>
          </button>

          <div className="mt-1 px-3 pt-2 pb-1.5 border-t border-neutral-100 dark:border-neutral-800 text-[10px] text-neutral-400 leading-snug">
            {!isOnGitHub ? (
              <span>Commit this note first to get a GitHub link.</span>
            ) : notebook.isPrivate ? (
              <span className="flex items-start gap-1">
                <Lock className="w-2.5 h-2.5 mt-0.5 flex-none" />
                Private repo: only people with access to {notebook.fullName} can open this link.
              </span>
            ) : (
              <span className="font-mono break-all">{notebook.fullName} · {note.branch || activeBranch || notebook.defaultBranch}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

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
  onToggleAllPanels,
  arePanelsVisible,
  activeBranch,
  currentUser,
  onOpenAuthModal,
}) => {
  const isSignedInToGitHub = Boolean(
    currentUser && !currentUser.isDemo && (!currentUser.provider || currentUser.provider === 'github')
  );
  const showGitHubLink = Boolean(isSignedInToGitHub && notebook?.htmlUrl);

  // The header needs `relative z-20`: backdrop-blur makes it its own layer, and without a z-index
  // the editor area below it (which is `relative`) paints over the GitHub menu.
  return (
    <header className="app-toolbar relative z-20 flex-none px-3 sm:px-6 py-2.5 border-b border-apple-borderLight dark:border-apple-borderDark bg-white/80 dark:bg-apple-sidebarDark/80 backdrop-blur-md flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2 md:gap-x-4 select-none">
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

        {/* Desktop: fold or unfold both side panels (notebooks and notes list) */}
        {onToggleAllPanels && (
          <button
            type="button"
            onClick={onToggleAllPanels}
            className="hidden md:flex p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition"
            title={arePanelsVisible ? 'Hide sidebars (Ctrl/Cmd + \\)' : 'Show sidebars (Ctrl/Cmd + \\)'}
            aria-label={arePanelsVisible ? 'Hide sidebars' : 'Show sidebars'}
          >
            {arePanelsVisible ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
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
        {/* Signed in: open or copy this note's GitHub link. Demo mode: sign in. Account details live in the sidebar footer. */}
        {showGitHubLink && notebook ? (
          <GitHubLinkMenu note={note} notebook={notebook} activeBranch={activeBranch} />
        ) : (
          !isSignedInToGitHub && onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="hidden md:flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 transition"
              title="Connect GitHub to sync this notebook"
              aria-label="Sign in with GitHub"
            >
              <Github className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign in</span>
            </button>
          )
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
