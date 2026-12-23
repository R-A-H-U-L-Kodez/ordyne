import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  ConstructionProject,
  ProjectTask,
  SITE_TEAM_DIRECTORY,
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

  const selectedProjectTasks = useMemo(() => {
    const project = projects.find((p) => p.id === projectId);
    return project ? project.tasks : [];
  }, [projects, projectId]);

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
    <OrdyneModal
      open={open}
      onClose={onClose}
      title="Create Task"
      subtitle="Add a tracked execution item and link upstream project dependencies."
      ariaLabel="Create operational task"
      closeLabel="Close create task modal"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormErrorBanner message={error} />

        <div className="glass-inner rounded-[16px] p-4 space-y-3.5">
          <FormField label="Task name" htmlFor="create-task-name" required>
            <OrdyneInput
              id="create-task-name"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="e.g., Line A automated quality readiness check"
            />
          </FormField>

          <FormField label="Description" htmlFor="create-task-desc">
            <OrdyneTextarea
              id="create-task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope, quality criteria, or facility zone notes..."
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Project" htmlFor="create-task-project" required>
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
            </FormField>

            <FormField label="Assigned person" htmlFor="create-task-assignee" required>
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
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Priority" htmlFor="create-task-priority">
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
            </FormField>

            <FormField label="Start date" htmlFor="create-task-start" required>
              <OrdyneInput
                id="create-task-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 text-[12px] tabular-nums"
              />
            </FormField>

            <FormField label="Due date" htmlFor="create-task-due" required>
              <OrdyneInput
                id="create-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="px-2.5 text-[12px] tabular-nums"
              />
            </FormField>
          </div>
        </div>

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
          <OrdyneButton variant="secondary" onClick={onClose}>
            Cancel
          </OrdyneButton>
          <OrdyneButton
            variant="primary"
            type="submit"
            icon={<Plus className="h-3.5 w-3.5 stroke-[2.3]" />}
          >
            Create Task
          </OrdyneButton>
        </div>
      </form>
    </OrdyneModal>
  );
};
