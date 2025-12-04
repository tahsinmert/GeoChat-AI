import React, { useState, useEffect, useRef } from 'react';
import { Send, Map as MapIcon, Sparkles, Navigation, Locate, Loader2, X, ChevronRight, Mic, MicOff } from 'lucide-react';
import MapComponent from './components/Map';
import ChatMessage from './components/ChatMessage';
import { sendMessageToGemini } from './services/gemini';
import { Message, Location, ModelMode, PlaceMarker } from './types';
import clsx from 'clsx';

const App: React.FC = () => {
  // State
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "👋 Hi! I'm **GeoChat**. I can help you find places using real-time Google Maps data or chat about complex topics with Gemini 3 Pro.\n\n_Coded by Tahsin Mert Mutlu_\n\nTry asking: *\"Find some cozy coffee shops in downtown SF\"* or *\"What's the best route for a road trip in California?\"*",
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<ModelMode>(ModelMode.MAP_ASSISTANT);
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [mapLocations, setMapLocations] = useState<PlaceMarker[]>([]);
  const [isMobileMapOpen, setIsMobileMapOpen] = useState(false);
  const [activePlaceId, setActivePlaceId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initial Location Fetch
  useEffect(() => {
    locateUser();
  }, []);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(scrollToBottom, [messages, isLoading]);

  // Speech Recognition Setup
  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        alert("Microphone access was denied. Please check your browser permissions.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start recognition", e);
      setIsListening(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await sendMessageToGemini(userMsg.text, history, mode, userLocation || undefined);

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        timestamp: new Date(),
        groundingChunks: response.groundingChunks,
        relatedPlaces: response.places
      };

      setMessages(prev => [...prev, botMsg]);
      
      if (response.places && response.places.length > 0) {
        setMapLocations(response.places);
        setActivePlaceId(response.places[0].id); // Auto-focus first place
        if (window.innerWidth < 768) {
            setIsMobileMapOpen(true);
        }
      }

    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const locateUser = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
            const loc = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            setUserLocation(loc);
        },
        (err) => {
            console.warn("Location access denied", err);
            // Don't alert, just fallback silently to default in Map component
        }
      );
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-100 overflow-hidden font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
      
      {/* LEFT COLUMN: CHAT */}
      <div className={clsx(
        "flex flex-col h-full bg-white shadow-2xl z-20 transition-all duration-500 ease-in-out",
        isMobileMapOpen ? "hidden md:flex w-full md:w-5/12 lg:w-[450px]" : "w-full md:w-5/12 lg:w-[450px]"
      )}>
        
        {/* Header */}
        <header className="px-6 py-4 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-tr from-blue-600 to-cyan-500 rounded-xl flex items-center justify-center text-white shadow-blue-200 shadow-lg">
              <Sparkles size={18} fill="currentColor" className="opacity-90" />
            </div>
            <div>
                <h1 className="font-bold text-lg leading-tight text-slate-900">GeoChat AI</h1>
                <p className="text-[10px] text-slate-500 font-medium tracking-wide uppercase">Coded by Tahsin Mert Mutlu</p>
            </div>
          </div>
          <button 
            onClick={() => setIsMobileMapOpen(true)}
            className="md:hidden p-2.5 bg-gray-50 hover:bg-gray-100 rounded-full text-blue-600 transition-colors"
          >
            <MapIcon size={20} />
          </button>
        </header>

        {/* Mode Toggle */}
        <div className="px-6 py-4 bg-white">
          <div className="flex bg-gray-100/80 p-1.5 rounded-xl">
            <button
              onClick={() => setMode(ModelMode.MAP_ASSISTANT)}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-all duration-300",
                mode === ModelMode.MAP_ASSISTANT 
                  ? "bg-white text-blue-600 shadow-sm ring-1 ring-black/5" 
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
              )}
            >
              <MapIcon size={14} /> Live Map & Search
            </button>
            <button
              onClick={() => setMode(ModelMode.PRO_CHAT)}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-lg transition-all duration-300",
                mode === ModelMode.PRO_CHAT 
                  ? "bg-white text-teal-600 shadow-sm ring-1 ring-black/5" 
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
              )}
            >
              <Sparkles size={14} /> Gemini 3 Pro
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-2 scroll-smooth bg-white custom-scrollbar">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}
          {isLoading && (
            <div className="flex items-center gap-3 text-gray-400 text-sm p-4 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <Loader2 className="animate-spin text-blue-400" size={16} />
              </div>
              <span className="font-medium text-gray-400">Thinking...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-gray-100">
          <form onSubmit={handleSubmit} className="relative flex items-center gap-2 group">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? "Listening..." : (mode === ModelMode.MAP_ASSISTANT ? "Type or speak to find places..." : "Ask Gemini 3 Pro...")}
              className={clsx(
                "w-full bg-gray-50 border rounded-2xl py-4 pl-5 pr-24 text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-100 focus:border-blue-200 focus:bg-white transition-all outline-none text-sm font-medium shadow-inner",
                isListening ? "border-red-300 ring-2 ring-red-100" : "border-transparent group-hover:border-gray-200"
              )}
              disabled={isLoading}
            />
            
            <div className="absolute right-2 flex items-center gap-1">
                <button
                    type="button"
                    onClick={handleVoiceInput}
                    disabled={isLoading}
                    className={clsx(
                        "p-2.5 rounded-xl transition-all active:scale-95",
                        isListening 
                            ? "bg-red-500 text-white shadow-lg shadow-red-200 animate-pulse" 
                            : "text-gray-400 hover:bg-gray-200/80 hover:text-gray-600"
                    )}
                    title="Voice Input"
                >
                    {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>

                <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all shadow-lg shadow-blue-200 active:scale-95"
                >
                <Send size={18} />
                </button>
            </div>
          </form>
        </div>
      </div>

      {/* RIGHT COLUMN: MAP & OVERLAYS */}
      <div className={clsx(
        "absolute inset-0 z-30 md:static md:flex-1 bg-gray-100 transition-transform duration-500 ease-in-out",
        isMobileMapOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"
      )}>
        <MapComponent 
            userLocation={userLocation} 
            places={mapLocations} 
            activePlaceId={activePlaceId}
        />
        
        {/* Mobile Close Map Button */}
        <button 
            onClick={() => setIsMobileMapOpen(false)}
            className="md:hidden absolute top-4 left-4 z-[1000] bg-white text-gray-700 p-3 rounded-full shadow-lg border border-gray-100 active:scale-95 transition-transform"
        >
            <X size={20} />
        </button>

        {/* Floating Controls */}
        <div className="absolute top-4 right-4 z-[400] flex flex-col gap-3">
             <div className="bg-white/90 backdrop-blur-md px-3 py-2 rounded-xl shadow-sm border border-gray-200 hidden md:flex items-center gap-2">
                <span className={clsx("w-2 h-2 rounded-full shadow-sm", userLocation ? "bg-emerald-500" : "bg-amber-500 animate-pulse")}></span>
                <span className="text-xs font-semibold text-gray-600">
                    {userLocation ? "Location Active" : "Locating..."}
                </span>
            </div>
        </div>
        
        <button
            onClick={locateUser}
            className="absolute bottom-32 md:bottom-8 right-6 z-[400] bg-white text-gray-700 p-3 rounded-full shadow-xl hover:bg-gray-50 transition-all border border-gray-100 active:scale-95"
            title="Locate Me"
        >
            <Locate size={22} className="text-blue-600" />
        </button>

        {/* Place Cards Overlay (Horizontal Scroll) */}
        {mapLocations.length > 0 && (
            <div className="absolute bottom-6 left-0 right-0 z-[400] px-6 overflow-x-auto pb-4 no-scrollbar flex gap-4 snap-x">
                {mapLocations.map((place) => (
                    <div 
                        key={place.id}
                        onClick={() => setActivePlaceId(place.id)}
                        className={clsx(
                            "snap-center shrink-0 w-[280px] bg-white p-4 rounded-2xl shadow-xl border cursor-pointer transition-all duration-300",
                            activePlaceId === place.id 
                                ? "border-blue-500 ring-2 ring-blue-100 transform scale-105" 
                                : "border-gray-100 opacity-90 hover:opacity-100 hover:scale-[1.02]"
                        )}
                    >
                        <h3 className="font-bold text-gray-800 text-sm mb-1 truncate">{place.name}</h3>
                        <p className="text-xs text-gray-500 line-clamp-2 h-8">{place.description || "No description available"}</p>
                        <div className="mt-3 flex items-center justify-between">
                             <span className={clsx(
                                "text-[10px] font-medium px-2 py-1 rounded-md",
                                activePlaceId === place.id ? "bg-blue-600 text-white" : "text-blue-500 bg-blue-50"
                             )}>
                                {activePlaceId === place.id ? "Selected" : "Tap to view"}
                             </span>
                             <button className="p-1.5 bg-gray-100 rounded-full text-gray-500 hover:bg-blue-100 hover:text-blue-600 transition-colors">
                                <Navigation size={14} />
                             </button>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>

    </div>
  );
};

export default App;