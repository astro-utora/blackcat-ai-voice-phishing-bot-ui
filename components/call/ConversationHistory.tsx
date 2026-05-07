import React, { useEffect, useRef } from 'react';
import { useStreamingAvatarContext, Message, MessageSender } from '../hooks/context';

interface ConversationHistoryProps {
  className?: string;
  showTimestamps?: boolean;
  maxHeight?: string;
}

export const ConversationHistory: React.FC<ConversationHistoryProps> = ({
  className = '',
  showTimestamps = true,
  maxHeight = '400px',
}) => {
  const { messages, isAvatarTalking, callState } = useStreamingAvatarContext();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000); // Convert from Unix timestamp
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // Get message styling based on sender
  const getMessageStyling = (sender: MessageSender) => {
    if (sender === MessageSender.USER) {
      return {
        container: 'justify-end',
        bubble: 'bg-blue-600 text-white',
        label: 'User',
      };
    } else {
      return {
        container: 'justify-start',
        bubble: 'bg-gray-200 text-gray-900',
        label: 'Assistant',
      };
    }
  };

  if (!callState.is_active && messages.length === 0) {
    return (
      <div className={`bg-white border border-gray-300 rounded-xl p-6 ${className}`}>
        <div className="text-center text-gray-600">
          <div className="mb-4">
            <svg className="w-16 h-16 mx-auto text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.959 8.959 0 01-4.906-1.681L3 21l2.681-5.094A8.959 8.959 0 013 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-700 mb-2">Conversation not started</h3>
          <p className="text-sm">Here you will be able to view the conversation history</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white border border-gray-300 rounded-xl overflow-hidden flex flex-col ${className}`}>
      {/* Header */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">Conversation History</h3>
            {callState.phone_number && (
              <p className="text-sm text-gray-600">
                {callState.phone_number}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {callState.is_active && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-green-600">Live</span>
              </div>
            )}
            <div className="text-sm text-gray-600">
              {messages.length} message{messages.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div 
        ref={containerRef}
        className="flex-1 p-4 sm:p-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100"
        style={{ maxHeight }}
      >
        {messages.length === 0 ? (
          <div className="text-center text-gray-600 py-8">
            <p>No messages yet. Waiting for conversation to start...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => {
              const styling = getMessageStyling(message.sender);
              
              return (
                <div key={message.id} className={`flex ${styling.container}`}>
                  <div className="max-w-[85%] sm:max-w-xs md:max-w-md lg:max-w-lg">
                    {/* Message bubble */}
                    <div className={`rounded-lg px-3 sm:px-4 py-2 sm:py-3 ${styling.bubble} shadow-sm`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium opacity-75">
                          {styling.label}
                        </span>
                        {showTimestamps && (
                          <span className="text-xs opacity-50">
                            {formatTimestamp(message.timestamp)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm leading-relaxed break-words">
                        {message.content}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Footer with stats - always stick to bottom */}
      <div className="bg-gray-50 px-4 sm:px-6 py-3 border-t border-gray-200 flex-shrink-0">
        {messages.length > 0 ? (
          <>
            <div className="flex items-center justify-between text-xs text-gray-600">
              <div>
                User messages: {messages.filter(m => m.sender === MessageSender.USER).length}
              </div>
              <div>
                Assistant messages: {messages.filter(m => m.sender === MessageSender.ASSISTANT).length}
              </div>
            </div>
            {isAvatarTalking && (
              <div className="mt-2 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-blue-600">Avatar is speaking...</span>
              </div>
            )}
          </>
        ) : (
          <div className="text-center text-xs text-gray-600">
            Conversation not started - it will show here
          </div>
        )}
      </div>
    </div>
  );
};

// Enhanced conversation history with search and filtering
export const EnhancedConversationHistory: React.FC<ConversationHistoryProps & {
  searchable?: boolean;
  filterable?: boolean;
}> = ({
  searchable = false,
  filterable = false,
  ...props
}) => {
  const { messages } = useStreamingAvatarContext();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterSender, setFilterSender] = React.useState<MessageSender | 'all'>('all');

  // Filter and search messages
  const filteredMessages = React.useMemo(() => {
    let filtered = messages;

    // Filter by sender
    if (filterSender !== 'all') {
      filtered = filtered.filter(message => message.sender === filterSender);
    }

    // Search in message content
    if (searchTerm.trim()) {
      filtered = filtered.filter(message =>
        message.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  }, [messages, filterSender, searchTerm]);

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      {(searchable || filterable) && (
        <div className="bg-white border border-gray-300 rounded-xl p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {searchable && (
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
            
            {filterable && (
              <div>
                <select
                  value={filterSender}
                  onChange={(e) => setFilterSender(e.target.value as MessageSender | 'all')}
                  className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="all">All messages</option>
                  <option value={MessageSender.USER}>User only</option>
                  <option value={MessageSender.ASSISTANT}>Assistant only</option>
                </select>
              </div>
            )}
          </div>
          
          {(searchTerm || filterSender !== 'all') && (
            <div className="mt-2 text-sm text-gray-600">
              Showing {filteredMessages.length} of {messages.length} messages
            </div>
          )}
        </div>
      )}

      {/* Conversation History with filtered messages */}
      <ConversationHistory {...props} />
    </div>
  );
};