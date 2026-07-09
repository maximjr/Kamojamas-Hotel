import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Paperclip, Plane, Clock, ConciergeBell, Loader2, Star, Trash2, Edit2, Calendar } from 'lucide-react';
import { uploadAttachment, getGuestConversations, createConversation, getMessages, sendMessage, markConversationRead, setTypingStatus, saveDraft, toggleStar, deleteMessage, editMessage } from '../services/messagingService';
import { Attachment, Conversation, Message } from '../types/messaging';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';

export default function GuestMessagingWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const draftTimerRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (user && user.uid) {
      const unsubscribe = getGuestConversations(user.uid, (data) => {
        setConversations(data);
        setActiveConversation(prev => {
          if (data.length > 0 && !prev) return data[0];
          if (prev) {
            const updated = data.find(c => c.id === prev.id);
            if (updated) return updated;
          }
          return prev;
        });
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    if (activeConversation) {
      let scrollTimer: any;
      const unsubscribe = getMessages(activeConversation.id, (data) => {
        console.log('[GuestMessagingWidget] onSnapshot updated messages:', data.length, 'messages');

        setMessages(data);
        if (scrollTimer) clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      });
      markConversationRead(activeConversation.id, 'GUEST', user?.uid || '').catch(e => console.warn('markRead error', e));
      
      setNewMessage(activeConversation.draftMessage || '');

      // Fetch reservation info
      if (activeConversation.reservationId) {
        getDoc(doc(db, 'reservations', activeConversation.reservationId)).then(snap => {
          if (snap.exists()) setSelectedReservation(snap.data());
        });
      }

      return () => {
        unsubscribe();
        if (typeof scrollTimer !== 'undefined' && scrollTimer) clearTimeout(scrollTimer);
      };
    }
  }, [activeConversation?.id]);

  useEffect(() => {
    return () => { if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current); };
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (activeConversation && newMessage !== (activeConversation.draftMessage || '')) {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      draftTimerRef.current = setTimeout(() => {
        saveDraft(activeConversation.id, newMessage);
      }, 2000);
    }
    return () => { if (draftTimerRef.current) clearTimeout(draftTimerRef.current); };
  }, [newMessage, activeConversation?.id]);

  
  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (activeConversation && user) {
      if (!typingTimeoutRef.current) {
        setTypingStatus(activeConversation.id, user.uid, true).catch(console.warn);
      } else {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        setTypingStatus(activeConversation.id, user.uid, false).catch(console.warn);
        typingTimeoutRef.current = null;
      }, 3000);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    setIsUploading(true);
    try {
      const newAttachments: Attachment[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        
        if (!allowedTypes.includes(file.type)) {
          alert(`File type ${file.type} not allowed. Please upload Images or PDFs.`);
          continue;
        }
        if (file.size > maxSize) {
          alert(`File ${file.name} is too large. Max size is 5MB.`);
          continue;
        }

        const attachment = await uploadAttachment(file);
        newAttachments.push(attachment);
      }
      setAttachments(prev => [...prev, ...newAttachments]);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to upload file. Please try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    const messageText = newMessage;
    setNewMessage('');
    setAttachments([]);

    let convId = activeConversation?.id;
    if (!convId) {
      let reservationId = null;
      try {
        const resQuery = query(
          collection(db, 'reservations'),
          where('userId', '==', user.uid)
        );
        const resSnapshot = await getDocs(resQuery);
        if (!resSnapshot.empty) {
          const sortedDocs = resSnapshot.docs.sort((a, b) => {
            const aTime = a.data().createdAt?.toMillis() || 0;
            const bTime = b.data().createdAt?.toMillis() || 0;
            return bTime - aTime;
          });
          reservationId = sortedDocs[0].id;
        }
      } catch (error) {
        console.error("Error fetching reservation", error);
      }

      try {
        convId = await createConversation({
          guestId: user.uid,
          guestName: user.displayName || user.email || 'Guest',
          guestEmail: user.email || '',
          guestPhone: '',
          priority: 'MEDIUM',
          reservationId,
        });
      } catch (e) { console.warn('Failed to create conv', e); return; }
    }

    try {
      console.log('[GuestMessagingWidget] Sending message via Firestore write...');
      await sendMessage(convId, {
        senderId: user.uid,
        senderRole: 'GUEST',
        senderName: user.displayName || user.email || 'Guest',
        message: messageText,
        attachments: attachments,
      });
    } catch (error) {
      console.warn('Failed to send message', error);
    }
  };

  if (!user) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!isOpen && (
        <button
          aria-label="Open messaging widget"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(true)}
          className="bg-gold text-oxblood p-4 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-110 border border-white"
        >
          <MessageCircle size={28} />
          {conversations.reduce((acc, c) => acc + c.unreadGuest, 0) > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full h-5 w-5 flex items-center justify-center border-2 border-white font-bold">
              {conversations.reduce((acc, c) => acc + c.unreadGuest, 0)}
            </span>
          )}
        </button>
      )}

      {isOpen && (
        <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-2xl w-80 sm:w-[400px] h-[500px] sm:h-[600px] flex flex-col overflow-hidden border border-gray-100 ring-1 ring-black/5"
        >
          <div className="bg-oxblood text-white p-4 flex justify-between items-center shadow-lg relative z-10">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center border border-white/30 backdrop-blur-sm">
                    <ConciergeBell size={20} className="text-gold" />
                </div>
                <div>
                    <h3 className="font-bold text-sm leading-none">Luxury Concierge</h3>
                    <p className="text-[10px] text-white/60 mt-1 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span> Always available
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-1">
                {activeConversation && (
                    <button onClick={() => toggleStar(activeConversation.id, !activeConversation.isStarred)} className={`p-1.5 rounded-full hover:bg-white/10 ${activeConversation.isStarred ? 'text-gold' : 'text-white/60'}`}>
                        <Star size={18} className={activeConversation.isStarred ? 'fill-gold' : ''} />
                    </button>
                )}
                <button onClick={() => setIsOpen(false)} aria-label="Close messaging widget" className="p-1.5 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                    <X size={20} />
                </button>
            </div>
          </div>

          {activeConversation?.reservationId && selectedReservation && (
              <div className="bg-gray-100 border-b border-gray-200 px-4 py-2 flex items-center justify-between text-[11px] font-medium text-gray-600">
                  <div className="flex items-center gap-2">
                      <Calendar size={12} className="text-oxblood" />
                      <span>{selectedReservation.roomName} (Ref: {selectedReservation.bookingNumber || activeConversation.reservationId.slice(0,8)})</span>
                  </div>
                  <span className="bg-oxblood/10 text-oxblood px-1.5 py-0.5 rounded uppercase tracking-tighter">Stay Confirmed</span>
              </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 bg-white flex flex-col gap-4 custom-scrollbar">
            {messages.filter(m => !m.isInternalNote).length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 space-y-4 px-4 py-12">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                    <MessageCircle size={32} className="text-oxblood/20" />
                </div>
                <div>
                    <p className="font-serif text-lg text-oxblood">Awaiting Your Inquiry</p>
                    <p className="text-xs mt-1 text-gray-400">How may our team assist your stay today?</p>
                </div>
              </div>
            ) : (
              messages.filter(m => !m.isInternalNote).map((msg) => {
                const isMine = msg.senderId === user.uid;
                if (msg.deleted) {
                    return (
                        <div key={msg.id} className={`text-[10px] text-gray-400 italic mb-2 ${isMine ? 'text-right' : 'text-left'}`}>
                            Message was deleted
                        </div>
                    );
                }
                return (
                  <div key={msg.id} className={`group flex flex-col max-w-[85%] ${isMine ? 'self-end items-end' : 'self-start items-start'}`}>
                    <div className="flex items-center gap-2 mb-1 px-1">
                        {!isMine && <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">{msg.senderName}</span>}
                        <span className="text-[9px] text-gray-300">
                             {msg.createdAt?.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                        {isMine && (
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => {
                                    const edited = prompt('Edit message:', msg.message);
                                    if (edited && edited !== msg.message) editMessage(msg.id, edited, user?.uid || '', user?.displayName || 'Guest');
                                }} className="p-0.5 text-gray-300 hover:text-blue-500"><Edit2 size={10} /></button>
                                <button onClick={() => {
                                    if (confirm('Delete this message?')) deleteMessage(msg.id, user?.uid || '', user?.displayName || 'Guest');
                                }} className="p-0.5 text-gray-300 hover:text-red-500"><Trash2 size={10} /></button>
                            </div>
                        )}
                    </div>
                    <div className={`p-3 rounded-2xl shadow-sm ${isMine ? 'bg-oxblood text-white rounded-tr-none' : 'bg-gray-50 border border-gray-100 text-gray-800 rounded-tl-none'}`}>
                      <p className="text-sm leading-relaxed">{msg.message}</p>
                      {msg.edited && <span className="text-[8px] block mt-1 opacity-40">(edited)</span>}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-2 grid grid-cols-1 gap-1">
                          {msg.attachments.map((att, i) => (
                            <a key={i} href={att.url} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 text-[10px] p-2 rounded transition-colors break-all ${isMine ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-black/5 hover:bg-black/10 text-gray-600'}`}>
                              <Paperclip size={12} className="flex-shrink-0" />
                              <span className="truncate">{att.name}</span>
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-end gap-1 mt-1 opacity-50">
                         {isMine && <span className="text-[9px] font-medium uppercase tracking-tighter">{msg.status === 'SEEN' ? 'Seen' : msg.status === 'DELIVERED' ? 'Delivered' : 'Sent'}</span>}
                      </div>

                    </div>
                  </div>
                );
              })
            )}
            
              {activeConversation?.typing && Object.entries(activeConversation.typing).map(([id, time]) => {
                  if (id === user?.uid) return null;
                  const typingTime = time?.toDate?.()?.getTime() || 0;
                  if (Date.now() - typingTime > 5000) return null;
                  return (
                      <div key={id} className="text-[10px] text-gray-400 italic mt-2 self-start bg-gray-50 px-3 py-2 rounded-full flex items-center gap-2">
                          <div className="flex gap-0.5">
                              <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></span>
                              <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                              <span className="w-1 h-1 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                          </div>
                          Concierge is typing...
                      </div>
                  );
              })}
              <div ref={messagesEndRef} />

          </div>

          <div className="p-4 bg-gray-50/50 border-t border-gray-100">
            {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                    {attachments.map((att, i) => (
                        <div key={i} className="flex items-center gap-1.5 bg-white border border-gray-200 text-[10px] pl-2 pr-1 py-1 rounded-full shadow-sm">
                            <span className="truncate max-w-[80px] font-medium text-gray-600">{att.name}</span>
                            <button type="button" onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="w-4 h-4 rounded-full bg-gray-100 hover:bg-red-100 hover:text-red-600 flex items-center justify-center text-gray-400 transition-colors">
                                <X size={10} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            <form onSubmit={handleSend} className="flex items-center gap-2 bg-white border border-gray-200 rounded-2xl pl-4 pr-2 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-oxblood/10 focus-within:border-oxblood transition-all">
                <input
                    type="text"
                    aria-label="Message input"
                    value={newMessage}
                    onChange={handleMessageChange}
                    placeholder="Inquire here..."
                    className="flex-1 bg-transparent border-none focus:outline-none text-sm py-1"
                />
                <div className="flex items-center gap-1 border-l border-gray-100 pl-2">
                    <input 
                        type="file" 
                        multiple 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        className="hidden" 
                    />
                    <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="p-2 text-gray-400 hover:text-oxblood transition-colors rounded-full hover:bg-gray-50"
                    >
                        {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Paperclip size={18} />}
                    </button>
                    <button
                        type="submit"
                        aria-label="Send message"
                        disabled={!newMessage.trim() && attachments.length === 0}
                        className="bg-oxblood text-white p-2 rounded-xl disabled:opacity-50 hover:shadow-lg hover:bg-oxblood/90 transition-all active:scale-95"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </form>
          </div>
        </motion.div>
      )}
    </div>
  );
}
