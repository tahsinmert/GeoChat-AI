import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { Bot, User, MapPin, Search, ExternalLink, Sparkles } from 'lucide-react';
import clsx from 'clsx';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';
  
  // Deduplicate grounding chunks based on URI
  const uniqueGrounding = message.groundingChunks?.filter((chunk, index, self) =>
    index === self.findIndex((c) => (
        (c.web?.uri && c.web.uri === chunk.web?.uri) || 
        (c.maps?.uri && c.maps.uri === chunk.maps?.uri)
    ))
  );

  return (
    <div className={clsx("flex w-full mb-6 animate-in fade-in slide-in-from-bottom-2 duration-500", isUser ? "justify-end" : "justify-start")}>
      <div className={clsx("flex max-w-[95%] md:max-w-[85%]", isUser ? "flex-row-reverse" : "flex-row")}>
        
        {/* Avatar */}
        <div className={clsx(
          "flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center mx-3 mt-1 shadow-sm",
          isUser 
            ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white" 
            : "bg-white border border-gray-100 text-blue-600"
        )}>
          {isUser ? <User size={18} /> : <Sparkles size={18} />}
        </div>

        {/* Content */}
        <div className={clsx(
          "flex flex-col p-5 shadow-sm",
          isUser 
            ? "bg-blue-600 text-white rounded-2xl rounded-tr-none" 
            : "bg-white border border-gray-100 rounded-2xl rounded-tl-none"
        )}>
            {/* Markdown Text */}
            <div className={clsx(
                "prose prose-sm max-w-none break-words leading-relaxed",
                isUser ? "prose-invert" : "prose-slate"
            )}>
                <ReactMarkdown>{message.text}</ReactMarkdown>
            </div>

            {/* Sources / Grounding */}
            {!isUser && uniqueGrounding && uniqueGrounding.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100/80">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Search size={10} /> Sources
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {uniqueGrounding.map((chunk, idx) => {
                            const isMap = !!chunk.maps;
                            const data = isMap ? chunk.maps : chunk.web;
                            if (!data) return null;

                            return (
                                <a 
                                    key={idx} 
                                    href={data.uri} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-200 rounded-full text-xs font-medium text-gray-600 hover:text-blue-600 transition-colors duration-200"
                                >
                                    {isMap ? <MapPin size={10} className="text-red-500" /> : <ExternalLink size={10} className="text-blue-500" />}
                                    <span className="truncate max-w-[150px]">{data.title || "Source"}</span>
                                </a>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;