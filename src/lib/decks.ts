import { supabase } from "./supabase";
import { initialDecks } from "./data";
import type { Deck } from "./types";

const STORAGE_KEY = "carteo.decks.v1";

export function readLocalDecks(): Deck[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Deck[]) : initialDecks;
  } catch {
    return initialDecks;
  }
}

export function saveLocalDecks(decks: Deck[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

export async function listDecks(userId?: string): Promise<Deck[]> {
  if (!supabase || !userId) return readLocalDecks();
  const { data, error } = await supabase.from("decks").select("id, owner, title, shared, payload, updated_at").order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Deck[];
}

export async function persistDeck(deck: Deck): Promise<void> {
  if (!supabase) {
    const decks = readLocalDecks();
    saveLocalDecks([deck, ...decks.filter((item) => item.id !== deck.id)]);
    return;
  }
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Vous devez être connecté pour enregistrer une carte sur Supabase.");
  const { error } = await supabase.from("decks").upsert({
    id: deck.id, owner: user.id, title: deck.title, shared: deck.shared, payload: deck.payload, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function removeDeck(id: string): Promise<void> {
  if (!supabase) {
    saveLocalDecks(readLocalDecks().filter((deck) => deck.id !== id));
    return;
  }
  const { error } = await supabase.from("decks").delete().eq("id", id);
  if (error) throw error;
}
