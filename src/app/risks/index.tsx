import type { ConstructionProject, ProjectRisk } from '../../types';

export interface WorkspaceRiskRecord extends ProjectRisk {
  projectId: string;
  projectName: string;
}

export const getWorkspaceRisks = (
  projects: ConstructionProject[]
): WorkspaceRiskRecord[] =>
  projects.flatMap((project) =>
    project.risks.map((risk) => ({
      ...risk,
      projectId: project.id,
      projectName: project.name,
    }))
  );
