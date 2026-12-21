import { GitHubUser, Notebook, Note } from '../types';
import { DEMO_USER, INITIAL_NOTEBOOKS, INITIAL_NOTES } from './demoData';
import { DEFAULT_NOTES_SORT, NotesSort, isNotesSort } from './noteSort';

const TOKEN_KEY = 'chorus_gh_token';
const USER_KEY = 'chorus_gh_user';
const ACTIVE_NOTEBOOK_KEY = 'chorus_active_notebook';
const ACTIVE_NOTE_KEY = 'chorus_active_note';
const DEMO_NOTEBOOKS_KEY = 'chorus_demo_notebooks';
const DEMO_NOTES_KEY = 'chorus_demo_notes';
const THEME_KEY = 'chorus_theme';
const NOTE_TITLE_CACHE_KEY = 'chorus_note_title_cache_v2';
const NOTES_SORT_KEY = 'chorus_notes_sort';
const NOTE_DATE_CACHE_KEY = 'chorus_note_date_cache_v1';
const PANELS_KEY = 'chorus_panels_v1';

export function getCachedNoteTitles(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(NOTE_TITLE_CACHE_KEY) || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function getCachedNoteTitle(key: string): string | null {
  return getCachedNoteTitles()[key] || null;
}

export function cacheNoteTitles(titles: Record<string, string>): void {
  try {
    const cache = { ...getCachedNoteTitles(), ...titles };
    const entries = Object.entries(cache);
    const boundedCache = Object.fromEntries(entries.slice(-1000));
    localStorage.setItem(NOTE_TITLE_CACHE_KEY, JSON.stringify(boundedCache));
  } catch {
    // Title caching is an optimization; the app can still resolve titles without it.
  }
}

export function cacheNoteTitle(key: string, title: string): void {
  cacheNoteTitles({ [key]: title });
}

/** Last-commit dates of notes, keyed like the title cache (repo, branch, path, blob sha). */
export function getCachedNoteDates(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(NOTE_DATE_CACHE_KEY) || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function cacheNoteDates(dates: Record<string, string>): void {
  try {
    const cache = { ...getCachedNoteDates(), ...dates };
    const boundedCache = Object.fromEntries(Object.entries(cache).slice(-2000));
    localStorage.setItem(NOTE_DATE_CACHE_KEY, JSON.stringify(boundedCache));
  } catch {
    // Date caching is an optimization; dates are fetched again next time.
  }
}

export function getStoredNotesSort(): NotesSort {
  try {
    const value = localStorage.getItem(NOTES_SORT_KEY);
    return isNotesSort(value) ? value : DEFAULT_NOTES_SORT;
  } catch {
    return DEFAULT_NOTES_SORT;
  }
}

export function setStoredNotesSort(sort: NotesSort): void {
  try {
    localStorage.setItem(NOTES_SORT_KEY, sort);
  } catch {
    // Storage unavailable (private mode / quota): the choice just won't persist.
  }
}

export interface PanelVisibility {
  notebooks: boolean;
  notesList: boolean;
}

const DEFAULT_PANELS: PanelVisibility = { notebooks: true, notesList: true };

/** Which desktop side panels (notebooks column, notes list) are open. */
export function getStoredPanels(): PanelVisibility {
  try {
    const parsed = JSON.parse(localStorage.getItem(PANELS_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PANELS;
    return {
      notebooks: parsed.notebooks !== false,
      notesList: parsed.notesList !== false,
    };
  } catch {
    return DEFAULT_PANELS;
  }
}

export function setStoredPanels(panels: PanelVisibility): void {
  try {
    localStorage.setItem(PANELS_KEY, JSON.stringify(panels));
  } catch {
    // Storage unavailable: the layout just won't persist.
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredUser(): GitHubUser | null {
  const data = localStorage.getItem(USER_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function setStoredUser(user: GitHubUser | null): void {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function getStoredTheme(): 'light' | 'dark' {
  const theme = localStorage.getItem(THEME_KEY);
  if (theme === 'dark' || theme === 'light') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setStoredTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(THEME_KEY, theme);
}

// Demo state storage for zero-setup exploration
export function getDemoNotebooks(): Notebook[] {
  const data = localStorage.getItem(DEMO_NOTEBOOKS_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // fallback
    }
  }
  return INITIAL_NOTEBOOKS;
}

export function saveDemoNotebooks(notebooks: Notebook[]): void {
  localStorage.setItem(DEMO_NOTEBOOKS_KEY, JSON.stringify(notebooks));
}

export function getDemoNotes(): Record<string, Note[]> {
  const data = localStorage.getItem(DEMO_NOTES_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // fallback
    }
  }
  return INITIAL_NOTES;
}

export function saveDemoNotes(notesMap: Record<string, Note[]>): void {
  localStorage.setItem(DEMO_NOTES_KEY, JSON.stringify(notesMap));
}

export function getActiveNotebookId(): string | null {
  return localStorage.getItem(ACTIVE_NOTEBOOK_KEY);
}

export function setActiveNotebookId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_NOTEBOOK_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_NOTEBOOK_KEY);
  }
}

export function getActiveNoteId(): string | null {
  return localStorage.getItem(ACTIVE_NOTE_KEY);
}

export function setActiveNoteId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_NOTE_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_NOTE_KEY);
  }
}
