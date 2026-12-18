import { supabase } from "./supabase";
import type { Deck } from "./types";

export async function listDecks(userId: string): Promise<Deck[]> {
  if (!supabase) throw new Error("Supabase doit être configuré pour charger vos présentations.");
  const { data, error } = await supabase.from("decks").select("id, owner, title, shared, payload, updated_at").order("updated_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Deck[]).filter((deck) => deck.owner === userId);
}

export async function persistDeck(deck: Deck): Promise<void> {
  if (!supabase) throw new Error("Supabase doit être configuré pour enregistrer vos présentations.");
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Vous devez être connecté pour enregistrer une carte sur Supabase.");
  const { error } = await supabase.from("decks").upsert({
    id: deck.id, owner: user.id, title: deck.title, shared: deck.shared, payload: deck.payload, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function removeDeck(id: string): Promise<void> {
  if (!supabase) throw new Error("Supabase doit être configuré pour supprimer une présentation.");
  const { error } = await supabase.from("decks").delete().eq("id", id);
  if (error) throw error;
}
