import type { OperationalApproval } from '../../types';

export const getProcurementApprovals = (approvals: OperationalApproval[]) =>
  approvals.filter((approval) => approval.category === 'Purchase Requests');

export { ApprovalsView as ProcurementView } from '../approvals/ApprovalsView';
