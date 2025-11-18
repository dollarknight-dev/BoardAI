import React from 'react';
import { Persona } from '../types';

interface BoardMemberProps {
  persona: Persona;
  isSpeaking: boolean;
}

const BoardMember: React.FC<BoardMemberProps> = ({ persona, isSpeaking }) => {
  if (!persona) return null;

  return (
    <div className="flex flex-col items-center group transform transition-transform duration-300 hover:scale-110">
      <div className={`relative rounded-full p-1 transition-all duration-300`} style={{ 
        backgroundColor: isSpeaking ? 'rgba(68, 178, 123, 0.5)' : 'rgba(34, 65, 84, 0.3)',
        boxShadow: isSpeaking ? '0 0 30px rgba(68, 178, 123, 0.5)' : 'none'
      }}>
        {isSpeaking && <div className="absolute -inset-1 rounded-full animate-pulse" style={{ backgroundColor: 'rgba(68, 178, 123, 0.4)' }}></div>}
        <img
          src={persona.imageUrl}
          alt={persona.name}
          className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-2 relative z-10"
          style={{ borderColor: isSpeaking ? '#44b27b' : '#224154' }}
        />
      </div>
      <p className="mt-2 text-sm md:text-base font-medium transition-opacity duration-300" style={{ color: isSpeaking ? '#44b27b' : '#d1d5db' }}>{persona.name}</p>
    </div>
  );
};

export default BoardMember;