import React, { useMemo, useState } from 'react';
import { ChatSession, Recommendation } from '../types';
import { Plus, Users, User, Trash2, Activity, Layers, Disc, CircleDot, MessageSquare, ChevronDown, ChevronRight, LogOut } from 'lucide-react';

interface LeftSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onAddSession: () => void;
  onDeleteSession: (e: React.MouseEvent, id: string) => void;
  onDeletePlayer: (e: React.MouseEvent, playerName: string) => void;
  onRecommendationClick: (itemName: string) => void;
  isOpen: boolean;
  onClose: () => void;
  isGuest: boolean;
  onLogout: () => void;
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({ 
  sessions, 
  activeSessionId, 
  onSelectSession, 
  onAddSession, 
  onDeleteSession,
  onDeletePlayer,
  onRecommendationClick,
  isOpen,
  onClose,
  isGuest,
  onLogout
}) => {
  const [expandedPlayers, setExpandedPlayers] = useState<Record<string, boolean>>({});

  const activeSession = sessions.find(s => s.id === activeSessionId);
  const activePlayerName = activeSession?.profile.name || "";

  // 1. Group Sessions by Player Name
  const playerGroups = useMemo(() => {
    const groups: Record<string, ChatSession[]> = {};
    
    sessions.forEach(session => {
      const name = session.profile.name?.trim() || "Unassigned Players";
      if (!groups[name]) groups[name] = [];
      groups[name].push(session);
    });

    // Sort sessions within groups by date (newest first)
    Object.keys(groups).forEach(key => {
      groups[key].sort((a, b) => b.createdAt - a.createdAt);
    });

    // Sort groups by the date of their most recent session
    return Object.entries(groups).sort(([, sessionsA], [, sessionsB]) => {
      const latestA = sessionsA[0]?.createdAt || 0;
      const latestB = sessionsB[0]?.createdAt || 0;
      return latestB - latestA;
    });
  }, [sessions]);

  // 2. Aggregate Recommendations for the ACTIVE Player (across all their sessions)
  const aggregatedRecommendations = useMemo(() => {
    if (!activePlayerName) return [];
    
    const relevantSessions = sessions.filter(s => (s.profile.name?.trim() || "Unassigned Players") === activePlayerName);
    const allRecs: Recommendation[] = [];
    const seenIds = new Set<string>();

    relevantSessions.forEach(s => {
        s.recommendations.forEach(r => {
            // Deduplicate based on name + type to avoid showing same gear twice if suggested in different chats
            const uniqueKey = `${r.name}-${r.type}`;
            if (!seenIds.has(uniqueKey)) {
                seenIds.add(uniqueKey);
                allRecs.push(r);
            }
        });
    });

    return allRecs;
  }, [sessions, activePlayerName]);

  const togglePlayergroup = (playerName: string) => {
      setExpandedPlayers(prev => ({
          ...prev,
          [playerName]: !prev[playerName]
      }));
  };

  return (
    <div className={`
      fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out
      ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:relative flex flex-col
    `}>
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex items-center gap-3">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white font-bold shadow-emerald-200 shadow-lg">
            <Activity className="w-5 h-5" />
        </div>
        <span className="font-bold text-lg text-gray-800">PingPongPro</span>
        <button onClick={onClose} className="lg:hidden ml-auto text-gray-400">✕</button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        
        {/* Player List & Chats */}
        <div className="p-4 space-y-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2">
                Player History
            </div>
            
            {playerGroups.map(([playerName, playerSessions]) => {
                const isGroupActive = playerName === activePlayerName;
                // Auto-expand if active player, otherwise respect state or default to collapsed
                const isExpanded = isGroupActive || expandedPlayers[playerName]; 

                return (
                    <div key={playerName} className="space-y-1">
                        {/* Player Header with Delete Action */}
                        <div className={`group flex items-center gap-1 px-2 py-1 rounded-lg transition-colors ${isGroupActive ? 'bg-emerald-50/50' : 'hover:bg-gray-50'}`}>
                            <button 
                                onClick={() => togglePlayergroup(playerName)}
                                className={`flex-1 flex items-center gap-2 py-1.5 text-sm font-semibold text-left min-w-0 ${isGroupActive ? 'text-emerald-700' : 'text-gray-700'}`}
                            >
                                 <User className="w-4 h-4 opacity-70 flex-shrink-0" />
                                 <span className="flex-1 truncate">{playerName}</span>
                                 <span className="text-xs bg-gray-100 text-gray-500 px-1.5 rounded-full flex-shrink-0">{playerSessions.length}</span>
                                 {isExpanded ? <ChevronDown className="w-3 h-3 flex-shrink-0" /> : <ChevronRight className="w-3 h-3 flex-shrink-0" />}
                            </button>
                            <button
                                onClick={(e) => onDeletePlayer(e, playerName)}
                                className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                                title="Delete Player & History"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {/* Sessions List (Accordion Body) */}
                        {isExpanded && (
                            <div className="pl-4 space-y-1 mt-1 border-l-2 border-gray-100 ml-3.5">
                                {playerSessions.map((session) => (
                                    <div 
                                        key={session.id}
                                        onClick={() => onSelectSession(session.id)}
                                        className={`
                                            group relative flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all
                                            ${activeSessionId === session.id 
                                                ? 'bg-emerald-100/50 text-emerald-900' 
                                                : 'hover:bg-gray-50 text-gray-600'}
                                        `}
                                    >
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-xs font-medium truncate pr-6">
                                                {session.title || "New Conversation"}
                                            </span>
                                            <span className="text-[10px] text-gray-400">
                                                {new Date(session.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                            </span>
                                        </div>

                                        {playerSessions.length > 0 && (
                                            <button 
                                                onClick={(e) => onDeleteSession(e, session.id)}
                                                className={`
                                                    p-1 rounded hover:bg-red-50 hover:text-red-500 transition-all
                                                    ${activeSessionId === session.id ? 'text-emerald-300 hover:text-red-500' : 'text-gray-200 hover:text-red-500'}
                                                `}
                                                title="Delete Chat"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>

        {/* Aggregated Gear Recommendations */}
        {activePlayerName && aggregatedRecommendations.length > 0 && (
             <div className="p-4 pt-2 space-y-2 border-t border-gray-100 mt-2">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 px-2 flex items-center justify-between">
                    <span>Gear for {activePlayerName}</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold">{aggregatedRecommendations.length}</span>
                </div>
                
                {aggregatedRecommendations.map((rec) => (
                    <button 
                        key={rec.id}
                        onClick={() => onRecommendationClick(rec.name)}
                        className="w-full text-left flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-all group"
                    >
                        <div className={`
                             w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
                             ${rec.type === 'Blade' ? 'bg-orange-50 text-orange-600' : 
                               rec.type === 'Rubber' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}
                        `}>
                             {rec.type === 'Blade' && <Layers className="w-4 h-4" />}
                             {rec.type === 'Rubber' && <Disc className="w-4 h-4" />}
                             {rec.type === 'Accessory' && <CircleDot className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                             <div className="flex justify-between items-start">
                                 <h4 className="text-xs font-semibold text-gray-700 truncate pr-2 group-hover:text-emerald-700">{rec.name}</h4>
                             </div>
                             <p className="text-[10px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                                <span>{rec.date}</span>
                             </p>
                        </div>
                    </button>
                ))}
             </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-gray-100 space-y-2">
        <button 
          onClick={onAddSession}
          className="w-full flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl hover:bg-gray-800 transition-all font-medium text-sm shadow-lg"
        >
          <Plus className="w-4 h-4" />
          New Player Profile
        </button>

        <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 bg-white text-red-600 py-2.5 rounded-xl border border-gray-200 hover:bg-red-50 hover:border-red-100 transition-all font-medium text-sm"
        >
            <LogOut className="w-4 h-4" />
            {isGuest ? "Exit Guest Mode" : "Sign Out"}
        </button>
      </div>
    </div>
  );
};

export default LeftSidebar;