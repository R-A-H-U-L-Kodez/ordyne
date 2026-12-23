import type { ConstructionProject, OperationalApproval } from '../../types';

export interface WorkspaceDocumentRecord {
  id: string;
  code: string;
  title: string;
  source: 'Project' | 'Approval';
  projectId: string;
  projectName: string;
  status: string;
  revision: string;
  size: string;
}

export const getWorkspaceDocuments = (
  projects: ConstructionProject[],
  approvals: OperationalApproval[]
): WorkspaceDocumentRecord[] => [
  ...projects.flatMap((project) =>
    project.documents.map((doc) => ({
      id: doc.id,
      code: doc.code,
      title: doc.title,
      source: 'Project' as const,
      projectId: project.id,
      projectName: project.name,
      status: doc.status,
      revision: doc.revision,
      size: doc.size,
    }))
  ),
  ...approvals.flatMap((approval) =>
    approval.documents.map((doc) => ({
      id: doc.id,
      code: doc.code,
      title: doc.name,
      source: 'Approval' as const,
      projectId: approval.projectId,
      projectName: approval.code,
      status: approval.status,
      revision: doc.revision,
      size: doc.size,
    }))
  ),
];
