import React, { useState, useRef, useEffect } from 'react';
import { Send, Menu, Sparkles, Globe, Trash2, Mic, Image as ImageIcon, ChevronRight, RefreshCw, Wand2, Activity, Trophy, PlusCircle, MessageSquarePlus, LogOut, ShieldCheck } from 'lucide-react';
import ProfileSidebar from './components/ProfileSidebar';
import LeftSidebar from './components/LeftSidebar';
import MessageBubble from './components/MessageBubble';
import ConfirmationModal from './components/ConfirmationModal';
import SettingsModal from './components/SettingsModal';
import AuthModal from './components/AuthModal';
import { sendMessageToGemini, analyzePlayerProfile } from './services/geminiService';
import { subscribeToSessions, saveSessionToDb, updateSessionInDb, deleteSessionFromDb, isFirebaseReady, subscribeToAuth, logoutUser, wipeUserData, syncGuestSessions } from './services/firebase';
import { Message, PlayerProfile, Role, ModelMode, ChatSession, AppSettings } from './types';
import { getDatabase, ref, set } from 'firebase/database';
import { User } from 'firebase/auth';

const DEFAULT_PROFILE: PlayerProfile = {
  name: '',
  style: 'All-Round',
  level: 'Intermediate',
  blade: '',
  forehandRubber: '',
  backhandRubber: '',
  notes: '',
};

const INITIAL_MESSAGE_TEXT = "Hello! I am **PingPongPro**, your personal equipment coach. I can help analyze your setup, suggest upgrades, or explain stroke mechanics. Update your profile to get started!";

const createNewSession = (name: string = "New Player", title: string = "New Conversation"): ChatSession => ({
  id: Date.now().toString(),
  title: title,
  profile: { ...DEFAULT_PROFILE, name },
  messages: [{
    id: 'init-' + Date.now(),
    role: Role.MODEL,
    text: INITIAL_MESSAGE_TEXT,
    timestamp: Date.now()
  }],
  recommendations: [],
  createdAt: Date.now()
});

const INITIAL_SESSION: ChatSession = {
  id: 'default-1',
  title: 'New Conversation',
  profile: { ...DEFAULT_PROFILE, name: 'New Player' },
  messages: [{
    id: 'init-1',
    role: Role.MODEL,
    text: INITIAL_MESSAGE_TEXT,
    timestamp: Date.now(),
  }],
  recommendations: [],
  createdAt: Date.now()
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isLocalAdmin, setIsLocalAdmin] = useState(false);
  
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  
  // Settings State - Load from LocalStorage
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
        const saved = localStorage.getItem('app_settings');
        return saved ? JSON.parse(saved) : { thinkingLevel: 'standard', units: 'metric', apiKey: '' };
    } catch {
        return { thinkingLevel: 'standard', units: 'metric', apiKey: '' };
    }
  });

  // Persist Settings
  useEffect(() => {
      localStorage.setItem('app_settings', JSON.stringify(appSettings));
  }, [appSettings]);
  
  const [isLeftSidebarOpen, setLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false); 
  
  // Modal State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'delete_session' | 'delete_player' | 'clear_chat' | 'reset_all' | null;
    targetId?: string;
  }>({ isOpen: false, type: null });
  
  const [mode, setMode] = useState<ModelMode>(ModelMode.EXPERT_ANALYSIS);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // 1. Check for Local Admin Persistence on Boot
  useEffect(() => {
    const adminActive = localStorage.getItem('local_admin_active') === 'true';
    if (adminActive) {
        setIsLocalAdmin(true);
        // Load admin data immediately
        const savedAdminData = localStorage.getItem('local_admin_sessions');
        if (savedAdminData) {
            try {
                const parsed = JSON.parse(savedAdminData);
                if (parsed.length > 0) {
                    setSessions(parsed);
                    setActiveSessionId(parsed[0].id);
                } else {
                    setSessions([INITIAL_SESSION]);
                    setActiveSessionId(INITIAL_SESSION.id);
                }
            } catch(e) {
                setSessions([INITIAL_SESSION]);
                setActiveSessionId(INITIAL_SESSION.id);
            }
        } else {
             setSessions([INITIAL_SESSION]);
             setActiveSessionId(INITIAL_SESSION.id);
        }
        setIsInitializing(false);
    }
  }, []);

  // 2. Auth Listener (Cloud)
  useEffect(() => {
    if (isLocalAdmin) return; // Skip cloud auth if local admin is active

    const unsubscribeAuth = subscribeToAuth(async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            setIsGuest(false);
            // CHECK FOR GUEST DATA TO SYNC
            const guestData = localStorage.getItem('guest_sessions');
            if (guestData) {
                try {
                    const parsedSessions = JSON.parse(guestData);
                    if (parsedSessions && parsedSessions.length > 0) {
                        console.log("Syncing guest data to new account...");
                        await syncGuestSessions(currentUser.uid, parsedSessions);
                        localStorage.removeItem('guest_sessions'); // Clean up after sync
                    }
                } catch(e) {
                    console.error("Error syncing guest data", e);
                }
            }
        } else {
            // If logged out
            if (!isGuest && !isLocalAdmin) {
                // Check if we have guest data to persist context or just reset
                // Only reset if we are not initializing (to prevent flicker)
                if (!isInitializing) {
                    // setSessions([]); 
                }
            }
        }
    });
    return () => unsubscribeAuth();
  }, [isGuest, isLocalAdmin, isInitializing]);

  // 3. Data Subscription & Persistence
  useEffect(() => {
    let mounted = true;
    
    // If we are already handling local admin in the boot effect or separate effect, ignore
    if (isLocalAdmin) {
        // Persist admin data whenever sessions change
        if (sessions.length > 0) {
            localStorage.setItem('local_admin_sessions', JSON.stringify(sessions));
        }
        return;
    }

    // PERSISTENCE FOR GUEST MODE
    if (isGuest) {
        const savedSessions = localStorage.getItem('guest_sessions');
        if (savedSessions) {
            try {
                const parsed = JSON.parse(savedSessions);
                // Only set if we haven't already (prevents loop/overwrite if logic differs)
                if (isInitializing) {
                    setSessions(parsed.length > 0 ? parsed : [INITIAL_SESSION]);
                    setActiveSessionId(parsed.length > 0 ? parsed[0].id : INITIAL_SESSION.id);
                }
            } catch (e) {
                setSessions([INITIAL_SESSION]);
                setActiveSessionId(INITIAL_SESSION.id);
            }
        } else if (isInitializing) {
             setSessions([INITIAL_SESSION]);
             setActiveSessionId(INITIAL_SESSION.id);
        }
        if (isInitializing) setIsInitializing(false);
        return;
    }
    
    // FIREBASE FOR LOGGED IN USERS
    if (!user) {
        return;
    }

    // Logic for User Mode (Firebase)
    const fallbackToLocal = () => {
        if (!mounted) return;
        console.warn("Firebase connection slow/failed. Falling back to local storage.");
        setSessions(prev => prev.length > 0 ? prev : [INITIAL_SESSION]);
        setActiveSessionId(prev => prev || INITIAL_SESSION.id);
        setIsInitializing(false);
    };

    const timeoutId = setTimeout(() => {
        if (mounted && isInitializing) {
            fallbackToLocal();
        }
    }, 4000); // 4s timeout

    const unsubscribeDB = subscribeToSessions(
      user.uid,
      (data) => {
        if (!mounted) return;
        clearTimeout(timeoutId);

        if (data.length === 0) {
          saveSessionToDb(user.uid, INITIAL_SESSION);
          setSessions([INITIAL_SESSION]);
          setActiveSessionId(INITIAL_SESSION.id);
        } else {
          setSessions(data);
          setActiveSessionId(prev => {
             if (!prev || !data.find(s => s.id === prev)) {
               return data[0]?.id || '';
             }
             return prev;
          });
        }
        setIsInitializing(false);
      }, 
      (error) => {
        if (!mounted) return;
        console.error("Firebase Subscription Error:", error);
        clearTimeout(timeoutId);
        fallbackToLocal();
      }
    );

    return () => {
        mounted = false;
        clearTimeout(timeoutId);
        unsubscribeDB();
    };
  }, [user, isGuest, isLocalAdmin, sessions]); 

  const handleGuestLogin = () => {
      setIsGuest(true);
      setIsInitializing(false);
  };
  
  const handleCreateLocalAdmin = () => {
      // 1. Migrate Guest Data if exists
      const guestData = localStorage.getItem('guest_sessions');
      let initialSessions = [INITIAL_SESSION];
      
      if (guestData) {
          try {
              const parsed = JSON.parse(guestData);
              if (parsed.length > 0) initialSessions = parsed;
          } catch(e) { console.error(e); }
      }
      
      // 2. Set Local Admin State
      setIsLocalAdmin(true);
      setSessions(initialSessions);
      setActiveSessionId(initialSessions[0].id);
      
      // 3. Persist
      localStorage.setItem('local_admin_active', 'true');
      localStorage.setItem('local_admin_sessions', JSON.stringify(initialSessions));
      
      // 4. Cleanup Guest
      setIsGuest(false);
      localStorage.removeItem('guest_sessions');
      setIsInitializing(false);
  };
  
  const handleLogout = () => {
      if (isGuest) {
          setIsGuest(false);
      } else if (isLocalAdmin) {
          setIsLocalAdmin(false);
          localStorage.removeItem('local_admin_active'); // Logout but keep data in local_admin_sessions
          setSessions([]);
      } else {
          logoutUser();
      }
      setIsProfileMenuOpen(false);
  };

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0] || INITIAL_SESSION;

  // Handle Scroll Events to determine if we should auto-scroll
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    // Check if user is near the bottom (within 100px)
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShouldAutoScroll(isAtBottom);
  };

  // Auto-scroll effect: Fires when session changes
  useEffect(() => {
    // Force scroll to bottom when switching chats
    if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
    }
    setShouldAutoScroll(true);
  }, [activeSessionId]);

  // Auto-scroll effect: Fires when messages update or loading starts
  useEffect(() => {
    // Only scroll if the user is currently at the bottom (shouldAutoScroll is true)
    // IMPORTANT: Do NOT include `isLoading` in the condition, as it would force 
    // scroll to bottom while the user is trying to read history during generation.
    if (shouldAutoScroll) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSession.messages, isLoading]); // Dep array triggers the check, but condition gates it

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputText]);

  // Helper to update session state locally AND in Firebase/LocalStorage
  const updateSession = (id: string, updates: Partial<ChatSession>) => {
    const updatedSessions = sessions.map(s => s.id === id ? { ...s, ...updates } : s);
    setSessions(updatedSessions);
    
    if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
       updateSessionInDb(user.uid, id, updates);
    } else if (isGuest) {
       localStorage.setItem('guest_sessions', JSON.stringify(updatedSessions));
    } else if (isLocalAdmin) {
       localStorage.setItem('local_admin_sessions', JSON.stringify(updatedSessions));
    }
  };

  const updateActiveProfile = (newProfile: React.SetStateAction<PlayerProfile>) => {
    const resolvedProfile = typeof newProfile === 'function' ? newProfile(activeSession.profile) : newProfile;
    updateSession(activeSessionId, { profile: resolvedProfile });
  };

  const handleAddSession = () => {
    const newSession = createNewSession("New Player " + (Math.floor(Math.random() * 1000)));
    
    const newSessions = [...sessions, newSession];
    setSessions(newSessions);
    setActiveSessionId(newSession.id);
    if (window.innerWidth < 1024) setLeftSidebarOpen(false);

    if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
        saveSessionToDb(user.uid, newSession);
    } else if (isGuest) {
        localStorage.setItem('guest_sessions', JSON.stringify(newSessions));
    } else if (isLocalAdmin) {
        localStorage.setItem('local_admin_sessions', JSON.stringify(newSessions));
    }
  };

  const handleNewChatSameProfile = () => {
    const title = `Analysis: ${activeSession.profile.blade || 'New Gear'}`;
    const newSession = createNewSession(activeSession.profile.name, title);
    newSession.profile = { ...activeSession.profile }; 
    
    const newSessions = [...sessions, newSession];
    setSessions(newSessions);
    setActiveSessionId(newSession.id);

    if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
        saveSessionToDb(user.uid, newSession);
    } else if (isGuest) {
        localStorage.setItem('guest_sessions', JSON.stringify(newSessions));
    } else if (isLocalAdmin) {
        localStorage.setItem('local_admin_sessions', JSON.stringify(newSessions));
    }
  };

  const handleDeleteSessionRequest = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setModalState({ isOpen: true, type: 'delete_session', targetId: id });
  };
  
  const handleDeletePlayerRequest = (e: React.MouseEvent, playerName: string) => {
    e.stopPropagation();
    setModalState({ isOpen: true, type: 'delete_player', targetId: playerName });
  };

  const handleResetDataRequest = () => {
     setIsSettingsOpen(false); 
     setModalState({ isOpen: true, type: 'reset_all' });
  }

  // --- Export / Import Logic ---
  const handleExportData = () => {
      const dataStr = JSON.stringify(sessions, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pingpong-pro-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  const handleImportData = (file: File) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
          try {
              const content = e.target?.result as string;
              const parsed = JSON.parse(content) as ChatSession[];
              if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].messages) {
                  // Merge or Replace? Let's Replace for simplicity as it's a backup restore
                  setSessions(parsed);
                  setActiveSessionId(parsed[0].id);
                  
                  // Persist based on mode
                  if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
                      // For cloud, we might want to sync carefully, but for now let's just save valid sessions
                      // This is a bit risky for cloud, so maybe we only support it for local modes properly
                      // Or we just loop and save
                       alert("Importing to cloud accounts is currently limited to active session updates.");
                  } else if (isGuest) {
                      localStorage.setItem('guest_sessions', JSON.stringify(parsed));
                  } else if (isLocalAdmin) {
                      localStorage.setItem('local_admin_sessions', JSON.stringify(parsed));
                  }
                  
                  setIsSettingsOpen(false);
                  alert("Data imported successfully!");
              } else {
                  alert("Invalid backup file format.");
              }
          } catch (err) {
              console.error(err);
              alert("Failed to parse backup file.");
          }
      };
      reader.readAsText(file);
  };

  const executeConfirmationAction = async () => {
    let newSessions = [...sessions];

    if (modalState.type === 'delete_session' && modalState.targetId) {
        newSessions = sessions.filter(s => s.id !== modalState.targetId);
        if (newSessions.length === 0) {
            newSessions = [INITIAL_SESSION];
            setActiveSessionId(INITIAL_SESSION.id);
        } else if (activeSessionId === modalState.targetId) {
            setActiveSessionId(newSessions[0].id);
        }
        setSessions(newSessions);

        if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
            deleteSessionFromDb(user.uid, modalState.targetId);
        }
    } else if (modalState.type === 'delete_player' && modalState.targetId) {
        const targetName = modalState.targetId;
        const playerSessions = sessions.filter(s => (s.profile.name?.trim() || "Unassigned Players") === targetName);
        
        newSessions = sessions.filter(s => (s.profile.name?.trim() || "Unassigned Players") !== targetName);
        if (newSessions.length === 0) {
            newSessions = [INITIAL_SESSION];
            setActiveSessionId(INITIAL_SESSION.id);
        } else if (playerSessions.some(s => s.id === activeSessionId)) {
            setActiveSessionId(newSessions[0].id);
        }
        setSessions(newSessions);
        
        if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
            playerSessions.forEach(s => deleteSessionFromDb(user.uid, s.id));
        }
    } else if (modalState.type === 'clear_chat') {
        const resetMsg = createNewSession(activeSession.profile.name, activeSession.title).messages;
        updateSession(activeSessionId, { messages: resetMsg });
        return; // Early return as updateSession handles persistence
    } else if (modalState.type === 'reset_all') {
        newSessions = [INITIAL_SESSION];
        setSessions(newSessions);
        setActiveSessionId(INITIAL_SESSION.id);
        
        if (user && isFirebaseReady() && !isGuest && !isLocalAdmin) {
            await wipeUserData(user.uid);
        }
        if (isGuest) {
            localStorage.removeItem('guest_sessions');
        }
        if (isLocalAdmin) {
            localStorage.removeItem('local_admin_sessions');
        }
    }
    
    // Update local storage for guest/admin if any deletions happened
    if (isGuest && modalState.type !== 'reset_all') {
        localStorage.setItem('guest_sessions', JSON.stringify(newSessions));
    }
    if (isLocalAdmin && modalState.type !== 'reset_all') {
        localStorage.setItem('local_admin_sessions', JSON.stringify(newSessions));
    }

    setModalState({ isOpen: false, type: null, targetId: undefined });
  };

  const handleAnalyzeVideo = async (file: File, description: string) => {
    setIsAnalyzingVideo(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = async () => {
        const base64String = reader.result as string;
        const base64Data = base64String.split(',')[1];
        try {
          // Pass appSettings.apiKey to function
          const analysisAttributes = await analyzePlayerProfile(base64Data, activeSession.messages, description, appSettings.apiKey);
          const updatedProfile = { 
            ...activeSession.profile, 
            analysis: analysisAttributes 
          };
          updateSession(activeSessionId, { profile: updatedProfile });
          const systemMsg: Message = {
             id: Date.now().toString(),
             role: Role.MODEL,
             text: `**Video Analysis Complete!**\n(Focused on: *${description || 'Main Player'}*)\n\nI've updated your profile with new insights:\n- **Strategy:** ${analysisAttributes.strategy}\n- **Tactics:** ${analysisAttributes.tactics}\n\nI will use this data to make better equipment recommendations.`,
             timestamp: Date.now()
          };
          updateSession(activeSessionId, { messages: [...activeSession.messages, systemMsg] });
        } catch (error) {
          console.error("Analysis Error:", error);
          alert("Failed to analyze video. Please check your API key in settings.");
        } finally {
          setIsAnalyzingVideo(false);
        }
      };
    } catch (e) {
      console.error(e);
      setIsAnalyzingVideo(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;
    setShouldAutoScroll(true); // Force scroll when user sends message
    processMessage(inputText);
  };

  const processMessage = async (text: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: text,
      timestamp: Date.now(),
    };

    const currentMessages = activeSession.messages || [];
    const updatedMessages = [...currentMessages, userMsg];
    
    const sessionUpdates: Partial<ChatSession> = { messages: updatedMessages };
    if (currentMessages.length <= 1) { 
        const newTitle = text.slice(0, 35) + (text.length > 35 ? '...' : '');
        sessionUpdates.title = newTitle;
    }

    updateSession(activeSessionId, sessionUpdates);
    
    setInputText('');
    setIsLoading(true);

    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }

    try {
      const response = await sendMessageToGemini(userMsg.text, updatedMessages, activeSession.profile, mode, appSettings);
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: response.text,
        timestamp: Date.now(),
        groundingChunks: response.groundingChunks
      };
      
      updateSession(activeSessionId, { messages: [...updatedMessages, botMsg] });
    } catch (error: any) {
      console.error("Final Error in App:", error);
      
      let errorMessage = "I encountered an error while analyzing. Please check your API key or try again later.";
      const errorStr = (error.message || "").toLowerCase();
      const errorCode = error.status || error.code;
      
      if (errorCode === 429 || errorStr.includes('429') || errorStr.includes('quota') || errorStr.includes('resource_exhausted')) {
          errorMessage = "⚠️ **System Overload**: I've exceeded my current rate limit. Please wait 30-60 seconds before sending your next message.";
      } else if (errorStr.includes('api key')) {
          errorMessage = "⚠️ **Configuration Error**: API Key is missing or invalid. Please check your settings.";
      }

      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: errorMessage,
        timestamp: Date.now(),
      };
      updateSession(activeSessionId, { messages: [...updatedMessages, errorMsg] });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    const lastUserMsg = [...activeSession.messages].reverse().find(m => m.role === Role.USER);
    if (lastUserMsg) {
      setShouldAutoScroll(true);
      processMessage(lastUserMsg.text);
    }
  };

  const handleAnalyzeLoadout = () => {
     const prompt = `Please provide a comprehensive physics-based analysis of my current setup:\n- Blade: ${activeSession.profile.blade || 'Unset'}\n- Forehand: ${activeSession.profile.forehandRubber || 'Unset'}\n- Backhand: ${activeSession.profile.backhandRubber || 'Unset'}\n\nFocus on how this combination works for a ${activeSession.profile.style} player.`;
     setShouldAutoScroll(true);
     processMessage(prompt);
  };

  const handleInputShortcut = (type: 'blade' | 'stats' | 'deep') => {
      let text = '';
      if (type === 'blade') {
          text = `I want to find a blade similar to my ${activeSession.profile.blade || 'current one'}, but with more speed. Suggest 3 options.`;
      } else if (type === 'stats') {
          text = `I am struggling with consistency on my opening loops. Based on my equipment (${activeSession.profile.forehandRubber}), what mechanical adjustments should I make?`;
      } else if (type === 'deep') {
          text = "Explain the detailed physics of 'dwell time' and 'throw angle' regarding my current rubber combination.";
      }
      setInputText(text);
      setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleAddToEditor = (text: string) => {
      setInputText(prev => prev + (prev ? '\n\n' : '') + `> ${text}\n\n`);
      setTimeout(() => textareaRef.current?.focus(), 0);
  };
  
  const handleRecommendationClick = (itemName: string) => {
      setInputText(`Tell me more about the ${itemName}, specifically how it compares to my current setup.`);
      textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // --- Render ---

  if (!user && !isGuest && !isLocalAdmin) {
      return <AuthModal onLoginSuccess={() => {}} onContinueGuest={handleGuestLogin} onCreateLocalAdmin={handleCreateLocalAdmin} />;
  }

  if (isInitializing) {
      return (
          <div className="flex items-center justify-center h-screen bg-gray-50">
              <div className="flex flex-col items-center gap-3 animate-pulse">
                  <div className="w-12 h-12 bg-emerald-200 rounded-full flex items-center justify-center">
                    <Activity className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div className="text-gray-400 font-medium">Loading Player Data...</div>
              </div>
          </div>
      );
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-gray-50 font-sans">
      
      {/* Left Sidebar (Player List) */}
      <LeftSidebar 
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
            setActiveSessionId(id);
            if (window.innerWidth < 1024) setLeftSidebarOpen(false);
        }}
        onAddSession={handleAddSession}
        onDeleteSession={handleDeleteSessionRequest}
        onDeletePlayer={handleDeletePlayerRequest}
        onRecommendationClick={handleRecommendationClick}
        isOpen={isLeftSidebarOpen}
        onClose={() => setLeftSidebarOpen(false)}
        isGuest={isGuest}
        onLogout={handleLogout}
      />

      {/* Main Column Wrapper */}
      <div className="flex flex-1 flex-col h-full min-w-0 relative w-full">
        
        {/* Top Header - Optimized height for mobile */}
        <div className="h-14 md:h-16 min-h-[3.5rem] md:min-h-[4rem] w-full bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 sm:px-6 flex items-center justify-between z-30 flex-shrink-0 sticky top-0 transition-all">
             <div className="flex items-center gap-4">
                <button onClick={() => setLeftSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-gray-600">
                    <Menu className="w-6 h-6" />
                </button>
                <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                         <h1 className="text-lg font-bold text-gray-900 leading-tight truncate max-w-[150px] sm:max-w-xs">{activeSession.title || "Equipment Analysis"}</h1>
                         <button 
                            onClick={handleNewChatSameProfile}
                            className="p-1 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-all flex-shrink-0" 
                            title="New Chat with Same Profile"
                         >
                            <MessageSquarePlus className="w-5 h-5" />
                         </button>
                    </div>
                    <p className="text-xs text-gray-500 truncate">
                       Profile: <span className="text-emerald-600 font-semibold">{activeSession.profile.name || "Player"}</span>
                    </p>
                </div>
             </div>
             
             <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                 {/* Delete Session Button (Replaces Clear Chat) */}
                 <button 
                    onClick={(e) => handleDeleteSessionRequest(e, activeSessionId)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete This Chat Session"
                 >
                    <Trash2 className="w-5 h-5" />
                 </button>

                 {/* Profile/Logout Menu */}
                 <div className="relative">
                     <button 
                        onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                        className="flex items-center gap-3 px-1 py-1 rounded-full hover:bg-gray-100 transition-colors focus:outline-none"
                     >
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                             isGuest ? 'bg-gray-100 border-gray-300 text-gray-500' : 
                             isLocalAdmin ? 'bg-amber-100 border-amber-300 text-amber-700' :
                             'bg-emerald-100 border-emerald-200 text-emerald-700'
                        }`}>
                            {isGuest ? "G" : isLocalAdmin ? "A" : (user?.email?.charAt(0).toUpperCase() || "U")}
                         </div>
                     </button>
                     
                     {/* Logout Popover */}
                     {isProfileMenuOpen && (
                        <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="px-3 py-2 border-b border-gray-100 mb-1">
                                <p className="text-xs text-gray-400">Signed in as</p>
                                <p className="text-xs font-bold text-gray-800 truncate">
                                    {isGuest ? "Guest User" : isLocalAdmin ? "Local Admin" : user?.email}
                                </p>
                            </div>
                            <button 
                                onClick={handleLogout}
                                className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                                <LogOut className="w-3.5 h-3.5" /> 
                                {isGuest ? "Exit Guest Mode" : "Sign Out"}
                            </button>
                        </div>
                     )}
                     
                     {/* Close overlay for menu */}
                     {isProfileMenuOpen && (
                         <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setIsProfileMenuOpen(false)} />
                     )}
                 </div>
                 
                 {/* Right sidebar toggle */}
                 <button 
                    onClick={() => setRightSidebarOpen(true)}
                    className="p-2 text-gray-400 hover:text-gray-600"
                    title="Open Profile"
                 >
                     <Menu className="w-5 h-5" />
                 </button>
             </div>
        </div>
        
        {/* Content Row: Chat Area + Right Sidebar */}
        <div className="flex flex-1 overflow-hidden relative min-h-0 w-full">
            
            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col relative overflow-hidden h-full min-h-0 w-full">
                
                {/* Header Content inside Chat - Responsive sizes */}
                <div className="px-4 md:px-12 py-4 md:py-6 flex-shrink-0">
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-1 md:mb-2 truncate">
                        {activeSession.profile.name || "Player"}'s Analysis
                    </h1>
                    <p className="text-gray-500 text-xs md:text-sm max-w-2xl line-clamp-2 md:line-clamp-none">
                        Detailed physics-based analysis for <strong>{activeSession.profile.style}</strong> style. 
                    </p>
                </div>

                {/* Messages Feed */}
                <div 
                    className="flex-1 overflow-y-auto px-4 sm:px-12 pb-4 scroll-smooth overscroll-contain"
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                >
                    <div className="max-w-4xl mx-auto pb-4">
                        {activeSession.messages.map((msg) => (
                        <MessageBubble 
                            key={msg.id} 
                            message={msg} 
                            onAddToEditor={handleAddToEditor}
                        />
                        ))}
                        {isLoading && (
                        <MessageBubble 
                            message={{
                            id: 'loading',
                            role: Role.MODEL,
                            text: '',
                            timestamp: Date.now(),
                            isThinking: true
                            }} 
                        />
                        )}
                        
                        {/* REGENERATE BUTTON MOVED INSIDE SCROLL AREA */}
                        {!isLoading && activeSession.messages.length > 1 && (
                            <div className="flex justify-center py-4">
                                <button 
                                    onClick={handleRegenerate}
                                    className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-full text-xs font-medium text-gray-500 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-all"
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Regenerate Response
                                </button>
                            </div>
                        )}

                        <div ref={messagesEndRef} className="h-2" />
                    </div>
                </div>

                {/* Bottom Input Section - Compact & Gradient */}
                <div className="px-4 sm:px-12 pb-4 md:pb-8 pt-2 flex-shrink-0 bg-gradient-to-t from-gray-50 via-gray-50 to-transparent">
                    <div className="max-w-4xl mx-auto">
                        
                        {/* Input Card */}
                        <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 p-2 md:p-3 relative">
                            <textarea
                                ref={textareaRef}
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={`Ask about ${activeSession.profile.name || "gear"}...`}
                                className="w-full bg-transparent border-0 focus:ring-0 p-3 pl-4 min-h-[50px] md:min-h-[56px] max-h-[160px] resize-none text-gray-800 placeholder-gray-400 text-sm md:text-base"
                                rows={1}
                            />
                            
                            <div className="flex items-center justify-between px-2 mt-2">
                                <div className="flex items-center gap-2">
                                    <button 
                                        onClick={() => handleInputShortcut('blade')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                                    >
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Blade</span>
                                    </button>
                                    <button 
                                        onClick={() => handleInputShortcut('stats')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                                    >
                                        <Trophy className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Stats</span>
                                    </button>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={() => handleInputShortcut('deep')}
                                        className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors"
                                    >
                                        <Wand2 className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Deep Dive</span>
                                    </button>
                                    <button
                                        onClick={handleSendMessage}
                                        disabled={!inputText.trim() || isLoading}
                                        className="w-8 h-8 md:w-10 md:h-10 bg-black text-white rounded-full flex items-center justify-center hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
                                    >
                                        <Send className="w-3.5 h-3.5 md:w-4 md:h-4 ml-0.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Mode Toggles */}
                        <div className="flex justify-center mt-3 md:mt-4 gap-3">
                            <button 
                                onClick={() => setMode(ModelMode.EXPERT_ANALYSIS)}
                                className={`px-3 py-1 text-xs rounded-full border transition-colors ${mode === ModelMode.EXPERT_ANALYSIS ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-gray-200 text-gray-500'}`}
                            >
                                Physics Engine
                            </button>
                            <button 
                                onClick={() => setMode(ModelMode.WEB_SEARCH)}
                                className={`px-3 py-1 text-xs rounded-full border transition-colors ${mode === ModelMode.WEB_SEARCH ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-gray-200 text-gray-500'}`}
                            >
                                Market Search
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Sidebar (Profile & History) */}
            <ProfileSidebar 
                profile={activeSession.profile}
                setProfile={updateActiveProfile}
                isOpen={isRightSidebarOpen}
                onClose={() => setRightSidebarOpen(false)}
                onQuickPrompt={processMessage}
                onAnalyzeLoadout={handleAnalyzeLoadout}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onAnalyzeVideo={handleAnalyzeVideo}
                isAnalyzingVideo={isAnalyzingVideo}
            />
            
            {/* Settings Modal */}
            <SettingsModal 
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                settings={appSettings}
                onSave={setAppSettings}
                onResetData={handleResetDataRequest}
                onExportData={handleExportData}
                onImportData={handleImportData}
            />
        </div>
        
        {/* Confirmation Modal */}
        <ConfirmationModal 
            isOpen={modalState.isOpen}
            onClose={() => setModalState({ isOpen: false, type: null, targetId: undefined })}
            onConfirm={executeConfirmationAction}
            title={
                modalState.type === 'delete_session' ? 'Delete Chat History?' : 
                modalState.type === 'delete_player' ? 'Delete Player?' :
                modalState.type === 'reset_all' ? 'Reset Application?' : 'Clear Messages?'
            }
            message={
                modalState.type === 'delete_session' 
                ? 'Are you sure you want to delete this specific chat session?'
                : modalState.type === 'delete_player'
                ? `Are you sure you want to delete this player and all their ${sessions.filter(s => (s.profile.name?.trim() || "Unassigned Players") === modalState.targetId).length} saved chats?`
                : modalState.type === 'reset_all'
                ? 'Are you sure you want to delete ALL data? This will wipe all player profiles and chat histories permanently.'
                : 'Are you sure you want to clear the messages in this chat? The profile settings will remain.'
            }
            confirmLabel={
                modalState.type === 'delete_session' ? 'Delete Chat' : 
                modalState.type === 'delete_player' ? 'Delete Player' :
                modalState.type === 'reset_all' ? 'Wipe Everything' : 'Clear Messages'
            }
            isDanger={true}
        />
      </div>
    </div>
  );
}