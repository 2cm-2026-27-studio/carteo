export type CardElement = {
  id: string;
  type: "text" | "image" | "shape" | "reveal" | "quiz";
  text: string;
  x: number;
  y: number;
  color?: string;
  size?: number;
  img?: string;
  reveal?: { img?: string; text?: string };
};

export type Carte = {
  id: string;
  title: string;
  bg: string;
  bgImg?: string;
  els: CardElement[];
};

export type DeckPayload = { cards: Carte[] };
export type Deck = {
  id: string;
  owner?: string;
  title: string;
  shared: boolean;
  payload: DeckPayload;
  updated_at: string;
  category?: string;
  thumbnail?: string;
};

export type FeatureFlag = { key: string; label: string; enabled: boolean };
