import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Paperclip, Trash2 } from 'lucide-react';
import {
  APPROVAL_CATEGORIES,
  ApprovalCategory,
  ConstructionProject,
  SITE_TEAM_DIRECTORY,
  getApprovalInputMeta,
} from '../data/operationsData';
import { CURRENT_USER_NAME, TODAY_ISO } from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

export interface CreateApprovalInput {
  title: string;
  category: ApprovalCategory;
  projectId: string;
  requestedBy: string;
  description: string;
  justification: string;
  amountInr?: number;
  dueDate: string;
  linkedTaskId?: string;
  attachmentNames: string[];
}

interface CreateApprovalModalProps {
  open: boolean;
  projects: ConstructionProject[];
  defaultProjectId?: string;
  teamDirectory?: string[];
  primaryUserName?: string;
  onClose: () => void;
  onCreateApproval: (input: CreateApprovalInput) => void;
}

export const CreateApprovalModal: React.FC<CreateApprovalModalProps> = ({
  open,
  projects,
  defaultProjectId,
  teamDirectory,
  primaryUserName = CURRENT_USER_NAME,
  onClose,
  onCreateApproval,
}) => {
  const requesterOptions = teamDirectory && teamDirectory.length > 0 ? teamDirectory : SITE_TEAM_DIRECTORY;
  const amountMeta = getApprovalInputMeta();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ApprovalCategory>('Purchase Requests');
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? '');
  const [requestedBy, setRequestedBy] = useState(primaryUserName);
  const [description, setDescription] = useState('');
  const [justification, setJustification] = useState('');
  const [amountLakhs, setAmountLakhs] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-12');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [attachmentInput, setAttachmentInput] = useState('');
  const [attachments, setAttachments] = useState<string[]>([
    'Vendor-Commercial-Quote-Rev1.pdf',
  ]);
  const [error, setError] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId]
  );

  useEffect(() => {
    if (!open) return;
    const initialProj = defaultProjectId ?? projects[0]?.id ?? '';
    const proj = projects.find((p) => p.id === initialProj);
    setTitle('');
    setCategory('Purchase Requests');
    setProjectId(initialProj);
    setRequestedBy(CURRENT_USER_NAME);
    setDescription('');
    setJustification('');
    setAmountLakhs('');
    setDueDate('2026-12-12');
    setLinkedTaskId(proj?.tasks[0]?.id ?? '');
    setAttachmentInput('');
    setAttachments(['Vendor-Commercial-Quote-Rev1.pdf']);
    setError(null);
  }, [open, defaultProjectId, projects]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isMonetaryCategory =
    category === 'Purchase Requests' ||
    category === 'Budget Variations' ||
    category === 'Resource Requests';

  const handleProjectChange = (nextId: string) => {
    setProjectId(nextId);
    const nextProj = projects.find((p) => p.id === nextId);
    setLinkedTaskId(nextProj?.tasks[0]?.id ?? '');
  };

  const handleAddAttachment = () => {
    const trimmed = attachmentInput.trim();
    if (!trimmed) return;
    const normalized = trimmed.includes('.') ? trimmed : `${trimmed}.pdf`;
    if (!attachments.includes(normalized)) {
      setAttachments((prev) => [...prev, normalized]);
    }
    setAttachmentInput('');
  };

  const handleRemoveAttachment = (name: string) => {
    setAttachments((prev) => prev.filter((item) => item !== name));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a request title before submitting.');
      return;
    }
    if (!projectId) {
      setError('Select a project for this approval request.');
      return;
    }
    if (!requestedBy) {
      setError('Select the requester.');
      return;
    }
    if (!description.trim()) {
      setError('Provide a concise description of the request.');
      return;
    }
    if (!dueDate) {
      setError('Select a required-by date.');
      return;
    }
    if (dueDate < TODAY_ISO) {
      setError('Required-by date cannot be in the past.');
      return;
    }

    let parsedAmountInr: number | undefined;
    if (category === 'Purchase Requests' || category === 'Budget Variations') {
      const numeric = Number(amountLakhs);
      if (!amountLakhs.trim() || Number.isNaN(numeric) || numeric <= 0) {
        setError(`Enter a valid amount in ${amountMeta.unitLabel} for commercial requests.`);
        return;
      }
      parsedAmountInr = amountMeta.toInr(numeric);
    } else if (category === 'Resource Requests' && amountLakhs.trim()) {
      const numeric = Number(amountLakhs);
      if (Number.isNaN(numeric) || numeric <= 0) {
        setError(`Enter a positive amount in ${amountMeta.unitLabel} or leave blank.`);
        return;
      }
      parsedAmountInr = amountMeta.toInr(numeric);
    }

    onCreateApproval({
      title: title.trim(),
      category,
      projectId,
      requestedBy,
      description: description.trim(),
      justification:
        justification.trim() ||
        'Submitted to protect active operating schedules and avoid downstream team downtime.',
      amountInr: parsedAmountInr,
      dueDate,
      linkedTaskId: linkedTaskId || undefined,
      attachmentNames: attachments,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/18 p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Create approval request"
    >
      <div className="glass-panel w-full max-w-[580px] overflow-hidden rounded-[22px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Create Approval Request
            </h2>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              Log a purchase order, budget variation, QA clearance, or resource request into Ordyne.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create request modal"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 max-h-[75vh] overflow-y-auto pr-0.5 space-y-3.5"
        >
          {error && (
            <div className="rounded-[12px] border border-[#F3CBC1] bg-[#FFF5F2]/90 px-3.5 py-2.5 text-[12px] text-[#B83B28]">
              {error}
            </div>
          )}

          <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="create-apr-title"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Request title <span className="text-[#C83E2B]">*</span>
              </label>
              <input
                id="create-apr-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Backup supplier batch for Production Line A components"
                className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="create-apr-category"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Category <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="create-apr-category"
                  fullWidth
                  value={category}
                  onChange={(val) => {
                    setCategory(val as ApprovalCategory);
                    setError(null);
                  }}
                  options={APPROVAL_CATEGORIES.map((cat) => ({
                    value: cat,
                    label: cat,
                  }))}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-apr-project"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Project <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="create-apr-project"
                  fullWidth
                  value={projectId}
                  onChange={(val) => handleProjectChange(val)}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: `${p.id} · ${p.name}`,
                  }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="create-apr-requester"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Requested by <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="create-apr-requester"
                  fullWidth
                  value={requestedBy}
                  onChange={(val) => setRequestedBy(val)}
                  options={requesterOptions.map((person) => ({
                    value: person,
                    label: person,
                  }))}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-apr-amount"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Amount ({amountMeta.unitLabel})
                  {(category === 'Purchase Requests' ||
                    category === 'Budget Variations') && (
                    <span className="text-[#C83E2B]"> *</span>
                  )}
                </label>
                <input
                  id="create-apr-amount"
                  type="number"
                  step="0.1"
                  min="0"
                  disabled={!isMonetaryCategory}
                  value={isMonetaryCategory ? amountLakhs : ''}
                  onChange={(e) => {
                    setAmountLakhs(e.target.value);
                    setError(null);
                  }}
                  placeholder={isMonetaryCategory ? amountMeta.placeholder : 'Not applicable'}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="create-apr-due"
                  className="block text-[11.5px] font-medium text-[#52525B]"
                >
                  Required-by date <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  id="create-apr-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    setError(null);
                  }}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-apr-task"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Linked operational task (for Ripple dependency tracking)
              </label>
              <OrdyneSelect
                id="create-apr-task"
                fullWidth
                value={linkedTaskId}
                onChange={(val) => setLinkedTaskId(val)}
                options={[
                  { value: '', label: 'No specific task linked' },
                  ...(selectedProject?.tasks ?? []).map((task) => ({
                    value: task.id,
                    label: `${task.code} · ${task.title}`,
                  })),
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-apr-desc"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Description <span className="text-[#C83E2B]">*</span>
              </label>
              <textarea
                id="create-apr-desc"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setError(null);
                }}
                placeholder="Specify scope, vendor/resource details, quantities, or QA standards..."
                className="w-full rounded-[10px] border border-white/95 bg-white/85 px-3 py-2 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-apr-just"
                className="block text-[11.5px] font-medium text-[#52525B]"
              >
                Operational justification
              </label>
              <input
                id="create-apr-just"
                type="text"
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                placeholder="Why this decision is needed now and what schedule risk it mitigates"
                className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Supporting Document Attachment Placeholder */}
          <div className="glass-inner rounded-[16px] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#52525B]">
                Supporting documents
              </span>
              <span className="text-[11px] text-[#71717A]">
                Supplier quote, budget update, or inspection report
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={attachmentInput}
                onChange={(e) => setAttachmentInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAttachment();
                  }
                }}
                placeholder="Add filename (e.g., Supplier-Quote-Updated.pdf)"
                className="h-8 flex-1 rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddAttachment}
                className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11.5px] font-medium text-[#171B1E] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Paperclip className="h-3 w-3 text-[#0F766E]" />
                <span>Attach</span>
              </button>
            </div>

            {attachments.length > 0 && (
              <div className="space-y-1.5">
                {attachments.map((fileName) => (
                  <div
                    key={fileName}
                    className="flex items-center justify-between gap-2 rounded-[10px] border border-white/90 bg-white/75 px-3 py-1.5 text-[12px] text-[#27272A]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Paperclip className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                      <span className="truncate">{fileName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(fileName)}
                      aria-label={`Remove ${fileName}`}
                      className="text-[#71717A] hover:text-[#C83E2B] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-white/75 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_16px_-4px_rgba(232,102,58,0.42)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.3]" />
              <span>Create Request</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
