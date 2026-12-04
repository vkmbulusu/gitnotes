import React, { useState } from 'react';
import { FilePlus2, X } from 'lucide-react';
import { titleToFilename } from '../services/markdown';

interface NewNoteDestinationModalProps {
  isOpen: boolean;
  branches: string[];
  defaultBranch: string;
  canCreateBranch: boolean;
  isCreating: boolean;
  onClose: () => void;
  onCreate: (branch: string, folder: string, createBranch: boolean, baseBranch: string, noteName: string) => Promise<void>;
}

const CREATE_BRANCH_OPTION = '__create_branch__';

export const NewNoteDestinationModal: React.FC<NewNoteDestinationModalProps> = ({
  isOpen,
  branches,
  defaultBranch,
  canCreateBranch,
  isCreating,
  onClose,
  onCreate,
}) => {
  const [branch, setBranch] = useState(defaultBranch);
  const [newBranchName, setNewBranchName] = useState('');
  const [baseBranch, setBaseBranch] = useState(defaultBranch);
  const [folder, setFolder] = useState('');
  const [noteName, setNoteName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const close = () => {
    setBranch(defaultBranch);
    setNewBranchName('');
    setBaseBranch(defaultBranch);
    setFolder('');
    setNoteName('');
    setErrorMessage('');
    onClose();
  };

  const create = async () => {
    const creatingBranch = branch === CREATE_BRANCH_OPTION;
    const targetBranch = creatingBranch ? newBranchName.trim() : branch;
    if (!targetBranch) return;
    setErrorMessage('');
    try {
      await onCreate(targetBranch, folder, creatingBranch, baseBranch, noteName);
      close();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not create the note.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">Choose note destination</h2>
            <p className="text-xs text-neutral-500 mt-0.5">The new Markdown note will be created there.</p>
          </div>
          <button type="button" onClick={close} disabled={isCreating} className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800" aria-label="Close new note dialog">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Branch</span>
            <select
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              disabled={isCreating || branches.length === 0}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 outline-none focus:border-amber-500"
            >
              {branches.map((name) => <option key={name} value={name}>{name}</option>)}
              {canCreateBranch && <option value={CREATE_BRANCH_OPTION}>＋ Create a new branch…</option>}
            </select>
          </label>
          {branch === CREATE_BRANCH_OPTION && (
            <>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">New branch name</span>
                <input
                  value={newBranchName}
                  onChange={(event) => setNewBranchName(event.target.value)}
                  placeholder="e.g. notes/spouse"
                  disabled={isCreating}
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 outline-none focus:border-amber-500"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Start from</span>
                <select
                  value={baseBranch}
                  onChange={(event) => setBaseBranch(event.target.value)}
                  disabled={isCreating}
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 outline-none focus:border-amber-500"
                >
                  {branches.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Folder path <span className="font-normal text-neutral-400">(optional)</span></span>
            <input
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              placeholder="e.g. meeting-notes/2026"
              disabled={isCreating}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 outline-none focus:border-amber-500"
            />
            <span className="block text-[11px] text-neutral-500">Leave blank to create the note in the repository's main (root) folder.</span>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">Note name <span className="font-normal text-neutral-400">(optional)</span></span>
            <input
              value={noteName}
              onChange={(event) => setNoteName(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void create(); }}
              placeholder="e.g. Weekly planning"
              disabled={isCreating}
              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2 text-sm text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 outline-none focus:border-amber-500"
            />
            <span className="block text-[11px] text-neutral-500">
              {noteName.trim()
                ? <>Saved as <code className="font-mono">{titleToFilename(noteName)}</code></>
                : 'Used as the title and file name. Leave blank for an automatic name.'}
            </span>
          </label>
          {errorMessage && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{errorMessage}</p>}
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 bg-neutral-50 dark:bg-neutral-950/50 border-t border-neutral-200 dark:border-neutral-800">
          <button type="button" onClick={close} disabled={isCreating} className="px-3 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 disabled:opacity-50">Cancel</button>
          <button type="button" onClick={create} disabled={isCreating || (branch === CREATE_BRANCH_OPTION ? !newBranchName.trim() : !branch)} className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <FilePlus2 className="w-3.5 h-3.5" />
            {isCreating ? 'Creating…' : 'Create note'}
          </button>
        </div>
      </div>
    </div>
  );
};
