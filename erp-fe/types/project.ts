import { User } from './user';

export interface Project {
  id: string;
  name: string;
  projectKey: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  createdAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  projectRole: 'PO' | 'SM' | 'DEV' | 'QA';
  joinedAt: string;
  
  user?: User;
  project?: Project;
}

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
}
