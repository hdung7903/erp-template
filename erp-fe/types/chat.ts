import { User } from './user';
import { Project } from './project';

export interface ChatChannel {
  id: string;
  name: string;
  projectId?: string;
  isPrivate: boolean;
  createdAt: string;
  
  project?: Project;
}

export interface ChatChannelMember {
  id: string;
  channelId: string;
  userId: string;
  joinedAt: string;
  
  user?: User;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderId: string;
  content: string;
  messageType: 'TEXT' | 'FILE' | 'IMAGE';
  fileUrl?: string;
  createdAt: string;
  
  sender?: User;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  messageType: 'TEXT' | 'FILE' | 'IMAGE';
  fileUrl?: string;
  createdAt: string;
  
  sender?: User;
  recipient?: User;
}
