/** Payloads pushed by the backend WebSocket (`/api/v1/ws/chat`). */
export interface WsChannelMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string | null;
  content: string;
  createdAt: string;
}

export interface WsDirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  senderAvatar?: string | null;
  content: string;
  createdAt: string;
}

export interface WsNotification {
  id: string;
  title: string;
  content: string;
  notificationType: string;
  referenceId?: string;
  createdAt: string;
}
