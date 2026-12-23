import type { BlockerReason, ConstructionProject, ProjectTask } from '../types';

export const BLOCKER_REASONS: BlockerReason[] = [
  'Material delay',
  'Pending approval',
  'Resource unavailability',
  'Technical issue',
  'External dependency',
];


export const getInitialTasks = (projects: ConstructionProject[]): ProjectTask[] =>
  projects.flatMap((project) => project.tasks);
