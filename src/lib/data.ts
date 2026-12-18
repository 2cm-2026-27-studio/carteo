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
    id: "presentation-projet",
    title: "Présenter une idée en 5 cartes",
    shared: true,
    updated_at: stamp,
    category: "Projet",
    thumbnail: "✳",
    payload: {
      cards: [
        {
          id: crypto.randomUUID(),
          title: "Une idée à partager",
          bg: "#eceaff",
          els: [
            { id: crypto.randomUUID(), type: "text", text: "Une présentation claire, une idée qui reste.", x: 8, y: 13, color: "#343060", size: 27 },
            { id: crypto.randomUUID(), type: "reveal", text: "✦ Le problème · découvrir", x: 13, y: 43, color: "#6758d8", size: 20, reveal: { text: "Expliquez le besoin auquel votre idée répond et à qui elle s’adresse." } },
            { id: crypto.randomUUID(), type: "reveal", text: "✦ La solution · découvrir", x: 55, y: 64, color: "#39846a", size: 20, reveal: { text: "Présentez votre proposition, ses bénéfices et la prochaine étape." } },
          ],
        },
        card("Votre projet, étape par étape", "#dce9ff", "Contexte · idée · solution · résultat", "#17305a"),
      ],
    },
  },
  { id: "systeme-solaire", title: "Le système solaire · visite guidée", shared: true, updated_at: stamp, category: "Sciences", thumbnail: "🪐", payload: { cards: [card("Voyage dans le système solaire", "#26365f", "Huit planètes, une étoile et des mondes à explorer."), card("À vous de jouer", "#dce9ff", "Quelle planète possède les anneaux les plus visibles ?") ] } },
  { id: "carnet-lecture", title: "Mon carnet de lecture", shared: false, updated_at: stamp, category: "Lecture", thumbnail: "📚", payload: { cards: [card("Un livre, mille idées", "#d7e8d5", "Présentez une lecture avec vos mots."), card("Ma citation préférée", "#f0d8c6", "Une phrase qui reste avec vous.") ] } },
  { id: "quiz-culture", title: "Quiz de culture générale", shared: true, updated_at: stamp, category: "Quiz", thumbnail: "💡", payload: { cards: [card("À vous de jouer", "#6672dc", "Combien de côtés possède un hexagone ?"), card("La réponse", "#d9eee2", "Un hexagone possède six côtés.") ] } },
  { id: "tutoriel-express", title: "Tutoriel express en 4 étapes", shared: false, updated_at: stamp, category: "Tutoriel", thumbnail: "✍️", payload: { cards: [card("Étape 1 · préparer", "#d8edf0", "Présentez le matériel ou les idées nécessaires."), card("Étape 2 · passer à l’action", "#f7e0b5", "Décomposez le processus en étapes simples.") ] } },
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
