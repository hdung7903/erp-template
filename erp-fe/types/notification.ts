import { User } from './user';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  content: string;
  notificationType: 'TASK_ASSIGNED' | 'LEAVE_STATUS' | 'MEETING_REMINDER' | 'CHAT_MENTION';
  isRead: boolean;
  referenceId?: string;
  createdAt: string;
  
  user?: User;
}
