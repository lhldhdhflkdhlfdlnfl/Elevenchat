
export interface LoginRecord {
  timestamp: number;
  device: string;
  ip?: string;
  location?: string;
  success: boolean;
  action?: string;
}

export interface SearchLog {
  id: string;
  userId: string;
  searchTerm: string;
  timestamp: number;
  resultsCount: number;
  type: 'contact' | 'message' | 'global';
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: any;
  timestamp: number;
  ip?: string;
}

export interface User {
  id: string;
  phoneNumber: string;
  name: string;
  avatar?: string;
  about?: string;
  password?: string;
  isOnline: boolean;
  lastSeen?: number | Date;
  isAi?: boolean;
  aiUrl?: string;
  createdAt?: number;
  
  securityPin?: string;
  isOwner?: boolean;
  isVerified?: boolean;
  deviceId?: string;
  loginHistory?: LoginRecord[];
  
  privacy?: {
    lastSeen: 'everyone' | 'contacts' | 'nobody';
    profilePhoto: 'everyone' | 'contacts' | 'nobody';
    status: 'everyone' | 'contacts' | 'nobody';
    readReceipts: boolean;
    typingIndicator: boolean;
  };
  
  admin?: {
    canViewAnalytics: boolean;
    canMonitorChats: boolean;
    canDeleteUsers: boolean;
    canSendBroadcast: boolean;
    canExportData: boolean;
  };
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'document' | 'voice' | 'system';
  timestamp: number;
  status: 'sent' | 'delivered' | 'read';
  
  receiverId?: string; 
  encrypted?: boolean;
  encryptionKey?: string; 
  canBeDecryptedBy?: string[]; 
  
  isSelfDestruct?: boolean;
  selfDestructTime?: number;
  viewOnce?: boolean;
  
  audioUrl?: string;
  duration?: number;
  fileSize?: number;
  fileName?: string;
  fileType?: string;
  thumbnailUrl?: string;
  fileUrl?: string;
  reactions?: Record<string, string>;
}

export interface Chat {
  id: string;
  participants: string[]; 
  lastMessage?: Message;
  messages?: Message[]; 
  unreadCount: number;
  isGroup: boolean;
  groupName?: string;
  groupAvatar?: string;
  timestamp?: number;
  createdAt?: number;
  createdBy?: string;
}

export interface Status {
  id: string;
  userId: string;
  type: 'text' | 'image' | 'video';
  content: string;
  timestamp: number;
  expiresAt: number;
  viewers: string[];
}

export interface Call {
  id: string;
  participants: string[];
  callerId: string;
  type: 'voice' | 'video';
  timestamp: number;
  duration?: number;
  status: 'missed' | 'completed' | 'declined' | 'outgoing' | 'ringing' | 'active';
}

export interface SignalingMessage {
  id: string;
  from: string;
  to: string;
  type: 'offer' | 'answer' | 'candidate' | 'hangup' | 'reject';
  payload: any;
  timestamp: number;
}

export interface VoiceMessageData {
  audioBlob: Blob;
  duration: number;
  waveform?: number[];
}

export enum AppView {
  AUTH = 'AUTH',
  MAIN = 'MAIN',
}
