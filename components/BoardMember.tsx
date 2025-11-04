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
      <div className={`relative rounded-full p-1 transition-all duration-300 ${isSpeaking ? 'bg-indigo-500' : 'bg-gray-600/50'}`}>
        <div className={`absolute -inset-1 rounded-full ${isSpeaking ? 'bg-indigo-500 animate-pulse' : ''}`}></div>
        <img
          src={persona.imageUrl}
          alt={persona.name}
          className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-2 border-gray-800"
        />
      </div>
      <p className="mt-2 text-sm md:text-base font-medium text-gray-200 transition-opacity duration-300">{persona.name}</p>
    </div>
  );
};

export default BoardMember;