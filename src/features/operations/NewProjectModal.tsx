import React, { useEffect, useState } from 'react';
import {
  ConstructionProject,
  OrganisationName,
  ProjectStatus,
  getBudgetInputMeta,
} from '../../data/operationsData';
import {
  FormField,
  OrdyneButton,
  OrdyneInput,
  OrdyneModal,
  OrdyneSelect,
} from '../../components/ui';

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
    <OrdyneModal
      open={open}
      onClose={onClose}
      title="New Project"
      subtitle="Add an operational initiative to your enterprise portfolio"
      ariaLabel="New Project"
      maxWidthClass="max-w-[540px]"
    >
      <form
        onSubmit={handleSubmit}
        className="glass-inner rounded-[16px] p-4 sm:p-5 space-y-4 text-[13px]"
      >
        <FormField label="Project Name" htmlFor="new-project-name" required>
          <OrdyneInput
            id="new-project-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Regional Distribution Hub — Phase 2"
            autoFocus
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Organisation">
            <OrdyneSelect
              ariaLabel="Organisation"
              fullWidth
              value={organisation}
              onChange={(val) => setOrganisation(val as OrganisationName)}
              options={[
                { value: 'Stratos Operations', label: 'Stratos Operations' },
                { value: 'Crestline Global', label: 'Crestline Global' },
              ]}
            />
          </FormField>

          <FormField label="Sector">
            <OrdyneSelect
              ariaLabel="Sector"
              fullWidth
              value={sector}
              onChange={(val) => setSector(val as ConstructionProject['sector'])}
              options={[
                { value: 'Manufacturing', label: 'Manufacturing' },
                { value: 'Supply Chain', label: 'Supply Chain' },
                { value: 'Retail & Distribution', label: 'Retail & Distribution' },
                { value: 'Energy & Operations', label: 'Energy & Operations' },
              ]}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Project Manager">
            <OrdyneSelect
              ariaLabel="Project Manager"
              fullWidth
              value={manager}
              onChange={(val) => setManager(val)}
              options={managerOptions.map((m) => ({ value: m, label: m }))}
            />
          </FormField>

          <FormField label="Location" htmlFor="new-project-location">
            <OrdyneInput
              id="new-project-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <FormField label={`Budget (${budgetMeta.unitLabel})`} htmlFor="new-project-budget">
            <OrdyneInput
              id="new-project-budget"
              type="number"
              min={budgetMeta.min}
              step={budgetMeta.step}
              value={budgetCr}
              onChange={(e) => setBudgetCr(e.target.value)}
              className="tabular-nums"
            />
          </FormField>

          <FormField label="Start Date" htmlFor="new-project-start">
            <OrdyneInput
              id="new-project-start"
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </FormField>

          <FormField label="Target Completion" htmlFor="new-project-completion">
            <OrdyneInput
              id="new-project-completion"
              type="text"
              value={expectedCompletion}
              onChange={(e) => setExpectedCompletion(e.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Initial Operational Status">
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
        </FormField>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/75">
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton variant="primary" type="submit">
            Create Project
          </OrdyneButton>
        </div>
      </form>
    </OrdyneModal>
  );
};
