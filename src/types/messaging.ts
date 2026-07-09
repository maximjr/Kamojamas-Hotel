export type ConversationStatus = 'OPEN' | 'PENDING' | 'WAITING_FOR_GUEST' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'ARCHIVED';
export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Attachment {
  url: string;
  name: string;
  type: string;
  size: number;
}

export interface Conversation {
  id: string; // Document ID
  conversationId: string; // Usually same as id
  reservationId?: string | null;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  assignedStaffId?: string | null;
  assignedStaffName?: string | null;
  priority: PriorityLevel;
  status: ConversationStatus;
  createdAt: any; // Firestore Timestamp
  updatedAt: any;
  lastMessage: string;
  lastMessageAt: any;
  lastSender: string;
  lastReadByGuest: any;
  lastReadByAdmin: any;
  unreadGuest: number;
  unreadAdmin: number;
  typing?: Record<string, any>; // User ID -> Timestamp of last typing
  isPinned?: boolean;
  isStarred?: boolean;
  draftMessage?: string;
  draftUpdatedAt?: any;
}

export interface Message {
  id: string;
  messageId: string;
  conversationId: string;
  senderId: string;
  senderRole: 'GUEST' | 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'STAFF' | 'SYSTEM';
  senderName: string;
  messageType: 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'SYSTEM' | 'ACTION';
  message: string;
  attachments: Attachment[];
  createdAt: any;
  edited: boolean;
  editedAt?: any;
  deleted: boolean;
  isInternalNote?: boolean;
  status?: 'SENT' | 'DELIVERED' | 'SEEN';
  seenAt?: any;
  deliveryStatus: 'PENDING' | 'DELIVERED' | 'FAILED';
  readBy: string[]; // User IDs
}

export interface Notification {
  id: string;
  userId: string;
  type: 'NEW_MESSAGE' | 'CONVERSATION_ASSIGNED' | 'CONVERSATION_RESOLVED' | 'SYSTEM';
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: any;
}

export interface MessagingAuditLog {
  id: string;
  conversationId: string;
  action: 'REPLY_SENT' | 'CONVERSATION_ASSIGNED' | 'CONVERSATION_CLOSED' | 'MESSAGE_EDITED' | 'MESSAGE_DELETED' | 'ATTACHMENT_UPLOADED' | 'STATUS_CHANGED' | 'CONVERSATION_CREATED';
  actorId: string;
  actorRole: string;
  actorName: string;
  details: string;
  createdAt: any;
}
