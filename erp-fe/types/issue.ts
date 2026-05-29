import { User } from './user';
import { Project, Sprint } from './project';

export interface Issue {
  id: string;
  projectId: string;
  sprintId?: string;
  issueKey: string;
  title: string;
  description?: string;
  issueType: 'EPIC' | 'STORY' | 'TASK' | 'BUG';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  storyPoints?: number;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  reporterId: string;
  assigneeId?: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
  
  project?: Project;
  sprint?: Sprint;
  reporter?: User;
  assignee?: User;
  parent?: Issue;
}

export interface IssueComment {
  id: string;
  issueId: string;
  authorId: string;
  content: string;
  createdAt: string;
  
  author?: User;
}
