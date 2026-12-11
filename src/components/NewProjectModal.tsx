import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ConstructionProject,
  OrganisationName,
  ProjectStatus,
  getBudgetInputMeta,
} from '../data/operationsData';
import { OrdyneSelect } from './OrdyneSelect';

interface NewProjectModalProps {
  open: boolean;
  defaultOrganisation: OrganisationName;
  managers?: string[];
  onClose: () => void;
  onCreateProject: (project: {
    name: string;
    organisation: OrganisationName;
    sector: ConstructionProject['sector'];
    location: string;
    manager: string;
    budgetAllocatedCr: number;
    startDate: string;
    expectedCompletion: string;
    status: ProjectStatus;
  }) => void;
}

const DEFAULT_MANAGERS = [
  'Marcus Vance',
  'Claire Bennett',
  'Liam Mercer',
  'Hannah Lin',
  'Owen Gallagher',
  'Nadia Okafor',
  'Julian Reid',
];

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  open,
  defaultOrganisation,
  managers,
  onClose,
  onCreateProject,
}) => {
  const managerOptions = managers && managers.length > 0 ? managers : DEFAULT_MANAGERS;
  const budgetMeta = getBudgetInputMeta();

  const [name, setName] = useState('');
  const [organisation, setOrganisation] = useState<OrganisationName>(defaultOrganisation);
  const [sector, setSector] = useState<ConstructionProject['sector']>('Manufacturing');
  const [location, setLocation] = useState('North Hub');
  const [manager, setManager] = useState(managerOptions[0]);
  const [budgetCr, setBudgetCr] = useState(budgetMeta.defaultValue);
  const [startDate, setStartDate] = useState('15 Jan 2026');
  const [expectedCompletion, setExpectedCompletion] = useState('30 Jun 2027');
  const [status, setStatus] = useState<ProjectStatus>('On Track');

  useEffect(() => {
    if (!open) return;
    setOrganisation(defaultOrganisation);
    setBudgetCr(getBudgetInputMeta().defaultValue);
    if (!managerOptions.includes(manager)) {
      setManager(managerOptions[0]);
    }
  }, [open, defaultOrganisation, managerOptions.join('|')]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const rawBudget = Number(budgetCr);
    const allocatedCr = budgetMeta.toCrores(
      Number.isNaN(rawBudget) || rawBudget <= 0 ? Number(budgetMeta.defaultValue) : rawBudget
    );
    onCreateProject({
      name: trimmed,
      organisation,
      sector,
      location: location.trim() || 'North Hub',
      manager,
      budgetAllocatedCr: allocatedCr,
      startDate: startDate.trim() || '15 Jan 2026',
      expectedCompletion: expectedCompletion.trim() || '30 Jun 2027',
      status,
    });
    setName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/18 p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New Project"
        className="glass-panel w-full max-w-[540px] rounded-[22px] p-5 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between pb-3.5">
          <div>
            <h2 className="text-[16.5px] font-medium text-[#18181B]">New Project</h2>
            <p className="text-[12px] text-[#52525B]">
              Add an operational initiative to your enterprise portfolio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#18181B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="rounded-[16px] bg-white/88 border border-white/95 p-5 space-y-4 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
              Project Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Regional Distribution Hub — Phase 2"
              autoFocus
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#0F766E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Organisation
              </label>
              <OrdyneSelect
                ariaLabel="Organisation"
                fullWidth
                value={organisation}
                onChange={(val) => setOrganisation(val as OrganisationName)}
                options={[
                  {
                    value: 'Stratos Operations',
                    label: 'Stratos Operations',
                  },
                  {
                    value: 'Crestline Global',
                    label: 'Crestline Global',
                  },
                ]}
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Sector
              </label>
              <OrdyneSelect
                ariaLabel="Sector"
                fullWidth
                value={sector}
                onChange={(val) =>
                  setSector(val as ConstructionProject['sector'])
                }
                options={[
                  { value: 'Manufacturing', label: 'Manufacturing' },
                  { value: 'Supply Chain', label: 'Supply Chain' },
                  { value: 'Retail & Distribution', label: 'Retail & Distribution' },
                  { value: 'Energy & Operations', label: 'Energy & Operations' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Project Manager
              </label>
              <OrdyneSelect
                ariaLabel="Project Manager"
                fullWidth
                value={manager}
                onChange={(val) => setManager(val)}
                options={managerOptions.map((m) => ({ value: m, label: m }))}
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-[#18181B] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Budget ({budgetMeta.unitLabel})
              </label>
              <input
                type="number"
                min={budgetMeta.min}
                step={budgetMeta.step}
                value={budgetCr}
                onChange={(e) => setBudgetCr(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-[#18181B] tabular-nums focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Start Date
              </label>
              <input
                type="text"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-[#18181B] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
                Target Completion
              </label>
              <input
                type="text"
                value={expectedCompletion}
                onChange={(e) => setExpectedCompletion(e.target.value)}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-[#18181B] focus:border-[#0F766E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#3F3F46] mb-1">
              Initial Operational Status
            </label>
            <div className="flex flex-wrap gap-2">
              {(['On Track', 'Attention', 'At Risk'] as ProjectStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`rounded-lg border px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors ${
                    status === st
                      ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                      : 'border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F4F4F5]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#F1F1F3]">
            <button
              type="button"
              onClick={onClose}
              className="glass-pill h-9 rounded-full px-4 text-[12.5px] font-medium text-[#3F3F46] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#E8663A] hover:bg-[#D5582E] px-4 text-[12.5px] font-medium text-white shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
