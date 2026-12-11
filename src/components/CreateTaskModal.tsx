import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus } from 'lucide-react';
import {
  ConstructionProject,
  ProjectTask,
  SITE_TEAM_DIRECTORY,
} from '../data/operationsData';
import { CURRENT_USER_NAME, TODAY_ISO } from '../data/operationsEngine';
import { OrdyneSelect } from './OrdyneSelect';

interface CreateTaskModalProps {
  open: boolean;
  projects: ConstructionProject[];
  defaultProjectId?: string;
  teamDirectory?: string[];
  primaryUserName?: string;
  onClose: () => void;
  onCreateTask: (input: {
    projectId: string;
    title: string;
    description: string;
    assignee: string;
    priority: ProjectTask['priority'];
    startDate: string;
    dueDate: string;
    dependsOnIds: string[];
  }) => void;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  open,
  projects,
  defaultProjectId,
  teamDirectory,
  primaryUserName = CURRENT_USER_NAME,
  onClose,
  onCreateTask,
}) => {
  const assigneeOptions =
    teamDirectory && teamDirectory.length > 0 ? teamDirectory : SITE_TEAM_DIRECTORY;
  const initialProject = defaultProjectId ?? projects[0]?.id ?? '';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(initialProject);
  const [assignee, setAssignee] = useState(primaryUserName);
  const [priority, setPriority] = useState<ProjectTask['priority']>('High');
  const [startDate, setStartDate] = useState(TODAY_ISO);
  const [dueDate, setDueDate] = useState('2026-12-15');
  const [dependsOnIds, setDependsOnIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDescription('');
    setProjectId(defaultProjectId ?? projects[0]?.id ?? '');
    setAssignee(primaryUserName);
    setPriority('High');
    setStartDate(TODAY_ISO);
    setDueDate('2026-12-15');
    setDependsOnIds([]);
    setError(null);
  }, [open, defaultProjectId, projects, primaryUserName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const selectedProjectTasks = useMemo(() => {
    const project = projects.find((p) => p.id === projectId);
    return project ? project.tasks : [];
  }, [projects, projectId]);

  if (!open) return null;

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setDependsOnIds([]);
  };

  const toggleDependency = (taskId: string) => {
    setDependsOnIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a task name before creating.');
      return;
    }
    if (!projectId) {
      setError('Select a project for this task.');
      return;
    }
    if (!assignee) {
      setError('Assign a responsible team member.');
      return;
    }
    if (!startDate || !dueDate) {
      setError('Start date and due date are required.');
      return;
    }
    if (dueDate < startDate) {
      setError('Due date must be on or after the start date.');
      return;
    }

    onCreateTask({
      projectId,
      title: title.trim(),
      description:
        description.trim() ||
        'Site execution package tracked in Ordyne operational control register.',
      assignee,
      priority,
      startDate,
      dueDate,
      dependsOnIds,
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
      aria-label="Create operational task"
    >
      <div className="glass-panel w-full max-w-[560px] overflow-hidden rounded-[22px] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/75 pb-4">
          <div>
            <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[#171B1E]">
              Create Task
            </h2>
            <p className="mt-0.5 text-[12px] text-[#52525B]">
              Add a tracked execution item and link upstream project dependencies.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create task modal"
            className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#52525B] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 max-h-[75vh] overflow-y-auto pr-0.5 space-y-4">
          {error && (
            <div className="rounded-[12px] border border-[#F3CBC1] bg-[#FFF5F2]/90 px-3.5 py-2.5 text-[12px] text-[#B83B28]">
              {error}
            </div>
          )}

          <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="create-task-name" className="block text-[11.5px] font-medium text-[#52525B]">
                Task name <span className="text-[#C83E2B]">*</span>
              </label>
              <input
                id="create-task-name"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., Line A automated quality readiness check"
                className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-3 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="create-task-desc" className="block text-[11.5px] font-medium text-[#52525B]">
                Description
              </label>
              <textarea
                id="create-task-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope, quality criteria, or facility zone notes..."
                className="w-full rounded-[10px] border border-white/95 bg-white/85 px-3 py-2 text-[12.5px] text-[#171B1E] placeholder:text-[#8E98A0] focus:border-[#0F766E] focus:bg-white focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="create-task-project" className="block text-[11.5px] font-medium text-[#52525B]">
                  Project <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="create-task-project"
                  fullWidth
                  value={projectId}
                  onChange={(val) => handleProjectChange(val)}
                  options={projects.map((p) => ({
                    value: p.id,
                    label: `${p.id} · ${p.name}`,
                  }))}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="create-task-assignee" className="block text-[11.5px] font-medium text-[#52525B]">
                  Assigned person <span className="text-[#C83E2B]">*</span>
                </label>
                <OrdyneSelect
                  id="create-task-assignee"
                  fullWidth
                  value={assignee}
                  onChange={(val) => setAssignee(val)}
                  options={assigneeOptions.map((person) => ({
                    value: person,
                    label: person,
                  }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="create-task-priority" className="block text-[11.5px] font-medium text-[#52525B]">
                  Priority
                </label>
                <OrdyneSelect
                  id="create-task-priority"
                  fullWidth
                  value={priority}
                  onChange={(val) => setPriority(val as ProjectTask['priority'])}
                  options={[
                    { value: 'High', label: 'High' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'Low', label: 'Low' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="create-task-start" className="block text-[11.5px] font-medium text-[#52525B]">
                  Start date <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  id="create-task-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="create-task-due" className="block text-[11.5px] font-medium text-[#52525B]">
                  Due date <span className="text-[#C83E2B]">*</span>
                </label>
                <input
                  id="create-task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-9 w-full rounded-[10px] border border-white/95 bg-white/85 px-2.5 text-[12px] text-[#171B1E] tabular-nums focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Upstream Dependencies Selection */}
          <div className="glass-inner rounded-[16px] p-4 space-y-2">
            <span className="block text-[11.5px] font-medium text-[#52525B]">
              Dependencies (optional upstream tasks)
            </span>
            <div className="max-h-[136px] overflow-y-auto rounded-[12px] border border-white/90 bg-white/75 p-2 space-y-1">
              {selectedProjectTasks.length === 0 ? (
                <p className="px-2 py-2 text-[12px] text-[#71717A]">
                  No existing tasks in this project yet.
                </p>
              ) : (
                selectedProjectTasks.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-[12.5px] text-[#27272A] hover:bg-white cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={dependsOnIds.includes(t.id)}
                      onChange={() => toggleDependency(t.id)}
                      className="h-3.5 w-3.5 accent-[#0F766E] cursor-pointer"
                    />
                    <span className="font-mono-num text-[11px] text-[#71717A] shrink-0">
                      {t.code}
                    </span>
                    <span className="truncate">{t.title}</span>
                  </label>
                ))
              )}
            </div>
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
              <span>Create Task</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
