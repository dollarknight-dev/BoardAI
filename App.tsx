import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Persona, Message } from './types';
import { INITIAL_BOARD_MEMBERS } from './constants';
import { getSinglePersonaResponse, getSummaryOfConversation } from './services/geminiService';
import { generateAndPlaySpeech } from './services/elevenLabsService';
import BoardMember from './components/BoardMember';
import PersonaEditor from './components/PersonaEditor';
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
  ELEVENLABS_API_KEY: 'c92f314f047c59fbebbb39a6850c31f9',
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

      const savedApiKey = localStorage.getItem(LOCAL_STORAGE_KEYS.ELEVENLABS_API_KEY);
      setElevenLabsApiKey(savedApiKey || '');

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

  const renderMessage = (message: Message) => {
    const persona = boardMembers.find(p => p.id === message.personaId);
    if (message.role === 'user') {
      return (
        <div key={message.id} className="flex items-start gap-3 justify-end">
          <div className="bg-blue-600 rounded-lg p-3 max-w-lg">
            <p className="text-white">{message.content}</p>
          </div>
          <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center flex-shrink-0">
            <UserIcon />
          </div>
        </div>
      );
    } else { // 'model'
      return (
        <div key={message.id} className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0">
            {persona ? <img src={persona.imageUrl} alt={persona.name} className="w-full h-full rounded-full object-cover" /> : <BotIcon />}
          </div>
          <div className="bg-gray-700 rounded-lg p-3 max-w-lg">
            {persona && <p className="font-bold text-sm text-indigo-300 mb-1">{persona.name}</p>}
            <p className="text-gray-200">{message.content}</p>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center p-4 font-sans relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] opacity-10"></div>
      
      <div className="text-center z-10 mb-4">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-100">AI Board of Directors</h1>
        <p className="text-gray-400 mt-2">Pose your challenge. Get expert advice.</p>
      </div>
      
      <div className="w-full max-w-7xl mx-auto z-10 flex-grow flex items-center justify-center">
        <div className="relative w-full h-[550px] md:h-[600px] lg:h-[650px]" style={{ perspective: '1000px' }}>
          <div className="absolute inset-0 bg-gray-800/50 rounded-full blur-2xl"></div>
          <div className="absolute inset-x-0 top-1/2 h-1/2 bg-black/30 rounded-full blur-3xl"></div>

          {/* Board Members */}
          <div className="absolute w-full h-full">
            {boardMembers.map((member, index) => {
              const positions = [
                { top: '0', left: '50%', transform: 'translateX(-50%) translateY(-20%)' },
                { top: '30%', left: '0', transform: 'translateX(-25%)' },
                { top: '70%', left: '0', transform: 'translateX(-33%)' },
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
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl h-[95%] max-h-[580px] bg-gray-800/80 backdrop-blur-sm rounded-xl shadow-2xl flex flex-col z-20 border border-gray-700">
            <div ref={chatContainerRef} className="flex-1 p-6 space-y-6 overflow-y-auto">
              {messages.length === 0 && (
                  <div className="text-center text-gray-400 h-full flex items-center justify-center">
                      <p>Welcome to the boardroom. What challenge are you facing today?</p>
                  </div>
              )}
              {messages.map(renderMessage)}
              {isLoading && !speakingMemberId && (
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0"><BotIcon /></div>
                  <div className="bg-gray-700 rounded-lg p-3 max-w-lg"><p className="text-gray-400 italic">The board is thinking...</p></div>
                </div>
              )}
              {isLoading && speakingMemberId && (
                 <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center flex-shrink-0 animate-pulse">
                        {boardMembers[turnIndex ?? 0] ? 
                            <img src={boardMembers[turnIndex ?? 0].imageUrl} alt={boardMembers[turnIndex ?? 0].name} className="w-full h-full rounded-full object-cover" /> 
                            : <BotIcon />
                        }
                    </div>
                    <div className="bg-gray-700 rounded-lg p-3 max-w-lg">
                        <p className="text-gray-400 italic">{boardMembers[turnIndex ?? 0]?.name || 'The board'} is thinking...</p>
                    </div>
                 </div>
              )}
            </div>
            <form onSubmit={handleSubmit} className="p-4 border-t border-gray-700">
              <div className="flex items-center bg-gray-900 rounded-lg">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={isListening ? "Listening..." : (turnIndex === null ? "Ask the board a new question..." : "Respond or ask a follow-up...")}
                  className="w-full bg-transparent p-3 text-gray-200 placeholder-gray-500 focus:outline-none"
                  disabled={isLoading}
                />
                 <button
                    type="button"
                    onClick={() => setIsMuted(prev => !prev)}
                    className="p-3 text-gray-400 hover:text-white transition-colors"
                    aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {isMuted ? <SpeakerOffIcon /> : <SpeakerOnIcon />}
                  </button>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={handleToggleListening}
                    disabled={isLoading}
                    className="p-3 text-gray-400 hover:text-white disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                    aria-label={isListening ? 'Stop listening' : 'Start listening'}
                  >
                    <MicrophoneIcon isListening={isListening} />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isLoading || !userInput.trim()}
                  className="p-3 text-gray-400 hover:text-white disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                  aria-label="Send message"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-gray-500 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <SendIcon />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      
      <button 
        onClick={() => setIsEditing(true)} 
        className="fixed top-4 right-4 bg-gray-800/80 backdrop-blur-sm p-3 rounded-full text-gray-400 hover:text-white transition-colors z-30"
        aria-label="Edit Board Members"
      >
        <EditIcon />
      </button>

      {isEditing && (
        <PersonaEditor
          personas={boardMembers}
          setPersonas={setBoardMembers}
          onClose={() => setIsEditing(false)}
          elevenLabsApiKey={elevenLabsApiKey}
          setElevenLabsApiKey={setElevenLabsApiKey}
        />
      )}
    </div>
  );
}