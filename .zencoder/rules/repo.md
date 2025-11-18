---
description: Repository Information Overview
alwaysApply: true
---

# AI Board of Directors - Repository Information

## Summary
An interactive AI-powered boardroom web application where users can pose questions and receive diverse insights from a customizable panel of AI personas based on famous tech and business leaders. The application uses Google Gemini API for AI responses and ElevenLabs for text-to-speech voice synthesis. Built with React and TypeScript, deployed as a Vite-based single-page application.

## Structure
The project follows a standard React application structure:
- **Root level**: Main application files (App.tsx, index.tsx, vite.config.ts, tsconfig.json)
- **components/**: Reusable React components (BoardMember, PersonaEditor, icon components)
- **services/**: Integration services for external APIs (Gemini, ElevenLabs)
- **public/**: Static assets including board member images
- **Configuration files**: Environment and build configuration at project root

## Language & Runtime
**Language**: TypeScript 5.8.2
**Runtime**: Node.js (development), Browser runtime (production)
**Build Tool**: Vite 6.2.0
**Package Manager**: npm

## Dependencies
**Main Dependencies**:
- react@19.2.0 - React UI framework
- react-dom@19.2.0 - React DOM rendering
- @google/genai@1.28.0 - Google Gemini API client
- @elevenlabs/elevenlabs-js@2.20.1 - ElevenLabs voice API client

**Development Dependencies**:
- @vitejs/plugin-react@5.0.0 - React support for Vite
- @types/node@22.14.0 - Node.js type definitions
- typescript@5.8.2 - TypeScript compiler
- vite@6.2.0 - Build tool and dev server

## Build & Installation
```bash
npm install
npm run dev       # Start development server (port 3000)
npm run build     # Build for production
npm run preview   # Preview production build
```

**Prerequisites**: Node.js installed on the system, GEMINI_API_KEY environment variable configured in .env.local

## Configuration
- **Entry Point**: index.tsx (mounts React app to #root element in index.html)
- **Development Server**: Configured for port 3000 with host 0.0.0.0
- **TypeScript Target**: ES2022 with React JSX support
- **CSS**: Tailwind CSS (loaded via CDN in index.html)
- **Environment Variables**: GEMINI_API_KEY loaded through Vite's environment system
- **Module Resolution**: Bundler mode with path alias @ for root directory

## Main Application Files
- **App.tsx**: Core application component managing state, board members, messages, and UI orchestration
- **index.tsx**: Application entry point and React DOM root mounting
- **types.ts**: TypeScript interfaces for Persona and Message types
- **constants.ts**: Initial board member definitions (Steve Jobs, Elon Musk, Jensen Huang, Paul Roetzer, Paulo Sergio) and application constants
- **services/geminiService.ts**: Google Gemini API integration for persona responses and summarization
- **services/elevenLabsService.ts**: ElevenLabs text-to-speech integration for voice synthesis

## Features
- Speech recognition (Web Speech API) for voice input
- Text-to-speech synthesis with ElevenLabs for board member responses
- Local storage persistence for board members, messages, and session summaries
- Edit mode for customizing board member personas and API keys
- Real-time visual feedback with speaking member animations
- Responsive design with Tailwind CSS
- Customizable AI personas with unique perspectives and voice configurations
