import React from 'react';
import { ChatSession } from '../types';
import { Plus, Users, User, Trash2, Activity } from 'lucide-react';

interface LeftSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onAddSession: () => void;
  onDeleteSession: (e: React.MouseEvent, id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({ 
  sessions, 
  activeSessionId, 
  onSelectSession, 
  onAddSession, 
  onDeleteSession,
  isOpen,
  onClose
}) => {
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

      {/* Player List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 px-2">
          Players
        </div>
        
        {sessions.map((session) => (
          <div 
            key={session.id}
            onClick={() => onSelectSession(session.id)}
            className={`
              group relative flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all
              ${activeSessionId === session.id 
                ? 'bg-emerald-50 border border-emerald-100' 
                : 'hover:bg-gray-50 border border-transparent'}
            `}
          >
            <div className={`
              w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
              ${activeSessionId === session.id 
                ? 'bg-emerald-200 text-emerald-800' 
                : 'bg-gray-100 text-gray-500'}
            `}>
              {session.profile.name.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
            </div>
            
            <div className="flex-1 min-w-0">
              <h3 className={`text-sm font-medium truncate ${activeSessionId === session.id ? 'text-gray-900' : 'text-gray-700'}`}>
                {session.profile.name || "Unnamed Player"}
              </h3>
              <p className="text-xs text-gray-400 truncate">
                {session.profile.style}
              </p>
            </div>

            {sessions.length > 1 && (
              <button 
                onClick={(e) => onDeleteSession(e, session.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-white transition-all"
                title="Delete Player"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-gray-100">
        <button 
          onClick={onAddSession}
          className="w-full flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl hover:bg-gray-800 transition-all font-medium text-sm shadow-lg"
        >
          <Plus className="w-4 h-4" />
          New Player Profile
        </button>
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
            <Users className="w-3 h-3" />
            <span>{sessions.length} Active Players</span>
        </div>
      </div>
    </div>
  );
};

export default LeftSidebar;