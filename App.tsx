import React, { useState, useRef, useEffect } from 'react';
import { Send, Menu, Sparkles, Globe, Trash2, Mic, Image as ImageIcon, ChevronRight, RefreshCw, Wand2, Activity, Trophy } from 'lucide-react';
import ProfileSidebar from './components/ProfileSidebar';
import LeftSidebar from './components/LeftSidebar';
import MessageBubble from './components/MessageBubble';
import { sendMessageToGemini } from './services/geminiService';
import { Message, PlayerProfile, Role, ModelMode, ChatSession } from './types';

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

const createNewSession = (name: string = "New Player"): ChatSession => ({
  id: Date.now().toString(),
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
  profile: {
    name: 'Ma Long Fan',
    style: 'Offensive Looper',
    level: 'Advanced',
    blade: 'DHS Hurricane Long 5',
    forehandRubber: 'Hurricane 3 Neo (Blue Sponge)',
    backhandRubber: 'Tenergy 05',
    notes: 'Looking for more power on backhand flick.',
  },
  messages: [{
    id: 'init-1',
    role: Role.MODEL,
    text: "Hello! I am **PingPongPro**, your personal equipment coach.\n\nI've analyzed your current setup: **Long 5** with **H3 Neo** and **T05**. This is a classic specialized looping setup.\n\nHow can I help fine-tune your gear or explain specific stroke mechanics today?",
    timestamp: Date.now(),
  }],
  recommendations: [
    { id: 'r1', name: 'Dignics 09C', type: 'Rubber', date: 'Suggested Today', confidence: 'High Match' },
    { id: 'r2', name: 'Viscaria Super ALC', type: 'Blade', date: 'Last Week' }
  ],
  createdAt: Date.now()
};

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([INITIAL_SESSION]);
  const [activeSessionId, setActiveSessionId] = useState<string>(INITIAL_SESSION.id);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [isLeftSidebarOpen, setLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setRightSidebarOpen] = useState(false);
  
  const [mode, setMode] = useState<ModelMode>(ModelMode.EXPERT_ANALYSIS);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages, isLoading, activeSessionId]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputText]);

  const updateSession = (id: string, updates: Partial<ChatSession>) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const updateActiveProfile = (newProfile: React.SetStateAction<PlayerProfile>) => {
    setSessions(prev => prev.map(s => {
      if (s.id === activeSessionId) {
        const updatedProfile = typeof newProfile === 'function' ? newProfile(s.profile) : newProfile;
        return { ...s, profile: updatedProfile };
      }
      return s;
    }));
  };

  const handleAddSession = () => {
    const newSession = createNewSession("New Player " + (sessions.length + 1));
    setSessions(prev => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    if (window.innerWidth < 1024) setLeftSidebarOpen(false);
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (sessions.length <= 1) return;
    if (confirm("Are you sure you want to delete this player profile?")) {
      const newSessions = sessions.filter(s => s.id !== id);
      setSessions(newSessions);
      if (activeSessionId === id) {
        setActiveSessionId(newSessions[0].id);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;
    processMessage(inputText);
  };

  const processMessage = async (text: string) => {
    const userMsg: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: text,
      timestamp: Date.now(),
    };

    // Update UI immediately with user message
    const updatedMessages = [...activeSession.messages, userMsg];
    updateSession(activeSessionId, { messages: updatedMessages });
    
    setInputText('');
    setIsLoading(true);

    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }

    try {
      const response = await sendMessageToGemini(userMsg.text, updatedMessages, activeSession.profile, mode);
      
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: response.text,
        timestamp: Date.now(),
        groundingChunks: response.groundingChunks
      };
      
      updateSession(activeSessionId, { messages: [...updatedMessages, botMsg] });
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: "I encountered an error while analyzing. Please check your API key or try again later.",
        timestamp: Date.now(),
      };
      updateSession(activeSessionId, { messages: [...updatedMessages, errorMsg] });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = () => {
    // Find the last user message to re-send
    const lastUserMsg = [...activeSession.messages].reverse().find(m => m.role === Role.USER);
    if (lastUserMsg) {
      processMessage(lastUserMsg.text);
    }
  };

  const handleAnalyzeLoadout = () => {
     const prompt = `Please provide a comprehensive physics-based analysis of my current setup:\n- Blade: ${activeSession.profile.blade || 'Unset'}\n- Forehand: ${activeSession.profile.forehandRubber || 'Unset'}\n- Backhand: ${activeSession.profile.backhandRubber || 'Unset'}\n\nFocus on how this combination works for a ${activeSession.profile.style} player.`;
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
      // Optional: focus textarea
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

  const clearChat = () => {
    if(confirm("Clear chat history for this player?")) {
        const resetMsg = createNewSession(activeSession.profile.name).messages;
        updateSession(activeSessionId, { messages: resetMsg });
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 font-sans">
      
      {/* Left Sidebar (Player List) */}
      <LeftSidebar 
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
            setActiveSessionId(id);
            if (window.innerWidth < 1024) setLeftSidebarOpen(false);
        }}
        onAddSession={handleAddSession}
        onDeleteSession={handleDeleteSession}
        onRecommendationClick={handleRecommendationClick}
        isOpen={isLeftSidebarOpen}
        onClose={() => setLeftSidebarOpen(false)}
      />

      {/* Main Column Wrapper */}
      <div className="flex flex-1 flex-col h-full min-w-0 relative">
        
        {/* Top Header */}
        <div className="h-16 bg-white border-b border-gray-100 px-6 flex items-center justify-between z-10 flex-shrink-0">
             <div className="flex items-center gap-4">
                <button onClick={() => setLeftSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-gray-600">
                    <Menu className="w-6 h-6" />
                </button>
                <div className="flex flex-col">
                    <h1 className="text-lg font-bold text-gray-900 leading-tight">Equipment Analysis</h1>
                    <p className="text-xs text-gray-500">
                       Chatting as <span className="text-emerald-600 font-semibold">{activeSession.profile.name || "Player"}</span>
                    </p>
                </div>
             </div>
             
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => setRightSidebarOpen(true)}
                    className="lg:hidden flex items-center gap-3 px-3 py-1.5 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                 >
                     <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 text-xs font-bold">
                        {activeSession.profile.name.charAt(0) || "P"}
                     </div>
                 </button>
             </div>
        </div>
        
        {/* Content Row: Chat Area + Right Sidebar */}
        <div className="flex flex-1 overflow-hidden relative">
            
            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col relative overflow-hidden h-full">
                
                {/* Header Content inside Chat */}
                <div className="px-6 md:px-12 py-6 flex-shrink-0">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">
                        {activeSession.profile.name || "Player"}'s Analysis
                    </h1>
                    <p className="text-gray-500 text-sm max-w-2xl">
                        Detailed physics-based analysis for <strong>{activeSession.profile.style}</strong> style. 
                    </p>
                </div>

                {/* Floating Clear Chat Button */}
                <div className="absolute left-6 top-40 z-20 hidden xl:block">
                    <div className="group relative">
                        <button 
                            onClick={clearChat}
                            className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:bg-gray-800 shadow-lg transition-all"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="absolute left-12 top-2 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            Clear Chat
                        </div>
                    </div>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-12 pb-4 scrollbar-hide">
                    <div className="max-w-4xl mx-auto">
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
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Bottom Input Section */}
                <div className="px-4 sm:px-12 pb-8 pt-2 flex-shrink-0">
                    <div className="max-w-4xl mx-auto">
                        
                        {/* Regenerate pill */}
                        <div className="flex justify-center mb-4">
                            <button 
                                onClick={handleRegenerate}
                                disabled={isLoading}
                                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                            >
                                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                                Regenerate Analysis
                            </button>
                        </div>

                        {/* Input Card */}
                        <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 p-3 relative">
                            <textarea
                                ref={textareaRef}
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={`Ask about ${activeSession.profile.name || "gear"}...`}
                                className="w-full bg-transparent border-0 focus:ring-0 p-3 pl-4 min-h-[56px] max-h-[160px] resize-none text-gray-800 placeholder-gray-400 text-base"
                                rows={1}
                            />
                            
                            <div className="flex items-center justify-between px-2 mt-2">
                                <div className="flex items-center gap-2">
                                    <button 
                                        onClick={() => handleInputShortcut('blade')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                                    >
                                        <ImageIcon className="w-3.5 h-3.5" />
                                        Blade
                                    </button>
                                    <button 
                                        onClick={() => handleInputShortcut('stats')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                                    >
                                        <Trophy className="w-3.5 h-3.5" />
                                        Stats
                                    </button>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={() => handleInputShortcut('deep')}
                                        className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors"
                                    >
                                        <Wand2 className="w-3.5 h-3.5" />
                                        Deep Dive
                                    </button>
                                    <button
                                        onClick={handleSendMessage}
                                        disabled={!inputText.trim() || isLoading}
                                        className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
                                    >
                                        <Send className="w-4 h-4 ml-0.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Mode Toggles */}
                        <div className="flex justify-center mt-4 gap-3">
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
            />

        </div>
      </div>
    </div>
  );
}