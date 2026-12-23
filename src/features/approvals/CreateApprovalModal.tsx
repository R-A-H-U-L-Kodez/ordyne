import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Paperclip, Trash2 } from 'lucide-react';
import {
  APPROVAL_CATEGORIES,
  ApprovalCategory,
  ConstructionProject,
  SITE_TEAM_DIRECTORY,
  getApprovalInputMeta,
} from '../../data/operationsData';
import { CURRENT_USER_NAME, TODAY_ISO } from '../../engines/operationsEngine';
import {
  FormErrorBanner,
  FormField,
  OrdyneButton,
  OrdyneInput,
  OrdyneModal,
  OrdyneSelect,
  OrdyneTextarea,
} from '../../components/ui';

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
    setRequestedBy(primaryUserName);
    setDescription('');
    setJustification('');
    setAmountLakhs('');
    setDueDate('2026-12-12');
    setLinkedTaskId(proj?.tasks[0]?.id ?? '');
    setAttachmentInput('');
    setAttachments(['Vendor-Commercial-Quote-Rev1.pdf']);
    setError(null);
  }, [open, defaultProjectId, projects, primaryUserName]);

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
    <OrdyneModal
      open={open}
      onClose={onClose}
      title="Create Approval Request"
      subtitle="Log a purchase order, budget variation, QA clearance, or resource request into Ordyne."
      ariaLabel="Create approval request"
      closeLabel="Close create request modal"
      maxWidthClass="max-w-[580px]"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <FormErrorBanner message={error} />

        <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
          <FormField label="Request title" htmlFor="create-apr-title" required>
            <OrdyneInput
              id="create-apr-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="e.g., Backup supplier batch for Production Line A components"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Category" htmlFor="create-apr-category" required>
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
            </FormField>

            <FormField label="Project" htmlFor="create-apr-project" required>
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
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Requested by" htmlFor="create-apr-requester" required>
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
            </FormField>

            <FormField
              label={`Amount (${amountMeta.unitLabel})`}
              htmlFor="create-apr-amount"
              required={
                category === 'Purchase Requests' ||
                category === 'Budget Variations'
              }
            >
              <OrdyneInput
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
                className="tabular-nums"
              />
            </FormField>

            <FormField label="Required-by date" htmlFor="create-apr-due" required>
              <OrdyneInput
                id="create-apr-due"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setError(null);
                }}
                className="px-2.5 text-[12px] tabular-nums"
              />
            </FormField>
          </div>

          <FormField
            label="Linked operational task (for Ripple dependency tracking)"
            htmlFor="create-apr-task"
          >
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
          </FormField>

          <FormField label="Description" htmlFor="create-apr-desc" required>
            <OrdyneTextarea
              id="create-apr-desc"
              rows={2}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setError(null);
              }}
              placeholder="Specify scope, vendor/resource details, quantities, or QA standards..."
            />
          </FormField>

          <FormField label="Operational justification" htmlFor="create-apr-just">
            <OrdyneInput
              id="create-apr-just"
              type="text"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Why this decision is needed now and what schedule risk it mitigates"
            />
          </FormField>
        </div>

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
            <OrdyneInput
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
              className="h-8 flex-1 text-[12px]"
            />
            <OrdyneButton
              variant="secondary"
              size="sm"
              onClick={handleAddAttachment}
              icon={<Paperclip className="h-3 w-3 text-[#0F766E]" />}
            >
              Attach
            </OrdyneButton>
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
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton
            variant="primary"
            type="submit"
            icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
          >
            Create Request
          </OrdyneButton>
        </div>
      </form>
    </OrdyneModal>
  );
};
