import React, { useMemo, useState } from 'react';
import { Note, Notebook } from '../types';
import { extractSnippet } from '../services/markdown';
import { ImportMarkdownModal } from './ImportMarkdownModal';
import {
  NOTES_SORT_OPTIONS,
  NotesSort,
  UNTITLED_NOTE_TITLE,
  compareNotes,
  isNotesSort,
} from '../services/noteSort';
import { getStoredNotesSort, setStoredNotesSort } from '../services/storage';
import {
  PenSquare,
  Search,
  Trash2,
  GitCommit,
  FileText,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  PanelLeft,
  PanelLeftClose,
  Upload,
} from 'lucide-react';

interface NoteFolder {
  folders: Map<string, NoteFolder>;
  files: Note[];
}

interface NotesListProps {
  notes: Note[];
  activeNote: Note | null;
  activeNotebook: Notebook | null;
  onSelectNote: (note: Note) => void;
  onCreateNote: () => void;
  branches: string[];
  activeBranch: string;
  onSelectBranch: (branch: string) => void;
  onImportFiles: (files: File[], branch: string, folder: string) => Promise<void>;
  isImporting: boolean;
  onDeleteNote: (note: Note) => void;
  onBackToNotebooks?: () => void;
  onToggleSidebar?: () => void;
  isSidebarVisible?: boolean;
  onHideNotesList?: () => void;
}

export const NotesList: React.FC<NotesListProps> = ({
  notes,
  activeNote,
  activeNotebook,
  onSelectNote,
  onCreateNote,
  branches,
  activeBranch,
  onSelectBranch,
  onImportFiles,
  isImporting,
  onDeleteNote,
  onBackToNotebooks,
  onToggleSidebar,
  isSidebarVisible,
  onHideNotesList,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [sortOrder, setSortOrder] = useState<NotesSort>(getStoredNotesSort);
  const noteComparator = useMemo(() => compareNotes(sortOrder), [sortOrder]);

  const handleSortChange = (value: string) => {
    if (!isNotesSort(value)) return;
    setSortOrder(value);
    setStoredNotesSort(value);
  };

  const filteredNotes = notes.filter((n) => {
    const q = searchQuery.toLowerCase();
    return (
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      n.path.toLowerCase().includes(q)
    );
  });

  const rootFolder: NoteFolder = { folders: new Map(), files: [] };
  filteredNotes.forEach((note) => {
    const segments = note.path.split('/').filter(Boolean);
    const filename = segments.pop();
    if (!filename) return;
    let folder = rootFolder;
    segments.forEach((segment) => {
      if (!folder.folders.has(segment)) {
        folder.folders.set(segment, { folders: new Map(), files: [] });
      }
      folder = folder.folders.get(segment)!;
    });
    folder.files.push(note);
  });

  const countFolderFiles = (folder: NoteFolder): number =>
    folder.files.length + Array.from(folder.folders.values()).reduce((count, child) => count + countFolderFiles(child), 0);

  const renderNote = (note: Note, depth: number) => {
    const isSelected = activeNote?.id === note.id;
    const snippet = extractSnippet(note.content, note.title);

    return (
      <div
        key={note.id}
        onClick={() => onSelectNote(note)}
        style={{ marginLeft: depth * 12 }}
        className={`group relative p-3 rounded-xl cursor-pointer transition border text-left ${
          isSelected
            ? 'bg-[#faecd1] dark:bg-[#342711] border-amber-300 dark:border-amber-700/60 shadow-sm'
            : 'bg-white/60 dark:bg-neutral-900/40 border-neutral-200/50 dark:border-neutral-800/40 hover:bg-white dark:hover:bg-neutral-900'
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className={`text-xs font-semibold truncate ${isSelected ? 'text-amber-950 dark:text-amber-100' : 'text-neutral-900 dark:text-white'}`}>
            {note.title || UNTITLED_NOTE_TITLE}
          </h3>
          <span className="text-[10px] text-neutral-400 flex-none font-mono">{formatNoteDate(note.updatedAt)}</span>
        </div>

        <p className="text-[9px] text-neutral-400 font-mono truncate mb-1" title={note.path}>{note.path}</p>
        <p className={`text-[11px] line-clamp-2 leading-relaxed ${isSelected ? 'text-amber-900/80 dark:text-amber-200/70' : 'text-neutral-500 dark:text-neutral-400'}`}>
          {snippet}
        </p>

        <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-400 font-mono">
          <div className="flex items-center gap-1.5">
            {note.isDirty ? (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Uncommitted
              </span>
            ) : (
              <span className="flex items-center gap-1 text-neutral-400">
                <GitCommit className="w-2.5 h-2.5" />
                {note.lastCommitSha || note.sha?.slice(0, 7) || 'git'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              if (confirm(`Delete "${note.title}"? This will delete ${note.path} from the Git repository.`)) {
                onDeleteNote(note);
              }
            }}
            className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 rounded transition"
            title="Delete Note"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  const renderFolder = (folder: NoteFolder, parentPath = '', depth = 0): React.ReactNode => (
    <>
      {Array.from(folder.folders.entries()).sort(([left], [right]) => left.localeCompare(right)).map(([name, child]) => {
        const path = parentPath ? `${parentPath}/${name}` : name;
        const collapsed = collapsedFolders.has(path);
        return (
          <div key={path}>
            <button
              type="button"
              onClick={() => setCollapsedFolders((previous) => {
                const next = new Set(previous);
                if (next.has(path)) next.delete(path);
                else next.add(path);
                return next;
              })}
              className="w-full flex items-center gap-1.5 py-1.5 pr-2 rounded-lg text-left text-[11px] font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60"
              style={{ paddingLeft: 8 + depth * 12 }}
              title={path}
            >
              {collapsed ? <ChevronRight className="w-3 h-3 text-neutral-400" /> : <ChevronDown className="w-3 h-3 text-neutral-400" />}
              {collapsed ? <Folder className="w-3.5 h-3.5 text-amber-500" /> : <FolderOpen className="w-3.5 h-3.5 text-amber-500" />}
              <span className="truncate flex-1">{name}</span>
              <span className="text-[9px] text-neutral-400 font-mono">{countFolderFiles(child)}</span>
            </button>
            {!collapsed && <div>{renderFolder(child, path, depth + 1)}</div>}
          </div>
        );
      })}
      {[...folder.files].sort(noteComparator).map((note) => renderNote(note, depth))}
    </>
  );

  const formatNoteDate = (isoDate?: string): string => {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return 'Yesterday';
    }

    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-full md:w-80 flex-none h-full flex flex-col bg-apple-listLight dark:bg-apple-listDark border-r border-apple-borderLight dark:border-apple-borderDark select-none">
      {/* Header with Notebook title, Back button & New Note Action */}
      <div className="flex-none px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Mobile Back Button to Notebooks */}
          {onBackToNotebooks && (
            <button
              type="button"
              onClick={onBackToNotebooks}
              className="md:hidden p-1 -ml-1 text-amber-600 dark:text-amber-400 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-lg flex items-center gap-0.5 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Folders</span>
            </button>
          )}

          {/* Desktop Toggle Sidebar Button (when sidebar is hidden) */}
          {!isSidebarVisible && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="hidden md:flex p-1 -ml-1 text-neutral-500 hover:text-neutral-800 dark:hover:text-white rounded-lg transition"
              title="Show notebooks"
              aria-label="Show notebooks"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white truncate">
              {activeNotebook?.name || 'Notes'}
            </h2>
            <div className="flex items-center gap-1.5">
              <p className="text-[11px] text-neutral-400">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'} (.md)
              </p>
              <select
                aria-label="Repository branch"
                value={activeBranch}
                onChange={(event) => onSelectBranch(event.target.value)}
                className="max-w-28 bg-transparent text-[10px] text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700 rounded px-1 py-0.5 outline-none"
              >
                {branches.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-none">
          {onHideNotesList && (
            <button
              type="button"
              onClick={onHideNotesList}
              className="hidden md:flex p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition"
              title="Hide notes list"
              aria-label="Hide notes list"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            disabled={isImporting || !activeNotebook || !branches.length}
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-amber-600 dark:hover:text-amber-400 disabled:opacity-50 transition"
            title={isImporting ? 'Importing Markdown files…' : 'Import Markdown files'}
            aria-label={isImporting ? 'Importing Markdown files' : 'Import Markdown files'}
          >
            <Upload className={`w-4 h-4 ${isImporting ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onCreateNote}
            className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white shadow-sm transition"
            title="New Note (Create Markdown File)"
            aria-label="Create a new note"
          >
            <PenSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Notes in current notebook */}
      <div className="flex-none px-3 py-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search in notebook..."
            className="w-full pl-8 pr-2 py-1 text-xs rounded-lg bg-neutral-200/50 dark:bg-neutral-800/60 text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 outline-none border border-transparent focus:border-amber-500/40"
          />
        </div>
        <select
          aria-label="Sort notes"
          value={sortOrder}
          onChange={(event) => handleSortChange(event.target.value)}
          className="mt-1.5 w-full bg-transparent text-[11px] text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700 rounded px-1.5 py-1 outline-none [&>option]:bg-white [&>option]:text-neutral-900 dark:[&>option]:bg-neutral-800 dark:[&>option]:text-neutral-100"
        >
          {NOTES_SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>

      {/* Notes List Cards */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
        {filteredNotes.length === 0 ? (
          <div className="p-8 text-center text-xs text-neutral-400">
            {searchQuery ? (
              <span>No notes match "{searchQuery}"</span>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileText className="w-6 h-6 text-neutral-300 dark:text-neutral-600" />
                <span>No notes in this repository.</span>
                <button
                  type="button"
                  onClick={onCreateNote}
                  className="mt-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline"
                >
                  Create your first note
                </button>
              </div>
            )}
          </div>
        ) : (
          renderFolder(rootFolder)
        )}
      </div>

      {activeNotebook && (
        <ImportMarkdownModal
          key={`${activeNotebook.id}:${activeBranch}`}
          isOpen={showImportModal}
          branches={branches}
          defaultBranch={activeBranch || activeNotebook.defaultBranch}
          isImporting={isImporting}
          onClose={() => setShowImportModal(false)}
          onImport={onImportFiles}
        />
      )}
    </div>
  );
};
