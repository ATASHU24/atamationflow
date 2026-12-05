import { useEffect, useRef, useState } from 'react';
import { Save, X } from 'lucide-react';

interface SaveWorkflowModalProps {
  isOpen: boolean;
  mode: 'create' | 'copy';
  initialTitle: string;
  platformName: string;
  nodeCount: number;
  onConfirm: (title: string) => void;
  onClose: () => void;
}

export function SaveWorkflowModal({
  isOpen,
  mode,
  initialTitle,
  platformName,
  nodeCount,
  onConfirm,
  onClose,
}: SaveWorkflowModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      const timer = requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => cancelAnimationFrame(timer);
    }
  }, [isOpen, initialTitle]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmedTitle = title.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedTitle) return;
    onConfirm(trimmedTitle);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-workflow-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="save-workflow-modal-title"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              {mode === 'copy' ? 'Save Workflow as Copy' : 'Save Workflow'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Stores your full diagram, project brief, platform selection, and
              build guides locally in this browser.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close save dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="save-workflow-title-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Workflow Title
            </label>
            <input
              ref={inputRef}
              id="save-workflow-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a descriptive workflow title..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
              <span>Platform: {platformName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{nodeCount} nodes</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!trimmedTitle}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {mode === 'copy' ? 'Save as Copy' : 'Save to My Workflows'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
