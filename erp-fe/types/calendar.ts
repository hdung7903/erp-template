import { User } from './user';
import { Project } from './project';

export interface CompanyEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  eventType: 'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL';
  startTime: string;
  endTime: string;
  projectId?: string;
  createdBy: string;
  createdAt: string;
  
  project?: Project;
  creator?: User;
}

export interface EventParticipant {
  id: string;
  eventId: string;
  userId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'TENTATIVE';
  
  user?: User;
}
