import type { EnterpriseResource } from '../../types';

export const getPeopleDirectory = (resources: EnterpriseResource[]) =>
  resources.filter((resource) => resource.kind === 'People');

export { ResourcesView as PeopleView } from '../resources/ResourcesView';
