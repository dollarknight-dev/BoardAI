import React from 'react';
import { Session } from '../types';

interface SessionsListProps {
  sessions: Session[];
  onLoadSession: (session: Session) => void;
  onDeleteSession: (sessionId: string) => void;
  onSaveCurrentSession: () => void;
  onStartNewSession: () => void;
  onClose: () => void;
}

export default function SessionsList({
  sessions,
  onLoadSession,
  onDeleteSession,
  onSaveCurrentSession,
  onStartNewSession,
  onClose,
}: SessionsListProps) {
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col" style={{ 
        backgroundColor: 'rgba(34, 65, 84, 0.95)', 
        border: '1px solid rgba(68, 178, 123, 0.3)' 
      }}>
        <div className="p-6" style={{ borderBottom: '1px solid rgba(68, 178, 123, 0.2)' }}>
          <h2 className="text-2xl font-bold text-white">Saved Sessions</h2>
          <p className="text-gray-300 mt-1">Click a session to resume or manage your previous conversations</p>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {sessions.length === 0 ? (
            <div className="text-center text-gray-300 py-8">
              <p>No saved sessions yet</p>
              <p className="text-sm mt-2">Your sessions will appear here when you save them</p>
            </div>
          ) : (
            sessions.map(session => (
              <div
                key={session.id}
                className="rounded-lg p-4 transition-all cursor-pointer group"
                style={{ 
                  backgroundColor: 'rgba(13, 27, 35, 0.5)',
                  border: '1px solid rgba(68, 178, 123, 0.2)'
                }}
              >
                <div
                  onClick={() => onLoadSession(session)}
                  className="flex-1 mb-3"
                >
                  <h3 className="font-semibold text-white group-hover:transition-colors" style={{ 
                    color: 'white'
                  }} onMouseEnter={(e) => e.currentTarget.style.color = '#5dd39a'} onMouseLeave={(e) => e.currentTarget.style.color = 'white'}>
                    {session.name}
                  </h3>
                  <p className="text-sm text-gray-300 mt-1">
                    {session.messages.length} messages • {formatDate(session.timestamp)}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  className="text-sm px-3 py-1 rounded transition-all"
                  style={{ 
                    backgroundColor: 'rgba(220, 38, 38, 0.2)',
                    color: '#f87171',
                    border: '1px solid rgba(220, 38, 38, 0.3)'
                  }}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>

        <div className="p-6 flex gap-3" style={{ borderTop: '1px solid rgba(68, 178, 123, 0.2)' }}>
          <button
            onClick={onSaveCurrentSession}
            className="flex-1 text-white font-semibold py-2 rounded-lg transition-all hover:shadow-lg"
            style={{ 
              backgroundColor: '#44b27b',
              border: '1px solid #5dd39a'
            }}
          >
            Save Current Session
          </button>
          <button
            onClick={onStartNewSession}
            className="flex-1 text-white font-semibold py-2 rounded-lg transition-all"
            style={{ 
              backgroundColor: 'rgba(34, 65, 84, 0.6)',
              border: '1px solid rgba(68, 178, 123, 0.3)'
            }}
          >
            New Session
          </button>
          <button
            onClick={onClose}
            className="flex-1 text-white font-semibold py-2 rounded-lg transition-all"
            style={{ 
              backgroundColor: 'rgba(34, 65, 84, 0.6)',
              border: '1px solid rgba(68, 178, 123, 0.3)'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
