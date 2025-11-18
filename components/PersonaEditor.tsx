import React, { useState } from 'react';
import { Persona } from '../types';
import { CloseIcon } from './icons/CloseIcon';

interface PersonaEditorProps {
  personas: Persona[];
  setPersonas: React.Dispatch<React.SetStateAction<Persona[]>>;
  onClose: () => void;
  elevenLabsApiKey: string;
  setElevenLabsApiKey: (key: string) => void;
}

const PersonaEditor: React.FC<PersonaEditorProps> = ({ personas, setPersonas, onClose, elevenLabsApiKey, setElevenLabsApiKey }) => {
  const [editingPersonas, setEditingPersonas] = useState<Persona[]>([...personas]);
  const [editingApiKey, setEditingApiKey] = useState(elevenLabsApiKey);

  const handleFieldChange = (index: number, field: keyof Persona, value: string) => {
    const updatedPersonas = [...editingPersonas];
    updatedPersonas[index] = { ...updatedPersonas[index], [field]: value };
    setEditingPersonas(updatedPersonas);
  };

  const handleSaveChanges = () => {
    setPersonas(editingPersonas);
    setElevenLabsApiKey(editingApiKey);
    localStorage.setItem('elevenlabs_api_key', editingApiKey);
    onClose();
  };
  
  const handleAddPersona = () => {
      if (editingPersonas.length >= 5) {
          alert("The board can have a maximum of 5 members.");
          return;
      }
      const newPersona: Persona = {
          id: (Date.now()).toString(),
          name: 'New Member',
          title: 'New Title',
          imageUrl: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=200&h=200&fit=crop&q=80',
          personaPrompt: 'You are...',
          elevenLabsVoiceId: '',
      };
      setEditingPersonas([...editingPersonas, newPersona]);
  }

  const handleRemovePersona = (id: string) => {
      if (editingPersonas.length <= 1) {
          alert("The board must have at least one member.");
          return;
      }
      setEditingPersonas(editingPersonas.filter(p => p.id !== id));
  }

  const handleClearMemory = () => {
    if (window.confirm("Are you sure you want to clear the board's entire memory? This will erase all chat history and summaries and cannot be undone.")) {
      localStorage.removeItem('ai_board_members');
      localStorage.removeItem('ai_board_messages');
      localStorage.removeItem('ai_board_summary');
      localStorage.removeItem('elevenlabs_api_key');
      window.location.reload();
    }
  }

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col" style={{ 
        backgroundColor: 'rgba(34, 65, 84, 0.95)', 
        border: '1px solid rgba(68, 178, 123, 0.3)' 
      }}>
        <div className="p-6 flex justify-between items-center" style={{ borderBottom: '1px solid rgba(68, 178, 123, 0.2)' }}>
          <h2 className="text-2xl font-bold text-white">Edit Board Members</h2>
          <button onClick={onClose} className="transition-colors" style={{ color: '#44b27b' }}>
            <CloseIcon />
          </button>
        </div>
        
        <div className="p-6 bg-opacity-50" style={{ 
          backgroundColor: 'rgba(13, 27, 35, 0.5)',
          borderBottom: '1px solid rgba(68, 178, 123, 0.2)'
        }}>
          <h3 className="text-lg font-semibold text-white mb-2">ElevenLabs Integration (for Speech)</h3>
          <p className="text-sm text-gray-300 mb-2">
            To enable speech, provide your ElevenLabs API key and assign a Voice ID to each board member.
          </p>
          <label className="text-xs" style={{ color: '#44b27b' }}>ElevenLabs API Key</label>
          <input
            type="password"
            placeholder="Enter your ElevenLabs API Key"
            value={editingApiKey}
            onChange={(e) => setEditingApiKey(e.target.value)}
            className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
            style={{ 
              backgroundColor: 'rgba(34, 65, 84, 0.6)', 
              borderColor: 'rgba(68, 178, 123, 0.3)',
              '--tw-ring-color': '#44b27b'
            } as React.CSSProperties}
          />
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {editingPersonas.map((persona, index) => (
            <div key={persona.id} className="p-4 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4" style={{ 
              backgroundColor: 'rgba(13, 27, 35, 0.6)',
              border: '1px solid rgba(68, 178, 123, 0.2)'
            }}>
              <div className="flex items-center gap-4">
                <img src={persona.imageUrl} alt={persona.name} className="w-16 h-16 rounded-full object-cover" />
                <div className="w-full">
                  <label className="text-xs" style={{ color: '#44b27b' }}>Name</label>
                  <input
                    type="text"
                    value={persona.name}
                    onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                    className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
                    style={{ 
                      backgroundColor: 'rgba(34, 65, 84, 0.6)', 
                      borderColor: 'rgba(68, 178, 123, 0.3)',
                      '--tw-ring-color': '#44b27b'
                    } as React.CSSProperties}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div>
                  <label className="text-xs" style={{ color: '#44b27b' }}>Image URL</label>
                  <input
                    type="text"
                    value={persona.imageUrl}
                    onChange={(e) => handleFieldChange(index, 'imageUrl', e.target.value)}
                    className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
                    style={{ 
                      backgroundColor: 'rgba(34, 65, 84, 0.6)', 
                      borderColor: 'rgba(68, 178, 123, 0.3)',
                      '--tw-ring-color': '#44b27b'
                    } as React.CSSProperties}
                  />
                </div>
                 <div>
                  <label className="text-xs" style={{ color: '#44b27b' }}>Title</label>
                  <input
                    type="text"
                    value={persona.title}
                    onChange={(e) => handleFieldChange(index, 'title', e.target.value)}
                    className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
                    style={{ 
                      backgroundColor: 'rgba(34, 65, 84, 0.6)', 
                      borderColor: 'rgba(68, 178, 123, 0.3)',
                      '--tw-ring-color': '#44b27b'
                    } as React.CSSProperties}
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs" style={{ color: '#44b27b' }}>Persona Prompt (How the AI should act)</label>
                <textarea
                  value={persona.personaPrompt}
                  onChange={(e) => handleFieldChange(index, 'personaPrompt', e.target.value)}
                  rows={3}
                  className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
                  style={{ 
                    backgroundColor: 'rgba(34, 65, 84, 0.6)', 
                    borderColor: 'rgba(68, 178, 123, 0.3)',
                    '--tw-ring-color': '#44b27b'
                  } as React.CSSProperties}
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs" style={{ color: '#44b27b' }}>ElevenLabs Voice ID (Optional)</label>
                <input
                    type="text"
                    placeholder="e.g., JBFqnCBsd6RMkjVDRZzb"
                    value={persona.elevenLabsVoiceId || ''}
                    onChange={(e) => handleFieldChange(index, 'elevenLabsVoiceId', e.target.value)}
                    className="w-full p-2 rounded border focus:outline-none focus:ring-2 text-white"
                    style={{ 
                      backgroundColor: 'rgba(34, 65, 84, 0.6)', 
                      borderColor: 'rgba(68, 178, 123, 0.3)',
                      '--tw-ring-color': '#44b27b'
                    } as React.CSSProperties}
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button onClick={() => handleRemovePersona(persona.id)} className="text-sm transition-colors" style={{ color: '#f87171' }}>
                  Remove Member
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 flex justify-between items-center flex-wrap gap-4" style={{ borderTop: '1px solid rgba(68, 178, 123, 0.2)' }}>
          <div>
            <button onClick={handleAddPersona} className="text-white font-bold py-2 px-4 rounded transition-all hover:shadow-lg" style={{ 
              backgroundColor: 'rgba(68, 178, 123, 0.2)',
              border: '1px solid #44b27b'
            }}>
              Add Member
            </button>
            <button onClick={handleClearMemory} className="ml-4 text-white font-bold py-2 px-4 rounded transition-all hover:shadow-lg" style={{ 
              backgroundColor: 'rgba(220, 38, 38, 0.2)',
              border: '1px solid #dc2626'
            }}>
              Clear Memory & Reset
            </button>
          </div>
          <div className="space-x-4">
            <button onClick={onClose} className="text-white font-bold py-2 px-4 rounded transition-all" style={{ 
              backgroundColor: 'rgba(34, 65, 84, 0.6)',
              border: '1px solid rgba(68, 178, 123, 0.3)'
            }}>
              Cancel
            </button>
            <button onClick={handleSaveChanges} className="text-white font-bold py-2 px-4 rounded transition-all hover:shadow-lg" style={{ 
              backgroundColor: '#44b27b',
              border: '1px solid #5dd39a'
            }}>
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonaEditor;