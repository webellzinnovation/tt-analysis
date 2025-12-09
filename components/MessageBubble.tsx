import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Role } from '../types';
import { Bot, User, BrainCircuit, Globe, Copy, ThumbsUp, ThumbsDown, Edit3, Check } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  onAddToEditor?: (text: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onAddToEditor }) => {
  const isUser = message.role === Role.USER;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[95%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-4`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
          isUser ? 'bg-gray-800' : 'bg-white border border-gray-200'
        }`}>
           {isUser ? (
             <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User" className="w-full h-full rounded-full" />
           ) : (
             <div className="bg-emerald-100 p-1.5 rounded-full">
               <Bot className="w-5 h-5 text-emerald-600" />
             </div>
           )}
        </div>

        {/* Content */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} flex-1 min-w-0`}>
          <div
            className={`p-5 rounded-2xl markdown-body text-sm leading-relaxed ${
              isUser
                ? 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tr-none'
                : 'bg-emerald-50/80 text-gray-800 rounded-tl-none border border-emerald-100/50'
            }`}
          >
            {/* Loading / Thinking Indicator */}
            {message.isThinking ? (
              <div className="flex items-center gap-2 text-gray-500 animate-pulse">
                <BrainCircuit className="w-4 h-4 text-emerald-500" />
                <span>Analysing equipment physics...</span>
              </div>
            ) : (
              <ReactMarkdown>{message.text}</ReactMarkdown>
            )}
            
            {/* Grounding Sources */}
            {!message.isThinking && message.groundingChunks && message.groundingChunks.length > 0 && (
              <div className="mt-4 pt-3 border-t border-emerald-100/50">
                 <h4 className="text-xs font-semibold uppercase text-emerald-600 flex items-center gap-1 mb-2">
                    <Globe className="w-3 h-3" /> Sources
                 </h4>
                 <div className="flex flex-wrap gap-2">
                    {message.groundingChunks.map((chunk, idx) => (
                        chunk.web?.uri ? (
                            <a 
                                key={idx} 
                                href={chunk.web.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs bg-white hover:bg-emerald-50 text-emerald-700 px-2 py-1 rounded border border-emerald-200 transition-colors truncate max-w-xs"
                            >
                                {chunk.web.title || chunk.web.uri}
                            </a>
                        ) : null
                    ))}
                 </div>
              </div>
            )}
          </div>
          
          {/* Action Row (Bot Only) */}
          {!isUser && !message.isThinking && (
            <div className="flex items-center gap-4 mt-2 px-1">
                <button className="text-gray-400 hover:text-emerald-600 transition-colors flex items-center gap-1 text-xs font-medium">
                    <ThumbsUp className="w-3.5 h-3.5" />
                </button>
                <button className="text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1 text-xs font-medium">
                    <ThumbsDown className="w-3.5 h-3.5" />
                </button>
                <div className="h-3 w-px bg-gray-200 mx-1"></div>
                <button 
                    onClick={handleCopy}
                    className="text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1 text-xs font-medium"
                >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />} 
                    <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                </button>
                {onAddToEditor && (
                    <button 
                        onClick={() => onAddToEditor(message.text)}
                        className="text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1 text-xs font-medium"
                    >
                        <Edit3 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Add to Editor</span>
                    </button>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;