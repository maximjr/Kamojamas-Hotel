import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getAdminConversations, getMessages, sendMessage, updateConversation, markConversationRead, setTypingStatus, togglePin, toggleStar, saveDraft, deleteMessage, editMessage, getConversationByReservationId } from '../../services/messagingService';
import { Conversation, Message, ConversationStatus, PriorityLevel, Attachment } from '../../types/messaging';
import { MessageSquare, Search, Filter, Clock, CheckCircle, AlertCircle, Send, User, ChevronDown, Paperclip, Loader2, Pin, Star, Trash2, Edit2, ExternalLink, Calendar, Info, BarChart2 } from 'lucide-react';
import { uploadAttachment } from '../../services/messagingService';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

export default function MessagesTab({ onJumpToReservation }: { onJumpToReservation?: (id: string) => void }) {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isInternal, setIsInternal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReservation, setSelectedReservation] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const draftTimerRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  useEffect(() => {
    const unsubscribe = getAdminConversations((data) => {
      setConversations(data);
      setSelectedConversation(prev => {
        if (prev) {
          const updated = data.find(c => c.id === prev.id);
          if (updated) return updated;
        }
        return prev;
      });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      let scrollTimer: any;
      const unsubscribe = getMessages(selectedConversation.id, (data) => {
        setMessages(data);
        if (scrollTimer) clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      });
      markConversationRead(selectedConversation.id, 'ADMIN', user?.uid || '').catch(e => console.warn('markRead error', e));
      
      setNewMessage(selectedConversation.draftMessage || '');
      
      // Fetch reservation details
      if (selectedConversation.reservationId) {
        getDoc(doc(db, 'reservations', selectedConversation.reservationId)).then(snap => {
          if (snap.exists()) setSelectedReservation({ id: snap.id, ...snap.data() });
        });
      } else {
        setSelectedReservation(null);
      }

      return () => {
        unsubscribe();
        if (typeof scrollTimer !== 'undefined' && scrollTimer) clearTimeout(scrollTimer);
      };
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    return () => { if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current); };
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (selectedConversation && newMessage !== (selectedConversation.draftMessage || '')) {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      draftTimerRef.current = setTimeout(() => {
        saveDraft(selectedConversation.id, newMessage);
      }, 2000);
    }
    return () => { if (draftTimerRef.current) clearTimeout(draftTimerRef.current); };
  }, [newMessage, selectedConversation?.id]);

  
  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (selectedConversation && user) {
      if (!typingTimeoutRef.current) {
        setTypingStatus(selectedConversation.id, user.uid, true).catch(console.warn);
      } else {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        setTypingStatus(selectedConversation.id, user.uid, false).catch(console.warn);
        typingTimeoutRef.current = null;
      }, 3000);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB for admins

    setIsUploading(true);
    try {
      const newAttachments: Attachment[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        const file = e.target.files[i];
        
        if (!allowedTypes.includes(file.type)) {
          alert(`File type ${file.type} not allowed.`);
          continue;
        }
        if (file.size > maxSize) {
          alert(`File ${file.name} is too large. Max size is 10MB.`);
          continue;
        }

        const attachment = await uploadAttachment(file);
        newAttachments.push(attachment);
      }
      setAttachments(prev => [...prev, ...newAttachments]);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Failed to upload file.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !selectedConversation) return;

    const messageText = newMessage;
    setNewMessage('');
    setAttachments([]);

    await sendMessage(selectedConversation.id, {
      senderId: user.uid,
      senderRole: 'ADMIN',
      senderName: user.displayName || user.email || 'Admin',
      message: messageText,
      attachments: attachments,
      isInternalNote: isInternal,
    });
    
    if (selectedConversation.status === 'OPEN' || selectedConversation.status === 'WAITING_FOR_GUEST') {
        updateConversation(selectedConversation.id, { status: 'IN_PROGRESS' });
    }
  };

  const handleStatusChange = async (status: ConversationStatus) => {
    if (!selectedConversation) return;
    await updateConversation(selectedConversation.id, { status });
  };

  const handlePriorityChange = async (priority: PriorityLevel) => {
    if (!selectedConversation) return;
    await updateConversation(selectedConversation.id, { priority });
  };
  
  const handleAssignToMe = async () => {
    if (!selectedConversation || !user) return;
    await updateConversation(selectedConversation.id, { 
      assignedStaffId: user.uid,
      assignedStaffName: user.displayName || user.email
    });
  };

  const filteredConversations = conversations.filter(c => {
    const matchesStatus = filterStatus === 'ALL' || c.status === filterStatus;
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      c.guestName.toLowerCase().includes(query) || 
      c.guestEmail.toLowerCase().includes(query) ||
      c.guestPhone.toLowerCase().includes(query) ||
      c.reservationId?.toLowerCase().includes(query) ||
      c.lastMessage.toLowerCase().includes(query) ||
      c.id.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  }).sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  const getStatusColor = (status: ConversationStatus) => {
    switch (status) {
      case 'OPEN': return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS': return 'bg-purple-100 text-purple-800';
      case 'WAITING_FOR_GUEST': return 'bg-orange-100 text-orange-800';
      case 'RESOLVED': return 'bg-green-100 text-green-800';
      case 'CLOSED': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: PriorityLevel) => {
    switch (priority) {
      case 'HIGH':
      case 'URGENT': return 'text-red-600 bg-red-100';
      case 'MEDIUM': return 'text-orange-600 bg-orange-100';
      case 'LOW': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="flex flex-col h-full gap-4">
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-gray-500 text-xs font-medium">Open Conversations</h3>
            <p className="text-2xl font-bold text-gray-900">{conversations.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-gray-500 text-xs font-medium">Unread Messages</h3>
            <p className="text-2xl font-bold text-red-600">{conversations.reduce((acc, c) => acc + c.unreadAdmin, 0)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-gray-500 text-xs font-medium">Resolved Today</h3>
            <p className="text-2xl font-bold text-green-600">{conversations.filter(c => c.status === 'RESOLVED' && c.updatedAt?.toDate() > new Date(new Date().setHours(0,0,0,0))).length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-gray-500 text-xs font-medium">My Workload</h3>
            <p className="text-2xl font-bold text-blue-600">{conversations.filter(c => c.assignedStaffId === user?.uid && (c.status === 'OPEN' || c.status === 'IN_PROGRESS')).length}</p>
        </div>
    </div>
    <div className="flex h-[calc(100vh-18rem)] bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
      {/* Sidebar: Conversation List */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col bg-gray-50">
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-lg font-semibold mb-4 flex items-center">
            <MessageSquare size={20} className="mr-2 text-oxblood" />
            Inbox
            <span className="ml-2 bg-oxblood text-white text-xs px-2 py-0.5 rounded-full">
              {conversations.filter(c => c.unreadAdmin > 0).length}
            </span>
          </h2>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-oxblood"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {['ALL', 'OPEN', 'IN_PROGRESS', 'WAITING_FOR_GUEST', 'RESOLVED'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                    filterStatus === status 
                      ? 'bg-oxblood text-white' 
                      : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {status.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="text-center p-8 text-gray-500">
              <MessageSquare className="mx-auto text-gray-300 mb-2" size={32} />
              <p className="text-sm">No conversations found.</p>
            </div>
          ) : (
            filteredConversations.map(conv => (
              <div 
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className={`p-4 border-b border-gray-200 cursor-pointer transition-colors hover:bg-white ${
                  selectedConversation?.id === conv.id ? 'bg-white border-l-4 border-l-oxblood' : ''
                } ${conv.unreadAdmin > 0 ? 'bg-blue-50' : ''}`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-medium text-sm text-gray-900 truncate pr-2 flex items-center gap-1">
                    {conv.isPinned && <Pin size={12} className="text-oxblood fill-oxblood" />}
                    {conv.isStarred && <Star size={12} className="text-gold fill-gold" />}
                    {conv.guestName}
                  </h4>
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {conv.updatedAt?.toDate().toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${getStatusColor(conv.status)}`}>
                    {conv.status.replace(/_/g, ' ')}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${getPriorityColor(conv.priority)}`}>
                    {conv.priority}
                  </span>
                  {conv.unreadAdmin > 0 && (
                    <span className="bg-oxblood text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-auto">
                      New
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600 truncate">{conv.lastMessage}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content: Chat Interface */}
      <div className="w-2/3 flex flex-col bg-white">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 flex justify-between items-start bg-gray-50">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900 truncate">
                    {selectedConversation.guestName}
                  </h3>
                  <button onClick={() => togglePin(selectedConversation.id, !selectedConversation.isPinned)} className={`p-1 rounded hover:bg-gray-200 transition-colors ${selectedConversation.isPinned ? 'text-oxblood' : 'text-gray-400'}`}>
                    <Pin size={16} className={selectedConversation.isPinned ? 'fill-oxblood' : ''} />
                  </button>
                  <button onClick={() => toggleStar(selectedConversation.id, !selectedConversation.isStarred)} className={`p-1 rounded hover:bg-gray-200 transition-colors ${selectedConversation.isStarred ? 'text-gold' : 'text-gray-400'}`}>
                    <Star size={16} className={selectedConversation.isStarred ? 'fill-gold' : ''} />
                  </button>
                </div>
                <div className="text-sm text-gray-600 flex flex-wrap gap-x-4 gap-y-1 mt-1">
                  <span className="flex items-center gap-1"><Clock size={12} /> Last active: {selectedConversation.updatedAt?.toDate().toLocaleTimeString()}</span>
                  <span>{selectedConversation.guestEmail}</span>
                  {selectedConversation.guestPhone && <span>{selectedConversation.guestPhone}</span>}
                </div>
                
                {selectedReservation && (
                  <div className="mt-3 bg-white border border-gray-200 rounded-lg p-3 shadow-sm max-w-lg">
                    <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                            <Calendar size={14} className="text-oxblood" />
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Reservation Details</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            selectedReservation.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 
                            selectedReservation.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                            {selectedReservation.status}
                        </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <div className="text-xs">
                            <span className="text-gray-400 block">Room</span>
                            <span className="font-medium">{selectedReservation.roomName || 'Standard Room'}</span>
                        </div>
                        <div className="text-xs text-right">
                            <span className="text-gray-400 block">Ref</span>
                            <span className="font-medium">{selectedReservation.bookingNumber || selectedReservation.id.slice(0,8)}</span>
                        </div>
                        <div className="text-xs">
                            <span className="text-gray-400 block">Dates</span>
                            <span className="font-medium">{selectedReservation.checkInDate} - {selectedReservation.checkOutDate}</span>
                        </div>
                        <div className="text-xs text-right">
                            <span className="text-gray-400 block">Guests</span>
                            <span className="font-medium">{selectedReservation.guests} Adults</span>
                        </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between items-center">
                        <span className="text-xs font-medium text-oxblood">{selectedReservation.totalAmount ? `$${selectedReservation.totalAmount}` : 'Payment Pending'}</span>
                        <button 
                            onClick={() => onJumpToReservation && onJumpToReservation(selectedReservation.id)}
                            className="text-[10px] font-bold text-gray-500 hover:text-oxblood flex items-center gap-1"
                        >
                            <ExternalLink size={12} /> VIEW FULL BOOKING
                        </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col items-end gap-2">
                <div className="flex gap-2">
                  <select 
                    value={selectedConversation.status}
                    onChange={(e) => handleStatusChange(e.target.value as ConversationStatus)}
                    className={`text-xs font-medium border-0 rounded px-2 py-1 ${getStatusColor(selectedConversation.status)}`}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_FOR_GUEST">Waiting for Guest</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                  
                  <select
                    value={selectedConversation.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as PriorityLevel)}
                    className={`text-xs font-medium border-0 rounded px-2 py-1 ${getPriorityColor(selectedConversation.priority)}`}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                
                <div className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                  <User size={14} />
                  {selectedConversation.assignedStaffId ? (
                    <span>Assigned to: {selectedConversation.assignedStaffName}</span>
                  ) : (
                    <button 
                      onClick={handleAssignToMe}
                      className="text-oxblood hover:underline font-medium"
                    >
                      Assign to me
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
              {messages.map((msg) => {
                const isAdminMsg = msg.senderRole !== 'GUEST';
                if (msg.isInternalNote && !isAdminMsg) return null; // Defensive check

                return (
                  <div key={msg.id} className={`group flex flex-col max-w-[80%] ${isAdminMsg ? 'self-end items-end ml-auto' : 'self-start items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-700">{msg.senderName} {msg.isInternalNote && <span className="text-[10px] bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded ml-2">Internal</span>}</span>
                      <span className="text-[10px] text-gray-400">
                        {msg.createdAt?.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                      {isAdminMsg && !msg.deleted && (
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => {
                                  const edited = prompt('Edit message:', msg.message);
                                  if (edited && edited !== msg.message) editMessage(msg.id, edited, user?.uid || '', user?.displayName || 'Admin');
                              }} className="p-1 text-gray-400 hover:text-blue-500"><Edit2 size={10} /></button>
                              <button onClick={() => {
                                  if (confirm('Delete this message?')) deleteMessage(msg.id, user?.uid || '', user?.displayName || 'Admin');
                              }} className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={10} /></button>
                          </div>
                      )}
                    </div>
                    <div className={`p-3 rounded-lg shadow-sm ${
                      isAdminMsg 
                        ? (msg.isInternalNote ? 'bg-amber-100 text-amber-900 border-amber-200 border rounded-tr-none' : 'bg-oxblood text-white rounded-tr-none') 
                        : 'bg-gray-100 text-gray-900 border border-gray-200 rounded-tl-none'
                    } ${msg.deleted ? 'italic text-gray-400' : ''}`}>
                      {msg.message}
                      {msg.edited && <span className="text-[9px] block mt-1 opacity-50">(edited)</span>}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.attachments.map((att, i) => (
                            <a key={i} href={att.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs bg-black/5 hover:bg-black/10 p-2 rounded transition-colors break-all">
                              <Paperclip size={12} />
                              {att.name}
                            </a>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-end gap-1 mt-1 opacity-70">
                         {isAdminMsg && <span className="text-[10px]">{msg.status === 'SEEN' ? 'Seen' : msg.status === 'DELIVERED' ? 'Delivered' : 'Sent'}</span>}
                      </div>

                    </div>
                  </div>
                );
              })}
              
              {selectedConversation?.typing && Object.entries(selectedConversation.typing).map(([id, time]) => {
                  if (id === user?.uid) return null;
                  const typingTime = time?.toDate?.()?.getTime() || 0;
                  if (Date.now() - typingTime > 5000) return null;
                  return (
                      <div key={id} className="text-xs text-gray-500 italic mt-2 self-start bg-gray-100 p-2 rounded-lg rounded-tl-none">
                          Guest is typing...
                      </div>
                  );
              })}
              <div ref={messagesEndRef} />

            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <form onSubmit={handleSend} className="flex gap-2">
                
                <div className="flex-1 border border-gray-300 rounded-md focus-within:ring-2 focus-within:ring-oxblood focus-within:border-transparent overflow-hidden bg-white">
                    {attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2 p-2 border-b border-gray-100 bg-gray-50">
                            {attachments.map((att, i) => (
                                <div key={i} className="flex items-center gap-1 bg-white border border-gray-200 text-xs px-2 py-1 rounded">
                                    <span className="truncate max-w-[150px]">{att.name}</span>
                                    <button type="button" onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700 ml-1">
                                        &times;
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="flex items-center">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={handleMessageChange}
                            placeholder="Reply to guest..."
                            className="flex-1 px-4 py-3 focus:outline-none text-sm bg-transparent"
                        />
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
                            className="p-2 text-gray-400 hover:text-oxblood transition-colors mr-2"
                        >
                            {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Paperclip size={18} />}
                        </button>
                    </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsInternal(!isInternal)}
                  className={`px-3 py-2 rounded-md transition-colors text-xs font-medium border ${isInternal ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-gray-100 border-gray-300 text-gray-600 hover:bg-gray-200'}`}
                >
                  Internal Note
                </button>
                <button
                  type="submit"
                  disabled={!newMessage.trim() && attachments.length === 0}
                  className={`${isInternal ? 'bg-amber-500 hover:bg-amber-600' : 'bg-oxblood hover:bg-oxblood/90'} text-white px-6 py-2 rounded-md disabled:opacity-50 transition-colors flex items-center gap-2`}
                >
                  <Send size={18} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageSquare size={48} className="mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-600">No conversation selected</h3>
            <p className="text-sm">Select a conversation from the inbox to view details</p>
          </div>
        )}
      </div>
    </div>
</div>
  );
}
