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
    id: "le-petit-prince",
    title: "Le Petit Prince · carnet de lecture",
    shared: true,
    updated_at: stamp,
    category: "Littérature",
    thumbnail: "🪐",
    payload: {
      cards: [
        {
          id: crypto.randomUUID(),
          title: "Un voyage de planète en planète",
          bg: "#f3eadc",
          els: [
            { id: crypto.randomUUID(), type: "text", text: "Le Petit Prince · Antoine de Saint-Exupéry", x: 8, y: 13, color: "#17305a", size: 27 },
            { id: crypto.randomUUID(), type: "reveal", text: "✦ La rose · découvrir", x: 13, y: 43, color: "#b45d66", size: 20, reveal: { text: "La rose rappelle au Petit Prince que l’on devient responsable de ce que l’on apprivoise." } },
            { id: crypto.randomUUID(), type: "reveal", text: "✦ Le renard · découvrir", x: 55, y: 64, color: "#96653f", size: 20, reveal: { text: "Le renard lui apprend que l’essentiel est invisible pour les yeux." } },
          ],
        },
        card("Votre lecture en quelques cartes", "#dce9ff", "Ajoutez une citation, un personnage ou une question à découvrir.", "#17305a"),
      ],
    },
  },
  { id: "cyrano", title: "Cyrano de Bergerac · les personnages", shared: true, updated_at: stamp, category: "Théâtre", thumbnail: "🎭", payload: { cards: [card("Cyrano de Bergerac", "#392d3c", "Un triangle amoureux, des mots qui touchent et un panache inoubliable."), card("Qui est qui ?", "#e9cda6", "Cyrano · Roxane · Christian") ] } },
  { id: "carnet-lecture", title: "Mon carnet de lecture", shared: false, updated_at: stamp, category: "Lecture", thumbnail: "📚", payload: { cards: [card("Un livre, mille idées", "#d7e8d5", "Présentez une lecture avec vos mots."), card("Ma citation préférée", "#f0d8c6", "Une phrase qui reste avec vous.") ] } },
  { id: "quiz-roman", title: "Quiz : dans les coulisses d’un roman", shared: true, updated_at: stamp, category: "Quiz littéraire", thumbnail: "✍️", payload: { cards: [card("À vous de jouer", "#6672dc", "Qui raconte l’histoire ?"), card("La réponse", "#d9eee2", "Le narrateur nous guide dans le récit.") ] } },
  { id: "album-jeunesse", title: "Un album jeunesse à raconter", shared: false, updated_at: stamp, category: "Jeunesse", thumbnail: "🦊", payload: { cards: [card("Il était une fois…", "#d8edf0", "Présentez un album scène par scène."), card("Et si on imaginait la suite ?", "#f7e0b5", "Ajoutez une question à vos lecteurs.") ] } },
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
