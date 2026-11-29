import { Note } from '../types';

export type NotesSort = 'modified-desc' | 'modified-asc' | 'title-asc' | 'title-desc';

export const UNTITLED_NOTE_TITLE = 'Untitled Note';
export const DEFAULT_NOTES_SORT: NotesSort = 'modified-desc';

export const NOTES_SORT_OPTIONS: ReadonlyArray<{ value: NotesSort; label: string }> = [
  { value: 'modified-desc', label: 'Date modified (newest first)' },
  { value: 'modified-asc', label: 'Date modified (oldest first)' },
  { value: 'title-asc', label: 'Title A-Z' },
  { value: 'title-desc', label: 'Title Z-A' },
];

export function isNotesSort(value: unknown): value is NotesSort {
  return NOTES_SORT_OPTIONS.some((option) => option.value === value);
}

function modifiedTime(note: Note): number {
  const time = Date.parse(note.updatedAt);
  return Number.isNaN(time) ? 0 : time;
}

function compareTitles(left: Note, right: Note): number {
  return (left.title || UNTITLED_NOTE_TITLE).localeCompare(
    right.title || UNTITLED_NOTE_TITLE,
    undefined,
    { sensitivity: 'base', numeric: true }
  );
}

/** Pure comparator for the chosen order. Ties fall back to path so order is deterministic. */
export function compareNotes(sort: NotesSort): (left: Note, right: Note) => number {
  return (left, right) => {
    let result = 0;
    switch (sort) {
      case 'modified-desc':
        result = modifiedTime(right) - modifiedTime(left);
        break;
      case 'modified-asc':
        result = modifiedTime(left) - modifiedTime(right);
        break;
      case 'title-asc':
        result = compareTitles(left, right);
        break;
      case 'title-desc':
        result = compareTitles(right, left);
        break;
    }
    return result || left.path.localeCompare(right.path);
  };
}
