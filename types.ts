export interface Location {
  lat: number;
  lng: number;
}

export interface PlaceMarker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  description?: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeId?: string;
  };
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  groundingChunks?: GroundingChunk[];
  relatedPlaces?: PlaceMarker[]; // Places parsed from the response for the map
  isThinking?: boolean;
}

export enum ModelMode {
  MAP_ASSISTANT = 'map_assistant', // gemini-2.5-flash with Grounding
  PRO_CHAT = 'pro_chat', // gemini-3-pro-preview
}