import { db, storage } from '../lib/firebase';
import { collection, doc, addDoc, updateDoc, getDoc, getDocs, query, where, orderBy, onSnapshot, serverTimestamp, setDoc, limit, startAfter, deleteField, writeBatch, increment } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Conversation, Message, Notification, MessagingAuditLog, Attachment } from '../types/messaging';

const CONVERSATIONS_COLLECTION = 'conversations';
const MESSAGES_COLLECTION = 'messages';
const NOTIFICATIONS_COLLECTION = 'notifications';
const AUDIT_LOGS_COLLECTION = 'messagingAuditLogs';

// --- CONVERSATIONS ---

export const getGuestConversations = (guestId: string, callback: (conversations: Conversation[]) => void) => {
  const q = query(
    collection(db, CONVERSATIONS_COLLECTION),
    where('guestId', '==', guestId)
  );
  
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data({ serverTimestamps: 'estimate' }) } as Conversation));
    // Sort manually by updatedAt desc
    data.sort((a, b) => {
      const aTime = (typeof a.updatedAt?.toMillis === 'function') ? a.updatedAt.toMillis() : Date.now();
      const bTime = (typeof b.updatedAt?.toMillis === 'function') ? b.updatedAt.toMillis() : Date.now();
      return bTime - aTime;
    });
    callback(data);
  }, (error) => {
    console.warn("Error listening to guest conversations:", error);
  });
};

export const getAdminConversations = (callback: (conversations: Conversation[]) => void) => {
  const q = query(
    collection(db, CONVERSATIONS_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(100) // Added limit to prevent unbounded query
  );
  
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data({ serverTimestamps: 'estimate' }) } as Conversation));
    callback(data);
  }, (error) => {
    console.warn("Error listening to admin conversations:", error);
  });
};

export const createConversation = async (data: Partial<Conversation>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, CONVERSATIONS_COLLECTION), {
      ...data,
      conversationId: '',
      status: 'OPEN',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      unreadGuest: 0,
      unreadAdmin: 1,
    });
    
    try { await updateDoc(docRef, { conversationId: docRef.id }); } catch (e) { console.warn('createConv update fail', e); }
    
    logMessagingAction({
        conversationId: docRef.id,
        action: 'CONVERSATION_CREATED',
        actorId: data.guestId || 'system',
        actorRole: 'GUEST',
        actorName: data.guestName || 'Guest',
        details: 'Conversation created'
    });
    
    return docRef.id;
  } catch (error) {
    console.error("Failed to create conversation:", error);
    throw error;
  }
};

export const updateConversation = async (conversationId: string, data: Partial<Conversation>, actorId?: string, actorName?: string) => {
  const docRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });

  if (data.status === 'CLOSED' || data.status === 'RESOLVED') {
      logMessagingAction({
          conversationId,
          action: 'CONVERSATION_CLOSED',
          actorId: actorId || 'system',
          actorRole: 'ADMIN',
          actorName: actorName || 'System',
          details: `Conversation status updated to ${data.status}`
      });
  } else if (data.assignedStaffId) {
      logMessagingAction({
          conversationId,
          action: 'CONVERSATION_ASSIGNED',
          actorId: actorId || 'system',
          actorRole: 'ADMIN',
          actorName: actorName || 'System',
          details: `Conversation assigned to ${data.assignedStaffName}`
      });
  }
};

export const setTypingStatus = async (conversationId: string, userId: string, isTyping: boolean) => {
  try {
    const docRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    if (isTyping) {
      await updateDoc(docRef, {
        [`typing.${userId}`]: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        [`typing.${userId}`]: deleteField(),
      });
    }
  } catch (e) {
    console.warn('typing update fail', e);
  }
};

// --- MESSAGES ---

export const getMessages = (conversationId: string, callback: (messages: Message[]) => void, messageLimit: number = 50) => {
  const q = query(
    collection(db, MESSAGES_COLLECTION),
    where('conversationId', '==', conversationId)
    // removed orderBy and limit to prevent composite index FAILED_PRECONDITION error
  );
  
  return onSnapshot(q, (snapshot) => {
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data({ serverTimestamps: 'estimate' }) } as Message));
    data.sort((a, b) => {
      const aTime = (typeof a.createdAt?.toMillis === 'function') ? a.createdAt.toMillis() : Date.now();
      const bTime = (typeof b.createdAt?.toMillis === 'function') ? b.createdAt.toMillis() : Date.now();
      return aTime - bTime;
    });
    callback(data);
  }, (error) => {
    console.warn("Error listening to messages:", error);
  });
};

export const sendMessage = async (conversationId: string, data: Partial<Message>) => {
  try {
    const batch = writeBatch(db);
    
    // Create new message ref with auto-id
    const msgRef = doc(collection(db, MESSAGES_COLLECTION));
    const msgData = {
      ...data,
      conversationId,
      messageId: msgRef.id,
      messageType: data.messageType || 'TEXT',
      createdAt: serverTimestamp(),
      edited: false,
      deleted: false,
      readBy: [data.senderId],
      status: 'SENT',
      deliveryStatus: 'DELIVERED',
    };
    batch.set(msgRef, msgData);
    
    // Update conversation
    const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    
    const unreadAdminInc = data.senderRole === 'GUEST' ? 1 : 0;
    const unreadGuestInc = data.senderRole === 'GUEST' ? 0 : 1;
    
    batch.update(convRef, {
      lastMessage: data.message || (data.attachments && data.attachments.length > 0 ? 'Attachment' : ''),
      lastMessageAt: serverTimestamp(),
      lastSender: data.senderId,
      updatedAt: serverTimestamp(),
      ...(unreadAdminInc > 0 && { unreadAdmin: increment(1) }),
      ...(unreadGuestInc > 0 && { unreadGuest: increment(1) }),
      [`typing.${data.senderId}`]: deleteField(),
    });
    
    // Create notification
    const notifRef = doc(collection(db, NOTIFICATIONS_COLLECTION));
    if (data.senderRole === 'GUEST') {
      batch.set(notifRef, {
        type: 'ADMIN',
        userId: 'ALL_ADMINS',
        roles: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'RECEPTIONIST'],
        message: `New message from ${data.senderName}: "${data.message?.slice(0, 50)}${data.message && data.message.length > 50 ? '...' : ''}"`,
        conversationId,
        createdAt: serverTimestamp(),
        read: false
      });
    } else if (data.senderRole === 'ADMIN' || data.senderRole === 'STAFF') {
      const convSnap = await getDoc(convRef);
      const guestId = convSnap.data()?.guestId;
      if (guestId) {
        batch.set(notifRef, {
          type: 'GUEST',
          userId: guestId,
          message: `Concierge: "${data.message?.slice(0, 50)}${data.message && data.message.length > 50 ? '...' : ''}"`,
          conversationId,
          createdAt: serverTimestamp(),
          read: false
        });
      }
    }
    
    await batch.commit();
    
    if (data.senderRole !== 'GUEST') {
        logMessagingAction({
            conversationId,
            action: 'REPLY_SENT',
            actorId: data.senderId || 'unknown',
            actorRole: data.senderRole || 'STAFF',
            actorName: data.senderName || 'unknown',
            details: `Replied to conversation ${conversationId}`
        });
    }
    
    return msgRef.id;
  } catch (error) {
    console.error("Failed to send message:", error);
    throw error;
  }
};

export const markConversationRead = async (conversationId: string, role: 'GUEST' | 'ADMIN', userId: string) => {
  try {
    const batch = writeBatch(db);
    const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
    
    if (role === 'GUEST') {
      batch.update(convRef, { unreadGuest: 0, lastReadByGuest: serverTimestamp() });
    } else {
      batch.update(convRef, { unreadAdmin: 0, lastReadByAdmin: serverTimestamp() });
    }
    
    // We can't do array-contains-not easily in Firebase, so we get the last 20 messages and update them
    const unreadQ = query(
      collection(db, MESSAGES_COLLECTION),
      where('conversationId', '==', conversationId)
    );
    
    const snap = await getDocs(unreadQ);
    let updateCount = 0;
    
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.senderRole !== role && !data.readBy?.includes(userId)) {
        batch.update(docSnap.ref, { 
          readBy: [...(data.readBy || []), userId],
          status: 'SEEN',
          seenAt: serverTimestamp()
        });
        updateCount++;
      }
    });
    
    // Only commit if there is an update to conv or msgs
    await batch.commit();
  } catch (error) {
    console.warn("Could not update message read status:", error);
  }
};

export const getConversationByReservationId = async (reservationId: string): Promise<Conversation | null> => {
  const q = query(
    collection(db, CONVERSATIONS_COLLECTION),
    where('reservationId', '==', reservationId),
    limit(1)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as Conversation;
};

// --- FILE UPLOAD ---

export const uploadAttachment = async (file: File): Promise<Attachment> => {
  const storageRef = ref(storage, `messages/attachments/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  
  return {
    url,
    name: file.name,
    type: file.type,
    size: file.size
  };
};

// --- SMART FEATURES ---

export const editMessage = async (messageId: string, newMessage: string, actorId: string, actorName: string) => {
  const msgRef = doc(db, MESSAGES_COLLECTION, messageId);
  await updateDoc(msgRef, {
    message: newMessage,
    edited: true,
    editedAt: serverTimestamp()
  });

  const msgSnap = await getDoc(msgRef);
  const conversationId = msgSnap.data()?.conversationId;

  logMessagingAction({
    conversationId,
    action: 'MESSAGE_EDITED',
    actorId,
    actorRole: 'STAFF', // Simplification, could be GUEST
    actorName,
    details: `Message ${messageId} edited`
  });
};

export const deleteMessage = async (messageId: string, actorId: string, actorName: string) => {
  const msgRef = doc(db, MESSAGES_COLLECTION, messageId);
  await updateDoc(msgRef, {
    deleted: true,
    message: 'This message was deleted'
  });

  const msgSnap = await getDoc(msgRef);
  const conversationId = msgSnap.data()?.conversationId;

  logMessagingAction({
    conversationId,
    action: 'MESSAGE_DELETED',
    actorId,
    actorRole: 'STAFF',
    actorName,
    details: `Message ${messageId} deleted`
  });
};

export const togglePin = async (conversationId: string, isPinned: boolean) => {
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(convRef, { isPinned });
};

export const toggleStar = async (conversationId: string, isStarred: boolean) => {
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(convRef, { isStarred });
};

export const saveDraft = async (conversationId: string, draftMessage: string) => {
  const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await updateDoc(convRef, { 
    draftMessage,
    draftUpdatedAt: serverTimestamp()
  });
};

// --- AUTOMATION ---

const logMessagingAction = async (actionData: Partial<MessagingAuditLog>) => {
  await addDoc(collection(db, AUDIT_LOGS_COLLECTION), {
    ...actionData,
    createdAt: serverTimestamp(),
  });
};
