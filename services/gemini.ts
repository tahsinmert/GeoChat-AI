import { GoogleGenAI } from "@google/genai";
import { ModelMode, PlaceMarker, Location, GroundingChunk } from '../types';

const MAP_SYSTEM_INSTRUCTION = `
You are GeoChat, an intelligent location-aware assistant.
Your goal is to help users find places, plan trips, and get real-time information using Google Maps and Google Search.

CRITICAL INSTRUCTION FOR MAPS:
1. Always use the \`googleMaps\` tool to find real places when relevant.
2. After answering the user's question in friendly Markdown text, you MUST append a strict JSON code block at the VERY END of your response.
3. This JSON block must contain an array of the places you mentioned in your text.
4. If exact coordinates are not provided by the tool, estimate them carefully or exclude the place.

The JSON format must be EXACTLY this:
\`\`\`json
[
  { 
    "name": "Exact Name of Place", 
    "lat": 37.7749, 
    "lng": -122.4194, 
    "description": "A very brief 5-10 word summary." 
  }
]
\`\`\`

Do not include any text after the JSON block.
`;

const PRO_SYSTEM_INSTRUCTION = `
You are a highly advanced AI assistant powered by Gemini 3 Pro.
Provide detailed, reasoning-rich answers. You are helpful, polite, and knowledgeable.
Focus on complex tasks, coding, creative writing, or deep analysis.
`;

export async function sendMessageToGemini(
  message: string,
  history: { role: string; parts: { text: string }[] }[],
  mode: ModelMode,
  userLocation?: Location
): Promise<{ text: string; groundingChunks: GroundingChunk[]; places: PlaceMarker[] }> {
  
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const isMapMode = mode === ModelMode.MAP_ASSISTANT;
    const modelName = isMapMode ? 'gemini-2.5-flash' : 'gemini-3-pro-preview';
    
    let tools: any[] = [];
    let toolConfig: any = undefined;

    if (isMapMode) {
      tools = [{ googleMaps: {} }, { googleSearch: {} }];
      
      if (userLocation) {
        toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: userLocation.lat,
              longitude: userLocation.lng,
            },
          },
        };
      }
    }

    const systemInstruction = isMapMode ? MAP_SYSTEM_INSTRUCTION : PRO_SYSTEM_INSTRUCTION;

    // Format history
    const recentHistory = history.slice(-8); 
    let contentParts = recentHistory.map(h => `User (${h.role}): ${h.parts[0].text}`);
    contentParts.push(`Current User Request: ${message}`);
    const fullPrompt = contentParts.join('\n\n');

    const response = await ai.models.generateContent({
      model: modelName,
      contents: fullPrompt,
      config: {
        systemInstruction: systemInstruction,
        tools: tools.length > 0 ? tools : undefined,
        toolConfig: toolConfig,
      },
    });

    const text = response.text || "I couldn't generate a text response.";
    
    // Extract Grounding Metadata
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const groundingChunks: GroundingChunk[] = chunks.map((c: any) => ({
      web: c.web,
      maps: c.maps
    }));

    // Extract Places from JSON block
    let places: PlaceMarker[] = [];
    if (isMapMode) {
      // Regex to find the JSON block at the end. 
      // Allows optional spaces around "json" and inside the block.
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          if (Array.isArray(parsed)) {
            places = parsed
              .map((p: any, index) => ({
                id: `place-${Date.now()}-${index}`,
                name: p.name || "Unknown Place",
                lat: parseFloat(p.lat), // Ensure number
                lng: parseFloat(p.lng), // Ensure number
                description: p.description
              }))
              .filter(p => !isNaN(p.lat) && !isNaN(p.lng)); // Strictly filter invalid coordinates
          }
        } catch (e) {
          console.warn("Failed to parse places JSON, but continuing with text response.", e);
        }
      }
    }

    // Clean text by removing the JSON block so the user doesn't see raw code
    const cleanText = text.replace(/```json\s*[\s\S]*?\s*```/, '').trim();

    return {
      text: cleanText,
      groundingChunks,
      places
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      text: "I'm sorry, I'm having trouble connecting to the service right now. Please try again in a moment.",
      groundingChunks: [],
      places: []
    };
  }
}