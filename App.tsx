import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Persona, Message, Session } from './types';
import { INITIAL_BOARD_MEMBERS } from './constants';
import { getSinglePersonaResponse, getSummaryOfConversation } from './services/geminiService';
import { generateAndPlaySpeech } from './services/elevenLabsService';
import BoardMember from './components/BoardMember';
import PersonaEditor from './components/PersonaEditor';
import SessionsList from './components/SessionsList';
import { EditIcon } from './components/icons/EditIcon';
import { SendIcon } from './components/icons/SendIcon';
import { UserIcon } from './components/icons/UserIcon';
import { BotIcon } from './components/icons/BotIcon';
import { MicrophoneIcon } from './components/icons/MicrophoneIcon';
import { SpeakerOnIcon } from './components/icons/SpeakerOnIcon';
import { SpeakerOffIcon } from './components/icons/SpeakerOffIcon';

// Fix: Add types for the Web Speech API to resolve 'SpeechRecognition' not found errors.
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onend: () => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
}

interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
}

const LOCAL_STORAGE_KEYS = {
  BOARD_MEMBERS: 'ai_board_members',
  MESSAGES: 'ai_board_messages',
  SUMMARY: 'ai_board_summary',
  SESSIONS: 'ai_board_sessions',
  ELEVENLABS_API_KEY: 'elevenlabs_api_key',
};

// Extend window type for SpeechRecognition
declare global {
  interface Window {
    // Fix: Correctly type SpeechRecognition as a constructor.
    SpeechRecognition: { new (): SpeechRecognition };
    webkitSpeechRecognition: { new (): SpeechRecognition };
  }
}

export default function App() {
  const [boardMembers, setBoardMembers] = useState<Persona[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionSummary, setSessionSummary] = useState<string>('');
  const [projectContext, setProjectContext] = useState<string>('');
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [speakingMemberId, setSpeakingMemberId] = useState<string | null>(null);
  const [turnIndex, setTurnIndex] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elevenLabsApiKey, setElevenLabsApiKey] = useState<string>('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [showSessions, setShowSessions] = useState(false);


  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Speech Recognition setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0])
          .map(result => result.transcript)
          .join('');
        setUserInput(transcript);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);
  
  // Fetch project context on initial render
  useEffect(() => {
    fetch('/CONTEXT.md')
      .then(response => {
        if (!response.ok) {
          console.warn("CONTEXT.md not found, proceeding without project context.");
          return '';
        }
        return response.text();
      })
      .then(text => setProjectContext(text))
      .catch(error => console.error("Failed to load project context:", error));
  }, []);

  // Load state from localStorage on initial render
  useEffect(() => {
    try {
      const savedMembers = localStorage.getItem(LOCAL_STORAGE_KEYS.BOARD_MEMBERS);
      const parsedMembers = savedMembers ? JSON.parse(savedMembers) : null;
      
      // Validate that savedMembers is a non-empty array with valid persona data
      if (Array.isArray(parsedMembers) && parsedMembers.length > 0 && parsedMembers[0].id && parsedMembers[0].name) {
        setBoardMembers(parsedMembers);
      } else {
        setBoardMembers(INITIAL_BOARD_MEMBERS);
      }

      const savedMessages = localStorage.getItem(LOCAL_STORAGE_KEYS.MESSAGES);
      setMessages(savedMessages ? JSON.parse(savedMessages) : []);

      const savedSummary = localStorage.getItem(LOCAL_STORAGE_KEYS.SUMMARY);
      setSessionSummary(savedSummary || '');

      const envApiKey = import.meta.env.VITE_ELEVENLABS_API_KEY;
      const savedApiKey = localStorage.getItem(LOCAL_STORAGE_KEYS.ELEVENLABS_API_KEY);
      setElevenLabsApiKey(envApiKey || savedApiKey || '');

      const savedSessions = localStorage.getItem(LOCAL_STORAGE_KEYS.SESSIONS);
      setSessions(savedSessions ? JSON.parse(savedSessions) : []);

    } catch (error) {
      console.error("Failed to load from localStorage:", error);
      setBoardMembers(INITIAL_BOARD_MEMBERS);
    }
  }, []);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.BOARD_MEMBERS, JSON.stringify(boardMembers));
  }, [boardMembers]);
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
  }, [messages]);
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.SUMMARY, sessionSummary);
  }, [sessionSummary]);
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }, [sessions]);
  useEffect(() => {
    if (elevenLabsApiKey) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.ELEVENLABS_API_KEY, elevenLabsApiKey);
    }
  }, [elevenLabsApiKey]);


  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchPersonaResponse = async (index: number, currentHistory: Message[], summary?: string) => {
    setIsLoading(true);
    const currentPersona = boardMembers[index];
    setSpeakingMemberId(currentPersona.id);

    try {
      const responseText = await getSinglePersonaResponse(currentHistory, currentPersona, boardMembers, summary);

      // Non-blocking call to generate and play audio with ElevenLabs
      if (elevenLabsApiKey && currentPersona.elevenLabsVoiceId) {
        if (!audioContextRef.current) {
          try {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          } catch (e) {
            console.error("Web Audio API is not supported in this browser.", e);
          }
        }
        if (audioContextRef.current) {
            generateAndPlaySpeech(responseText, currentPersona.elevenLabsVoiceId, elevenLabsApiKey, audioContextRef.current, isMuted);
        }
      }

      const aiMessage: Message = {
        id: `${Date.now()}-${currentPersona.id}`,
        role: 'model',
        content: responseText,
        personaId: currentPersona.id,
      };
      
      const updatedMessages = [...currentHistory, aiMessage];
      setMessages(updatedMessages);

      if (index === boardMembers.length - 1) {
        setTurnIndex(null); // End of session
        const summaryMessage: Message = { id: Date.now().toString(), role: 'model', content: "Summarizing discussion for board records..."};
        setMessages(prev => [...prev, summaryMessage]);

        const newSummary = await getSummaryOfConversation(updatedMessages);
        setSessionSummary(prev => prev ? `${prev}\n\n---\n\n${newSummary}` : newSummary);

        setMessages(prev => prev.filter(m => m.id !== summaryMessage.id)); // remove summary loading
        const endMessage: Message = {
          id: (Date.now()+1).toString(),
          role: 'model',
          content: "All board members have contributed. The floor is open for a new topic.",
        };
        setMessages(prev => [...prev, endMessage]);

      }
    } catch (error) {
      console.error("Error getting persona response:", error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'model',
        content: `Sorry, ${currentPersona.name} is unable to comment right now. The session has ended.`,
      };
      setMessages(prev => [...prev, errorMessage]);
      setTurnIndex(null); // Reset on error
    } finally {
      setIsLoading(false);
      setSpeakingMemberId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;

    if (isListening) {
      recognitionRef.current?.stop();
    }

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: userInput };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setUserInput('');

    if (turnIndex === null) {
      // Start a new session, provide project context and long-term summary
      setTurnIndex(0);
      const combinedSummary = [projectContext, sessionSummary].filter(Boolean).join('\n\n---\n\n');
      fetchPersonaResponse(0, newMessages, combinedSummary);
    } else {
      // Continue the session, no summary needed as context is in current history
      const nextTurn = turnIndex + 1;
      if (nextTurn < boardMembers.length) {
        setTurnIndex(nextTurn);
        fetchPersonaResponse(nextTurn, newMessages);
      }
    }
  };
  
  const handleToggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setUserInput('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const saveCurrentSession = async () => {
    if (messages.length === 0) {
      alert('No messages to save');
      return;
    }

    let sessionName = sessionSummary.split('\n')[0];
    if (sessionName.length > 100) {
      sessionName = sessionName.substring(0, 100) + '...';
    }
    if (!sessionName.trim()) {
      const userMessages = messages.filter(m => m.role === 'user').map(m => m.content);
      sessionName = userMessages[0] || 'Untitled Session';
      if (sessionName.length > 100) {
        sessionName = sessionName.substring(0, 100) + '...';
      }
    }

    const newSession: Session = {
      id: Date.now().toString(),
      name: sessionName,
      summary: sessionSummary,
      messages: messages,
      timestamp: Date.now(),
    };

    setSessions(prev => [newSession, ...prev]);
    setMessages([]);
    setSessionSummary('');
    setTurnIndex(null);
    setShowSessions(false);
  };

  const loadSession = (session: Session) => {
    setMessages(session.messages);
    setSessionSummary(session.summary);
    setTurnIndex(null);
    setShowSessions(false);
  };

  const deleteSession = (sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
  };

  const startNewSession = () => {
    setMessages([]);
    setSessionSummary('');
    setTurnIndex(null);
    setShowSessions(false);
  };

  const renderMessage = (message: Message) => {
    const persona = boardMembers.find(p => p.id === message.personaId);
    if (message.role === 'user') {
      return (
        <div key={message.id} className="flex items-start gap-3 justify-end">
          <div className="rounded-lg p-3 max-w-lg" style={{ backgroundColor: '#44b27b' }}>
            <p className="text-white">{message.content}</p>
          </div>
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#224154' }}>
            <UserIcon />
          </div>
        </div>
      );
    } else { // 'model'
      return (
        <div key={message.id} className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(68, 178, 123, 0.2)' }}>
            {persona ? <img src={persona.imageUrl} alt={persona.name} className="w-full h-full rounded-full object-cover" /> : <BotIcon />}
          </div>
          <div className="rounded-lg p-3 max-w-lg" style={{ backgroundColor: 'rgba(34, 65, 84, 0.6)', border: '1px solid rgba(68, 178, 123, 0.2)' }}>
            {persona && <p className="font-bold text-sm mb-1" style={{ color: '#5dd39a' }}>{persona.name}</p>}
            <p className="text-gray-100">{message.content}</p>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="text-white min-h-screen flex flex-col items-center p-4 font-sans relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a2f3a 0%, #0d1b23 100%)' }}>
      <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(68, 178, 123, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(34, 65, 84, 0.1) 0%, transparent 50%)' }}></div>
      
      <div className="text-center z-10 mb-4">
        <h1 className="text-4xl md:text-6xl font-bold mb-2" style={{ 
          background: 'linear-gradient(135deg, #44b27b 0%, #5dd39a 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>Dollarknight AI Board</h1>
        <p className="text-gray-300 mt-2 text-lg">Pose your challenge. Get expert advice.</p>
      </div>
      
      <div className="w-full max-w-7xl mx-auto z-10 flex-grow flex items-center justify-center">
        <div className="relative w-full h-[550px] md:h-[600px] lg:h-[650px]" style={{ perspective: '1000px' }}>
          <div className="absolute inset-0 rounded-full blur-3xl opacity-30" style={{ background: 'radial-gradient(circle, rgba(68, 178, 123, 0.3) 0%, transparent 70%)' }}></div>
          <div className="absolute inset-x-0 top-1/2 h-1/2 rounded-full blur-3xl opacity-20" style={{ background: 'radial-gradient(circle, rgba(34, 65, 84, 0.4) 0%, transparent 70%)' }}></div>

          {/* Board Members */}
          <div className="absolute w-full h-full">
            {boardMembers.map((member, index) => {
              const positions = [
                { top: '0', left: '50%', transform: 'translateX(-50%) translateY(-20%)' },
                { top: '30%', left: '0', transform: 'translateX(-25%)' },
                { top: '70%', right: '0', transform: 'translateX(33%)' },
                { top: '30%', right: '0', transform: 'translateX(25%)' },
                { top: '70%', right: '0', transform: 'translateX(33%)' },
              ];
              const style = positions[index] || {};
              return (
                 <div key={member.id} className="absolute" style={style}>
                    <BoardMember persona={member} isSpeaking={speakingMemberId === member.id} />
                 </div>
              )
            })}
          </div>

          {/* Centered Chat UI */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[95%] max-h-[580px] rounded-xl shadow-2xl flex flex-col z-20 border backdrop-blur-md" style={{ 
            backgroundColor: 'rgba(34, 65, 84, 0.75)', 
            borderColor: 'rgba(68, 178, 123, 0.3)',
            boxShadow: '0 0 30px rgba(68, 178, 123, 0.15)'
          }}>
            <div ref={chatContainerRef} className="flex-1 p-6 space-y-6 overflow-y-auto">
              {messages.length === 0 && (
                  <div className="text-center text-gray-300 h-full flex items-center justify-center">
                      <p className="text-lg">Welcome to the boardroom. What challenge are you facing today?</p>
                  </div>
              )}
              {messages.map(renderMessage)}
              {isLoading && !speakingMemberId && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(68, 178, 123, 0.2)' }}><BotIcon /></div>
                  <div className="rounded-lg p-3 max-w-lg" style={{ backgroundColor: 'rgba(34, 65, 84, 0.6)', border: '1px solid rgba(68, 178, 123, 0.2)' }}><p className="text-gray-300 italic">The board is thinking...</p></div>
                </div>
              )}
              {isLoading && speakingMemberId && (
                 <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse" style={{ backgroundColor: 'rgba(68, 178, 123, 0.2)' }}>
                        {boardMembers[turnIndex ?? 0] ? 
                            <img src={boardMembers[turnIndex ?? 0].imageUrl} alt={boardMembers[turnIndex ?? 0].name} className="w-full h-full rounded-full object-cover" /> 
                            : <BotIcon />
                        }
                    </div>
                    <div className="rounded-lg p-3 max-w-lg" style={{ backgroundColor: 'rgba(34, 65, 84, 0.6)', border: '1px solid rgba(68, 178, 123, 0.2)' }}>
                        <p className="text-gray-300 italic">{boardMembers[turnIndex ?? 0]?.name || 'The board'} is thinking...</p>
                    </div>
                 </div>
              )}
            </div>
            <form onSubmit={handleSubmit} className="p-4 border-t" style={{ borderColor: 'rgba(68, 178, 123, 0.2)' }}>
              <div className="flex items-center rounded-lg" style={{ backgroundColor: 'rgba(13, 27, 35, 0.8)' }}>
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={isListening ? "Listening..." : (turnIndex === null ? "Ask the board a new question..." : "Respond or ask a follow-up...")}
                  className="w-full bg-transparent p-3 text-gray-100 placeholder-gray-400 focus:outline-none"
                  disabled={isLoading}
                />
                 <button
                    type="button"
                    onClick={() => setIsMuted(prev => !prev)}
                    className="p-3 transition-colors"
                    style={{ color: isMuted ? '#f87171' : '#44b27b' }}
                    aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {isMuted ? <SpeakerOffIcon /> : <SpeakerOnIcon />}
                  </button>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleListening}
                    disabled={isLoading}
                    className="p-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ color: isListening ? '#44b27b' : '#9ca3af' }}
                    aria-label={isListening ? 'Stop listening' : 'Start listening'}
                  >
                    <MicrophoneIcon isListening={isListening} />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading || !userInput.trim()}
                  className="p-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ color: userInput.trim() && !isLoading ? '#44b27b' : '#9ca3af' }}
                  aria-label="Send message"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 rounded-full animate-spin" style={{ borderColor: '#44b27b', borderTopColor: 'transparent' }}></div>
                  ) : (
                    <SendIcon />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      
      <div className="fixed top-4 right-4 flex gap-2 z-30">
        <button 
          onClick={() => setShowSessions(true)} 
          className="backdrop-blur-sm px-4 py-2 rounded-full transition-all text-sm font-medium hover:shadow-lg"
          style={{ 
            backgroundColor: 'rgba(34, 65, 84, 0.8)', 
            color: '#44b27b',
            border: '1px solid rgba(68, 178, 123, 0.3)'
          }}
          aria-label="View Sessions"
        >
          Sessions ({sessions.length})
        </button>
        <button 
          onClick={() => saveCurrentSession()} 
          disabled={messages.length === 0}
          className="backdrop-blur-sm px-4 py-2 rounded-full transition-all text-sm font-medium hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ 
            backgroundColor: 'rgba(34, 65, 84, 0.8)', 
            color: messages.length > 0 ? '#44b27b' : '#6b7280',
            border: '1px solid rgba(68, 178, 123, 0.3)'
          }}
          aria-label="Save Current Session"
        >
          Save
        </button>
        <button 
          onClick={() => setIsEditing(true)} 
          className="backdrop-blur-sm p-3 rounded-full transition-all hover:shadow-lg"
          style={{ 
            backgroundColor: 'rgba(34, 65, 84, 0.8)', 
            color: '#44b27b',
            border: '1px solid rgba(68, 178, 123, 0.3)'
          }}
          aria-label="Edit Board Members"
        >
          <EditIcon />
        </button>
      </div>

      {isEditing && (
        <PersonaEditor
          personas={boardMembers}
          setPersonas={setBoardMembers}
          onClose={() => setIsEditing(false)}
          elevenLabsApiKey={elevenLabsApiKey}
          setElevenLabsApiKey={setElevenLabsApiKey}
        />
      )}

      {showSessions && (
        <SessionsList
          sessions={sessions}
          onLoadSession={loadSession}
          onDeleteSession={deleteSession}
          onSaveCurrentSession={saveCurrentSession}
          onStartNewSession={startNewSession}
          onClose={() => setShowSessions(false)}
        />
      )}
    </div>
  );
}