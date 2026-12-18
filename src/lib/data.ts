import type { Deck, FeatureFlag } from "./types";

const stamp = new Date().toISOString();
const card = (title: string, bg: string, text: string, color = "#ffffff") => ({
  id: crypto.randomUUID(),
  title,
  bg,
  els: [{ id: crypto.randomUUID(), type: "text" as const, text, x: 8, y: 38, color, size: 38 }],
});

export const initialDecks: Deck[] = [
  {
    id: "carteo-paris",
    title: "Paris à explorer",
    shared: true,
    updated_at: stamp,
    category: "Géographie",
    thumbnail: "🗺️",
    payload: {
      cards: [
        {
          id: crypto.randomUUID(),
          title: "Une balade interactive dans Paris",
          bg: "#e5f1e7",
          els: [
            { id: crypto.randomUUID(), type: "text", text: "Cliquez sur un lieu pour le découvrir", x: 8, y: 13, color: "#17305a", size: 28 },
            { id: crypto.randomUUID(), type: "reveal", text: "Le Louvre · découvrir", x: 14, y: 43, color: "#185ee8", size: 19, reveal: { text: "Ancien palais royal devenu le plus grand musée d’art du monde." } },
            { id: crypto.randomUUID(), type: "reveal", text: "Notre-Dame · découvrir", x: 55, y: 64, color: "#185ee8", size: 19, reveal: { text: "Une cathédrale gothique sur l’île de la Cité, au cœur de Paris." } },
          ],
        },
        card("À vous de créer", "#dce9ff", "Ajoutez vos propres lieux, images et anecdotes.", "#17305a"),
      ],
    },
  },
  { id: "vocabulaire-voyage", title: "Vocabulaire du voyage", shared: true, updated_at: stamp, category: "Langues", thumbnail: "✈️", payload: { cards: [card("On décolle !", "linear-gradient(135deg,#5968df,#9c78e8)", "Voyager, c’est apprendre à dire bonjour partout."), card("La gare", "#0f9f8f", "The train station"), card("À bientôt", "#f0a54b", "See you soon !")] } },
  { id: "culture-generale", title: "Le grand quiz culture", shared: false, updated_at: stamp, category: "Quiz", thumbnail: "🧠", payload: { cards: [card("À vous de jouer", "linear-gradient(135deg,#ed6b83,#ed9b6b)", "Combien de planètes dans notre système solaire ?")] } },
  { id: "systeme-solaire", title: "Voyage dans le système solaire", shared: false, updated_at: stamp, category: "Sciences", thumbnail: "🪐", payload: { cards: [card("Cap sur l’espace", "linear-gradient(135deg,#132447,#6556bd)", "Notre système solaire a 8 planètes.")] } },
  { id: "histoire-design", title: "Les grandes heures du design", shared: true, updated_at: stamp, category: "Histoire", thumbnail: "✳️", payload: { cards: [card("Une histoire en formes", "#eacb8d", "Des idées qui traversent le temps.", "#312d3a")] } },
];

export const featureFlags: FeatureFlag[] = [
  { key: "text", label: "Texte et titres", enabled: true },
  { key: "image", label: "Images et arrière-plans", enabled: true },
  { key: "shape", label: "Formes et stickers", enabled: true },
  { key: "reveal", label: "Révélation interactive", enabled: true },
  { key: "quiz", label: "Quiz et réponses", enabled: true },
  { key: "audio", label: "Audio et vidéo", enabled: false },
  { key: "embed", label: "Intégrations et QR code", enabled: false },
  { key: "timeline", label: "Frise chronologique", enabled: false },
];
