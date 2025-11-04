import { GoogleGenAI } from '@google/genai';
import { Persona, Message } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export async function getSummaryOfConversation(history: Message[]): Promise<string> {
    const historyText = history.map(msg => `${msg.role === 'user' ? 'CEO' : 'Board Member'}: ${msg.content}`).join('\n');

    const systemInstruction = `The following is a transcript of a board meeting. Please create a concise summary of the key topics discussed, the main advice given by the board, and any decisions or action items that were raised.

Transcript:
${historyText}

Summary:`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: systemInstruction,
            config: {
                temperature: 0.5,
            },
        });
        return response.text;
    } catch (error) {
        console.error('Error in Gemini API call for summary:', error);
        throw new Error('Failed to generate discussion summary.');
    }
}


export async function getSinglePersonaResponse(
  history: Message[],
  persona: Persona,
  board: Persona[],
  summary?: string
): Promise<string> {
  
  const historyText = history.map(msg => {
    if (msg.role === 'user') {
      return `CEO: ${msg.content}`;
    }
    const msgPersona = board.find(p => p.id === msg.personaId);
    return `${msgPersona ? msgPersona.name : 'Board Member'}: ${msg.content}`;
  }).join('\n');

  const contextSummary = summary ? `Here is some background information about the project and a summary of our previous discussions for context:\n${summary}\n---\n` : '';

  const systemInstruction = `You are a board member in a meeting. The user is the CEO.
${contextSummary}
Your specific persona is:
- Name: ${persona.name}
- Role: ${persona.title}
- Instructions: ${persona.personaPrompt}

The current conversation history is:
${historyText}

Based on your persona, the long-term context, and the current conversation, provide your response to the CEO.
Keep your response concise and in character. Address the most recent point from the CEO.
Do not repeat your name or role in your response. Just provide the response text.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemInstruction,
      config: {
        temperature: 0.8,
        topP: 0.95,
      },
    });

    return response.text;

  } catch (error) {
    console.error(`Error in Gemini API call for ${persona.name}:`, error);
    throw new Error(`Failed to get response from ${persona.name}.`);
  }
}