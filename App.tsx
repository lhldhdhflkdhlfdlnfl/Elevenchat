
import React, { useState, useEffect, useRef } from 'react';
import Auth, { ElevenChatLogo } from './components/Auth';
import ChatWindow from './components/ChatWindow';
import AdminDashboard from './components/AdminDashboard';
import PrivacySettings from './components/PrivacySettings';
import CallScreen from './components/CallScreen';
import { User, Chat, Status, Call, SignalingMessage } from './types';
import { StorageService } from './services/storage';
import { GeminiService } from './services/gemini';
import { AdminService } from './services/AdminService';
import { SignalingService } from './services/SignalingService';

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [contacts, setContacts] = useState<Array<{ id: string; name: string; phoneNumber: string; avatar: string }>>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [calls, setCalls] = useState<Call[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'chats' | 'status' | 'calls'>('chats');

  // Call management state
  const [activeCall, setActiveCall] = useState<{
    remoteUser: User;
    type: 'voice' | 'video';
    isIncoming: boolean;
  } | null>(null);

  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  // Profile Edit State
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  // New Group State
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [addContactError, setAddContactError] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const currentUser = StorageService.getCurrentUser();
    if (currentUser) setUser(currentUser);
    StorageService.initialize();
    SignalingService.initialize();
  }, []);

  useEffect(() => {
    if (!user) return;
    
    const onSignal = (msg: SignalingMessage) => {
      if (msg.to === user.id && msg.type === 'offer' && !activeCall) {
        const caller = StorageService.getAllUsers().find(u => u.id === msg.from);
        if (caller) {
          setActiveCall({
            remoteUser: caller,
            type: msg.payload?.type === 'video' ? 'video' : 'voice',
            isIncoming: true
          });
        }
      }
    };

    const unsub = SignalingService.onMessage(onSignal);

    const refreshData = () => {
      setChats(StorageService.getChats(user.id).sort((a,b) => (b.timestamp || 0) - (a.timestamp || 0)));
      setContacts(StorageService.getContacts(user.id));
      setStatuses(StorageService.getStatuses(user.id));
      setCalls(StorageService.getCalls(user.id));
    };
    refreshData();
    window.addEventListener('storage-update', refreshData);
    const interval = setInterval(refreshData, 3000);
    return () => {
      unsub();
      window.removeEventListener('storage-update', refreshData);
      clearInterval(interval);
    };
  }, [user, activeCall]);

  useEffect(() => {
    if (user && showProfileModal) {
      setEditName(user.name);
      setEditPhone(user.phoneNumber);
      setEditAvatarUrl(user.avatar || '');
      setProfileMsg({ text: '', type: '' });
    }
  }, [showProfileModal, user]);

  const handleLogout = () => {
    StorageService.logout();
    setUser(null);
    setSelectedChat(null);
  };

  const startChat = (phoneNumber: string) => {
    if (!user) return;
    const targetUser = StorageService.getUserByPhone(phoneNumber);
    if (!targetUser) {
      alert("This user is not registered on ElevenChat yet.");
      return;
    }
    if (targetUser.id === user.id) {
      alert("You cannot start a chat with yourself.");
      return;
    }
    const chat = StorageService.createChat([user.id, targetUser.id]);
    setSelectedChat(chat);
    setShowNewChatModal(false);
  };

  const handleCreateGroup = () => {
    if (!user || !newGroupName.trim() || selectedGroupMembers.length === 0) {
      alert("Group name and at least one member required.");
      return;
    }
    const group = StorageService.createGroup(newGroupName.trim(), selectedGroupMembers, user.id);
    setSelectedChat(group);
    setShowCreateGroupModal(false);
    setNewGroupName('');
    setSelectedGroupMembers([]);
  };

  const handleAddContact = () => {
    if (!user) return;
    setAddContactError('');
    const cleanPhone = newContactPhone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 11) {
      setAddContactError('Phone number must be exactly 11 digits.');
      return;
    }
    if (AdminService.isPhoneReserved(cleanPhone)) {
      setAddContactError('You cannot add this system account.');
      return;
    }
    try {
      StorageService.addContact(user.id, newContactName.trim(), cleanPhone);
      setContacts(StorageService.getContacts(user.id));
      setShowAddContactModal(false);
      setNewContactName('');
      setNewContactPhone('');
    } catch (e: any) {
      setAddContactError(e.message);
    }
  };

  const handleAddStatus = () => {
      const content = prompt("Enter status text (or image URL):");
      if (content && user) {
          StorageService.addStatus(user.id, 'text', content);
          setStatuses(StorageService.getStatuses(user.id));
      }
  };

  const openMenuAction = (action: string) => {
    setShowMenu(false);
    switch(action) {
      case 'NEW_CHAT': setShowNewChatModal(true); break;
      case 'NEW_GROUP': setShowCreateGroupModal(true); break;
      case 'ADD_CONTACT': setShowAddContactModal(true); break;
      case 'PRIVACY_SETTINGS': setShowPrivacySettings(true); break;
      case 'PROFILE': setShowProfileModal(true); break;
      case 'ABOUT': setShowAboutModal(true); break;
      case 'LOGOUT': handleLogout(); break;
    }
  };

  const handleProfileUpdate = () => {
    if (!user) return;
    setProfileMsg({ text: '', type: '' });
    if (!editName.trim()) return setProfileMsg({ text: 'Name is required', type: 'error' });
    if (!/^\d{11}$/.test(editPhone)) return setProfileMsg({ text: 'Phone must be 11 digits', type: 'error' });
    if (StorageService.isPhoneTaken(editPhone, user.id)) {
      return setProfileMsg({ text: 'Phone number already registered', type: 'error' });
    }
    const updates: Partial<User> = { name: editName, phoneNumber: editPhone, avatar: editAvatarUrl };
    if (newPass) {
      if (AdminService.hashPassword(currentPass) !== user.password) {
        return setProfileMsg({ text: 'Incorrect current password', type: 'error' });
      }
      if (newPass !== confirmPass) {
        return setProfileMsg({ text: 'New passwords do not match', type: 'error' });
      }
      updates.password = AdminService.hashPassword(newPass);
    }
    const updated = StorageService.updateUser(user.id, updates);
    if (updated) {
      setUser(updated);
      setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setTimeout(() => setShowProfileModal(false), 1500);
    }
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) return setProfileMsg({ text: 'Image too large (max 2MB)', type: 'error' });
      const reader = new FileReader();
      reader.onloadend = () => setEditAvatarUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleInitiateCall = (remoteUser: User, type: 'voice' | 'video') => {
    setActiveCall({ remoteUser, type, isIncoming: false });
  };

  if (showSplash) {
    return (
      <div className="fixed inset-0 bg-wa-teal flex flex-col items-center justify-center text-white z-50">
        <ElevenChatLogo className="w-24 h-24 mb-6 animate-pulse" />
        <h1 className="text-3xl font-bold">ElevenChat</h1>
        <p className="mt-2 opacity-80">Messenger of Pakistan 🇵🇰</p>
      </div>
    );
  }

  if (!user) return <Auth onAuthSuccess={setUser} />;

  const getParticipantName = (id: string) => {
      const u = StorageService.getAllUsers().find(x => x.id === id);
      if (!u) return 'Unknown';
      const c = contacts.find(contact => contact.phoneNumber === u.phoneNumber);
      return c ? c.name : u.name;
  };

  return (
    <div className="h-screen w-screen flex bg-[#f0f2f5] md:p-5">
      <div className="flex-1 flex bg-white md:rounded-lg shadow-2xl overflow-hidden max-w-[1600px] mx-auto">
        <div className={`${selectedChat ? 'hidden md:flex' : 'flex'} w-full md:w-[400px] flex-col border-r`}>
          <div className="h-16 bg-[#f0f2f5] px-4 flex items-center justify-between border-b">
            <img src={user.avatar} className="w-10 h-10 rounded-full cursor-pointer hover:opacity-80 transition object-cover" onClick={() => setShowProfileModal(true)} />
            <div className="flex space-x-2 text-gray-600 relative" ref={menuRef}>
              <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-200 rounded-full transition">
                <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
              </button>
              {showMenu && (
                <div className="absolute right-0 top-12 w-48 bg-white rounded-lg shadow-xl py-2 z-50 border origin-top-right">
                  <button onClick={() => openMenuAction('NEW_CHAT')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">New Chat</button>
                  <button onClick={() => openMenuAction('NEW_GROUP')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm font-semibold">New Group</button>
                  <button onClick={() => openMenuAction('ADD_CONTACT')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Add Contact</button>
                  <button onClick={() => openMenuAction('PRIVACY_SETTINGS')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Privacy</button>
                  <button onClick={() => openMenuAction('PROFILE')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">Profile</button>
                  {user.isOwner && <button onClick={() => setShowAdminDashboard(true)} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-wa-teal font-bold">Admin Panel</button>}
                  <button onClick={() => openMenuAction('ABOUT')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">About</button>
                  <div className="h-px bg-gray-200 my-1"></div>
                  <button onClick={() => openMenuAction('LOGOUT')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600 text-sm">Logout</button>
                </div>
              )}
            </div>
          </div>

          <div className="flex border-b bg-white text-gray-500 font-bold text-xs uppercase tracking-widest">
            {['chats', 'status', 'calls'].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-3 transition-colors border-b-2 ${activeTab === tab ? 'text-wa-teal border-wa-teal' : 'border-transparent hover:text-wa-teal'}`}>
                {tab}
              </button>
            ))}
          </div>

          <div className="p-2 bg-white border-b">
            <div className="bg-[#f0f2f5] rounded-lg flex items-center px-3 py-1.5">
              <input type="text" placeholder={`Search ${activeTab}`} className="bg-transparent w-full text-sm outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {activeTab === 'chats' && (
              <>
                {chats.filter(chat => {
                    const otherId = chat.participants.find(p => p !== user.id);
                    const other = StorageService.getAllUsers().find(u => u.id === otherId);
                    return chat.isGroup || (other && !other.isOwner);
                }).map(chat => {
                  let displayName = chat.groupName || 'Unknown Chat';
                  let avatar = chat.groupAvatar || '';

                  if (!chat.isGroup) {
                    const otherId = chat.participants.find(p => p !== user.id);
                    const other = StorageService.getAllUsers().find(u => u.id === otherId);
                    if (!other) return null;
                    const contact = contacts.find(c => c.phoneNumber === other.phoneNumber);
                    displayName = contact ? contact.name : other.name;
                    avatar = other.avatar || '';
                  }

                  return (
                    <div key={chat.id} onClick={() => setSelectedChat(chat)} className={`flex items-center px-4 py-3 cursor-pointer hover:bg-gray-50 border-b ${selectedChat?.id === chat.id ? 'bg-gray-100' : ''}`}>
                      <img src={avatar} className="w-12 h-12 rounded-full object-cover mr-3" />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline">
                          <h3 className="font-semibold text-gray-900 truncate">{displayName}</h3>
                          <span className="text-xs text-gray-500">{chat.lastMessage ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                        </div>
                        <p className="text-sm text-gray-500 truncate">{chat.lastMessage?.content || 'No messages yet'}</p>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {activeTab === 'status' && (
              <div className="flex flex-col">
                <div className="flex items-center p-4 hover:bg-gray-50 cursor-pointer border-b" onClick={handleAddStatus}>
                    <div className="relative">
                        <img src={user.avatar} className="w-12 h-12 rounded-full object-cover mr-4" />
                        <div className="absolute bottom-0 right-3 bg-wa-teal text-white rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                            <span className="text-xs font-bold">+</span>
                        </div>
                    </div>
                    <div>
                        <div className="font-bold">My Status</div>
                        <div className="text-sm text-gray-500">Tap to add status update</div>
                    </div>
                </div>
                <div className="p-3 bg-gray-50 text-[11px] font-bold text-wa-teal uppercase tracking-wider">Recent updates</div>
                {statuses.filter(s => s.userId !== user.id).map(s => (
                    <div key={s.id} className="flex items-center p-4 hover:bg-gray-50 cursor-pointer border-b">
                        <div className="w-12 h-12 rounded-full p-0.5 border-2 border-wa-teal mr-4">
                            <img src={getParticipantName(s.userId).includes('AI') ? 'https://upload.wikimedia.org/wikipedia/commons/8/8a/Google_Gemini_logo.svg' : (StorageService.getAllUsers().find(u => u.id === s.userId)?.avatar)} className="w-full h-full rounded-full object-cover" />
                        </div>
                        <div className="flex-1">
                            <div className="font-bold">{getParticipantName(s.userId)}</div>
                            <div className="text-sm text-gray-500">{new Date(s.timestamp).toLocaleTimeString()}</div>
                        </div>
                    </div>
                ))}
              </div>
            )}

            {activeTab === 'calls' && (
              <div className="flex flex-col">
                {calls.map(call => {
                    const otherId = call.participants.find(p => p !== user.id) || '';
                    const isOutgoing = call.callerId === user.id;
                    const otherUserObj = StorageService.getAllUsers().find(u => u.id === otherId);
                    const name = otherUserObj ? getParticipantName(otherId) : 'Unknown';
                    const avatar = otherUserObj?.avatar || '';

                    return (
                        <div key={call.id} className="flex items-center p-4 hover:bg-gray-50 border-b">
                            <img src={avatar} className="w-12 h-12 rounded-full object-cover mr-4" />
                            <div className="flex-1">
                                <div className={`font-bold ${!isOutgoing && call.status === 'missed' ? 'text-red-500' : 'text-gray-900'}`}>{name}</div>
                                <div className="flex items-center text-sm text-gray-500">
                                    <svg className={`w-3 h-3 mr-1 ${isOutgoing ? 'text-green-500' : (call.status === 'missed' ? 'text-red-500' : 'text-green-500')}`} fill="currentColor" viewBox="0 0 24 24">
                                        <path d={isOutgoing ? "M9 5v2h6.59L4 18.59 5.41 20 17 8.41V15h2V5H9z" : "M20 5.41L18.59 4 7 15.59V9H5v10h10v-2H8.41L20 5.41z"} />
                                    </svg>
                                    {new Date(call.timestamp).toLocaleString()}
                                </div>
                            </div>
                            <div className="text-wa-teal">
                                {call.type === 'voice' ? (
                                    <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-2.2 2.2a15.045 15.045 0 01-6.59-6.59l2.2-2.21a.96.96 0 00.25-1.01c-.36-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.72 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                                ) : (
                                    <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                                )}
                            </div>
                        </div>
                    );
                })}
              </div>
            )}
          </div>
        </div>
        <ChatWindow 
          chat={selectedChat} 
          currentUser={user} 
          onBack={() => setSelectedChat(null)} 
          onInitiateCall={handleInitiateCall}
        />
      </div>

      {activeCall && (
        <CallScreen
          currentUser={user}
          remoteUser={activeCall.remoteUser}
          type={activeCall.type}
          isIncoming={activeCall.isIncoming}
          onEnd={() => setActiveCall(null)}
        />
      )}

      {/* Group Creation Modal */}
      {showCreateGroupModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-wa-teal p-6 text-white flex justify-between items-center shadow-lg">
              <div className="flex flex-col">
                  <h2 className="text-xl font-bold">New Group</h2>
                  <p className="text-xs opacity-80">{selectedGroupMembers.length} members selected</p>
              </div>
              <button onClick={() => setShowCreateGroupModal(false)} className="hover:bg-white/20 p-2 rounded-full transition">
                <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
              </button>
            </div>
            
            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Group Name" 
                  className="w-full p-4 pl-12 border-2 border-gray-100 rounded-xl outline-none focus:border-wa-teal transition-all text-lg font-medium" 
                  value={newGroupName} 
                  onChange={(e) => setNewGroupName(e.target.value)} 
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                </div>
              </div>

              {selectedGroupMembers.length > 0 && (
                <div className="flex overflow-x-auto pb-2 space-x-3 scrollbar-hide">
                  {selectedGroupMembers.map(mId => {
                    const u = StorageService.getAllUsers().find(x => x.id === mId);
                    return (
                      <div key={mId} className="flex flex-col items-center flex-shrink-0 relative group">
                        <img src={u?.avatar} className="w-12 h-12 rounded-full border-2 border-wa-teal shadow-sm" />
                        <span className="text-[10px] mt-1 font-medium truncate w-14 text-center">{u?.name}</span>
                        <button 
                          onClick={() => setSelectedGroupMembers(prev => prev.filter(x => x !== mId))}
                          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md"
                        >
                          <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex-1">
                <p className="text-xs font-bold text-wa-teal uppercase mb-3 tracking-widest">Your Contacts</p>
                <div className="space-y-1">
                  {contacts.length === 0 ? (
                    <p className="text-sm text-gray-500 italic py-4">No contacts found to add.</p>
                  ) : (
                    contacts.map(c => {
                        const u = StorageService.getUserByPhone(c.phoneNumber);
                        if (!u) return null;
                        const isSelected = selectedGroupMembers.includes(u.id);
                        return (
                            <div key={u.id} className={`flex items-center p-3 rounded-xl cursor-pointer transition-colors ${isSelected ? 'bg-wa-teal/5' : 'hover:bg-gray-50'}`} onClick={() => {
                                setSelectedGroupMembers(prev => isSelected ? prev.filter(x => x !== u.id) : [...prev, u.id]);
                            }}>
                                <div className={`w-5 h-5 border-2 rounded-full mr-4 flex items-center justify-center transition-all ${isSelected ? 'bg-wa-teal border-wa-teal scale-110' : 'border-gray-300'}`}>
                                    {isSelected && <span className="text-white text-[10px] font-bold">✓</span>}
                                </div>
                                <img src={c.avatar} className="w-10 h-10 rounded-full mr-3 shadow-sm" />
                                <div className="flex-1">
                                    <span className="text-sm font-bold text-gray-800">{c.name}</span>
                                    <p className="text-[10px] text-gray-400 font-mono">{c.phoneNumber}</p>
                                </div>
                            </div>
                        );
                    })
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-gray-50 border-t">
               <button 
                onClick={handleCreateGroup} 
                disabled={!newGroupName.trim() || selectedGroupMembers.length === 0}
                className="w-full py-4 bg-wa-teal text-white rounded-xl font-bold shadow-xl hover:bg-[#008f6f] disabled:bg-gray-300 disabled:shadow-none transition-all active:scale-95"
               >
                Create Group Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfileModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden flex flex-col h-[90vh] md:h-auto md:max-h-[85vh]">
            <div className="bg-wa-teal p-6 text-white">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">My Profile</h2>
                <button onClick={() => setShowProfileModal(false)} className="hover:bg-white/20 p-2 rounded-full transition">
                  <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex flex-col items-center">
                <div className="relative group">
                  <img src={editAvatarUrl} className="w-32 h-32 rounded-full object-cover border-4 border-wa-teal/20" />
                  <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 bg-wa-teal text-white p-2 rounded-full shadow-lg hover:bg-wa-teal/90 transition">
                    <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                  </button>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleAvatarFile} />
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Display Name</label>
                  <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-wa-teal/50" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-600 block mb-1">Phone Number</label>
                  <input type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 11))} className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-wa-teal/50 font-mono" />
                </div>
              </div>
              {profileMsg.text && (
                <div className={`p-3 rounded-lg text-sm ${profileMsg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {profileMsg.text}
                </div>
              )}
            </div>
            <div className="p-6 bg-gray-50 flex gap-3">
              <button onClick={() => setShowProfileModal(false)} className="flex-1 py-3 text-gray-600 font-semibold hover:bg-gray-100 rounded-xl transition">Cancel</button>
              <button onClick={handleProfileUpdate} className="flex-1 py-3 bg-wa-teal text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {showPrivacySettings && <PrivacySettings user={user} onClose={() => setShowPrivacySettings(false)} />}
      {showAdminDashboard && <AdminDashboard onClose={() => setShowAdminDashboard(false)} />}
      
      {showAddContactModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Add New Contact</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Contact Name</label>
                <input type="text" placeholder="e.g., Ali" className="w-full p-3 border rounded-lg mt-1 outline-none focus:ring-2 focus:ring-wa-teal/50" value={newContactName} onChange={(e) => setNewContactName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Phone Number</label>
                <input type="tel" placeholder="03XXXXXXXXX" className="w-full p-3 border rounded-lg mt-1 outline-none focus:ring-2 focus:ring-wa-teal/50 font-mono" value={newContactPhone} maxLength={11} onChange={(e) => setNewContactPhone(e.target.value.replace(/\D/g, ''))} />
              </div>
              {addContactError && <p className="text-red-500 text-xs font-medium">{addContactError}</p>}
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowAddContactModal(false)} className="flex-1 py-2.5 text-gray-600 font-semibold hover:bg-gray-100 rounded-lg transition">Cancel</button>
              <button onClick={handleAddContact} className="flex-1 py-2.5 bg-wa-teal text-white rounded-lg font-bold shadow-lg hover:bg-[#008f6f] transition">Save</button>
            </div>
          </div>
        </div>
      )}

      {showNewChatModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl overflow-hidden w-full max-sm flex flex-col h-[500px] shadow-2xl">
            <div className="bg-wa-teal p-5 text-white flex justify-between items-center">
              <h2 className="font-bold text-lg">Select Contact</h2>
              <button onClick={() => setShowNewChatModal(false)} className="hover:bg-white/20 p-1 rounded-full">
                <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {contacts.map(c => (
                <div key={c.id} onClick={() => startChat(c.phoneNumber)} className="flex items-center p-4 hover:bg-gray-100 cursor-pointer border-b">
                  <img src={c.avatar} className="w-11 h-11 rounded-full mr-4 object-cover" />
                  <div className="flex-1">
                    <div className="font-bold text-gray-800">{c.name}</div>
                    <div className="text-xs text-gray-500">{c.phoneNumber}</div>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => { setShowNewChatModal(false); setShowAddContactModal(true); }} className="p-4 flex items-center justify-center gap-2 border-t text-wa-teal font-bold hover:bg-gray-50">
              <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
              New Contact
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
