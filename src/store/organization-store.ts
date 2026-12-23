import { useEffect, useState } from 'react';
import {
  DEFAULT_ORDYNE_SETTINGS,
  INITIAL_APPROVALS,
  INITIAL_CHECKLIST,
  INITIAL_CONNECTORS,
  INITIAL_ENTERPRISE_RESOURCES,
  INITIAL_OPERATIONAL_APPROVALS,
  INITIAL_OPERATIONS_PROJECTS,
  INITIAL_POLICIES,
  INITIAL_RUNS,
  WORKSPACE_STATE_STORAGE_KEY,
  loadJsonStorage,
  loadPersistedOrdyneSettings,
  persistOrdyneSettings,
  saveJsonStorage,
} from '../data/operations';
import type {
  ApprovalRequest,
  ChecklistItem,
  CompliancePolicy,
  ConstructionProject,
  DataConnector,
  EnterpriseResource,
  LiveRun,
  OperationalApproval,
  OrdyneSettingsState,
  OrganisationName,
  PersistedWorkspaceState,
} from '../types';
import {
  INITIAL_SAVED_SCENARIOS,
  type SimulatorScenario,
} from '../engine/scenario-engine';

export interface OrganizationStoreState {
  ordyneSettings: OrdyneSettingsState;
  setOrdyneSettings: React.Dispatch<React.SetStateAction<OrdyneSettingsState>>;
  checklist: ChecklistItem[];
  setChecklist: React.Dispatch<React.SetStateAction<ChecklistItem[]>>;
  policies: CompliancePolicy[];
  setPolicies: React.Dispatch<React.SetStateAction<CompliancePolicy[]>>;
  runs: LiveRun[];
  setRuns: React.Dispatch<React.SetStateAction<LiveRun[]>>;
  connectors: DataConnector[];
  setConnectors: React.Dispatch<React.SetStateAction<DataConnector[]>>;
  approvals: ApprovalRequest[];
  setApprovals: React.Dispatch<React.SetStateAction<ApprovalRequest[]>>;
  projects: ConstructionProject[];
  setProjects: React.Dispatch<React.SetStateAction<ConstructionProject[]>>;
  operationalApprovals: OperationalApproval[];
  setOperationalApprovals: React.Dispatch<React.SetStateAction<OperationalApproval[]>>;
  resources: EnterpriseResource[];
  setResources: React.Dispatch<React.SetStateAction<EnterpriseResource[]>>;
  savedScenarios: SimulatorScenario[];
  setSavedScenarios: React.Dispatch<React.SetStateAction<SimulatorScenario[]>>;
  reviewedAttentionIds: string[];
  setReviewedAttentionIds: React.Dispatch<React.SetStateAction<string[]>>;
  selectedOrganisation: OrganisationName | 'All Organisations';
  setSelectedOrganisation: React.Dispatch<
    React.SetStateAction<OrganisationName | 'All Organisations'>
  >;
  persistSettings: (settings: OrdyneSettingsState) => void;
  resetSettingsToDefault: () => OrdyneSettingsState;
}

export const useOrganizationStore = (): OrganizationStoreState => {
  const [ordyneSettings, setOrdyneSettings] = useState<OrdyneSettingsState>(() =>
    loadPersistedOrdyneSettings()
  );
  const [checklist, setChecklist] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);
  const [policies, setPolicies] = useState<CompliancePolicy[]>(INITIAL_POLICIES);
  const [runs, setRuns] = useState<LiveRun[]>(INITIAL_RUNS);
  const [connectors, setConnectors] = useState<DataConnector[]>(INITIAL_CONNECTORS);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(INITIAL_APPROVALS);

  const [projects, setProjects] = useState<ConstructionProject[]>(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return Array.isArray(persisted?.projects) && persisted.projects.length > 0
      ? persisted.projects
      : INITIAL_OPERATIONS_PROJECTS;
  });

  const [operationalApprovals, setOperationalApprovals] = useState<OperationalApproval[]>(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return Array.isArray(persisted?.operationalApprovals) &&
      persisted.operationalApprovals.length > 0
      ? persisted.operationalApprovals
      : INITIAL_OPERATIONAL_APPROVALS;
  });

  const [resources, setResources] = useState<EnterpriseResource[]>(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return Array.isArray(persisted?.resources) && persisted.resources.length > 0
      ? persisted.resources
      : INITIAL_ENTERPRISE_RESOURCES;
  });

  const [selectedOrganisation, setSelectedOrganisation] = useState<
    OrganisationName | 'All Organisations'
  >(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return persisted?.selectedOrganisation ?? 'Stratos Operations';
  });

  const [savedScenarios, setSavedScenarios] = useState<SimulatorScenario[]>(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return Array.isArray(persisted?.savedScenarios)
      ? (persisted.savedScenarios as SimulatorScenario[])
      : INITIAL_SAVED_SCENARIOS;
  });

  const [reviewedAttentionIds, setReviewedAttentionIds] = useState<string[]>(() => {
    const persisted = loadJsonStorage<PersistedWorkspaceState>(WORKSPACE_STATE_STORAGE_KEY);
    return Array.isArray(persisted?.reviewedAttentionIds)
      ? persisted.reviewedAttentionIds
      : [];
  });

  useEffect(() => {
    const payload: PersistedWorkspaceState = {
      projects,
      operationalApprovals,
      resources,
      savedScenarios,
      reviewedAttentionIds,
      selectedOrganisation,
    };
    saveJsonStorage(WORKSPACE_STATE_STORAGE_KEY, payload);
  }, [
    projects,
    operationalApprovals,
    resources,
    savedScenarios,
    reviewedAttentionIds,
    selectedOrganisation,
  ]);

  const persistSettings = (next: OrdyneSettingsState) => {
    setOrdyneSettings(next);
    persistOrdyneSettings(next);
  };

  const resetSettingsToDefault = (): OrdyneSettingsState => {
    const defaults = structuredClone(DEFAULT_ORDYNE_SETTINGS);
    setOrdyneSettings(defaults);
    persistOrdyneSettings(defaults);
    return defaults;
  };

  return {
    ordyneSettings,
    setOrdyneSettings,
    checklist,
    setChecklist,
    policies,
    setPolicies,
    runs,
    setRuns,
    connectors,
    setConnectors,
    approvals,
    setApprovals,
    projects,
    setProjects,
    operationalApprovals,
    setOperationalApprovals,
    resources,
    setResources,
    savedScenarios,
    setSavedScenarios,
    reviewedAttentionIds,
    setReviewedAttentionIds,
    selectedOrganisation,
    setSelectedOrganisation,
    persistSettings,
    resetSettingsToDefault,
  };
};
