import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignLeft, ArrowDownUp, ArrowLeft, ArrowRight, Bell, BookOpen, Check, ChevronDown, CircleHelp,
  Clock3, Copy, Download, Ellipsis, ExternalLink, Eye, FilePlus2, Filter, FolderOpen, Grid2X2,
  Image, LayoutTemplate, Lightbulb, List, LogOut, Menu, MessageSquare, Moon, MoreHorizontal,
  PanelLeftClose, Plus, Presentation, Search, Send, Settings, Share2, ShieldCheck, Sparkles, Sun,
  Trash2, Type, Undo2, Upload, Users, X,
} from "lucide-react";
import { initialDecks, featureFlags } from "./lib/data";
import { listDecks, persistDeck, removeDeck } from "./lib/decks";
import { supabase } from "./lib/supabase";
import type { CardElement, Deck, FeatureFlag } from "./lib/types";

type View = "home" | "dashboard" | "editor" | "templates" | "feedback" | "admin" | "settings" | "presentation" | "shared";
type AuthMode = "signin" | "signup" | "forgot";
type FeedbackRequest = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  status: string;
  admin_reply: string | null;
  votes_count: number;
  created_at: string;
};
type AdminProfile = { id: string; email: string; role: "user" | "admin"; created_at: string };
const logoUrl = `${import.meta.env.BASE_URL}logo-carteo.png`;
const newCard = (index: number) => ({ id: crypto.randomUUID(), title: `Carte ${index + 1}`, bg: "#dce5ff", els: [] as CardElement[] });

function App() {
  const params = new URLSearchParams(location.search);
  const publicId = params.get("deck");
  const [view, setView] = useState<View>(publicId ? "shared" : "home");
  const [presentationReturnView, setPresentationReturnView] = useState<View>("home");
  const [decks, setDecks] = useState<Deck[]>([]);
  const [activeDeck, setActiveDeck] = useState<Deck | null>(null);
  const [selectedCard, setSelectedCard] = useState(0);
  const [query, setQuery] = useState("");
  const [listMode, setListMode] = useState(false);
  const [dark, setDark] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [isAdmin, setIsAdmin] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [flags, setFlags] = useState<FeatureFlag[]>(featureFlags);
  const [remoteShared, setRemoteShared] = useState<Deck | null>(null);
  const [feedback, setFeedback] = useState({ type: "outil", title: "", message: "" });
  const [feedbackItems, setFeedbackItems] = useState<FeedbackRequest[]>([]);
  const [votedFeedback, setVotedFeedback] = useState<string[]>([]);
  const [adminDecks, setAdminDecks] = useState<Deck[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<AdminProfile[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const filteredDecks = useMemo(() => decks.filter((deck) => deck.title.toLowerCase().includes(query.toLowerCase())), [decks, query]);
  const card = activeDeck?.payload.cards[selectedCard];

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) toast(`Impossible de vérifier la session : ${error.message}`);
      setUser(data.session?.user ? { id: data.session.user.id, email: data.session.user.email } : null);
      setAuthLoading(false);
    }).catch((error: Error) => {
      toast(`Impossible de vérifier la session : ${error.message}`);
      setAuthLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ? { id: session.user.id, email: session.user.email } : null;
      setUser(nextUser);
      if (event === "SIGNED_IN") {
        setDecks([]);
        setActiveDeck(null);
        setAuthMode(null);
        setView("dashboard");
      }
      if (event === "SIGNED_OUT") {
        setDecks([]);
        setActiveDeck(null);
        setIsAdmin(false);
        setView("home");
        setAuthMode("signin");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const protectedViews: View[] = ["dashboard", "editor", "feedback", "admin", "settings"];
    if (!authLoading && protectedViews.includes(view) && !user) {
      setView("home");
      setAuthMode("signup");
    }
  }, [authLoading, user, view]);

  useEffect(() => {
    if (!supabase) return;
    supabase.from("feature_flags").select("key, label, enabled").then(({ data, error }) => {
      if (error) {
        toast(`Impossible de charger les outils : ${error.message}`);
        return;
      }
      if (data?.length) setFlags(data as FeatureFlag[]);
    });
  }, []);

  useEffect(() => {
    if (!supabase || !publicId) return;
    supabase.from("decks").select("id, owner, title, shared, payload, updated_at").eq("id", publicId).eq("shared", true).maybeSingle()
      .then(({ data, error }) => {
        if (error) toast(`Impossible de charger cette carte : ${error.message}`);
        else setRemoteShared(data as Deck | null);
      });
  }, [publicId]);

  useEffect(() => {
    if (!user || !supabase) return;
    let active = true;
    listDecks(user.id).then((result) => { if (active) setDecks(result); }).catch((error: Error) => { if (active) toast(error.message); });
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) toast(`Impossible de vérifier le rôle du compte : ${error.message}`);
      setIsAdmin(data?.role === "admin");
    });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!user || !supabase || view !== "feedback") return;
    let active = true;
    Promise.all([
      supabase.from("feedback").select("id, user_id, type, title, message, status, admin_reply, votes_count, created_at").order("created_at", { ascending: false }),
      supabase.from("feedback_votes").select("feedback_id").eq("user_id", user.id),
    ]).then(([requests, votes]) => {
      if (!active) return;
      if (requests.error) toast(`Impossible de charger les demandes : ${requests.error.message}`);
      else setFeedbackItems((requests.data ?? []) as FeedbackRequest[]);
      if (votes.error) toast(`Impossible de charger vos votes : ${votes.error.message}`);
      else setVotedFeedback((votes.data ?? []).map((vote) => vote.feedback_id));
    }).catch((error: Error) => { if (active) toast(`Impossible de charger les demandes : ${error.message}`); });
    return () => { active = false; };
  }, [user, view]);

  useEffect(() => {
    if (!user || !supabase || !isAdmin) return;
    let active = true;
    setAdminLoading(true);
    Promise.all([
      supabase.from("decks").select("id, owner, title, shared, payload, updated_at").order("updated_at", { ascending: false }),
      supabase.from("profiles").select("id, email, role, created_at").order("created_at", { ascending: false }),
      supabase.from("feedback").select("id, user_id, type, title, message, status, admin_reply, votes_count, created_at").order("created_at", { ascending: false }),
    ]).then(([deckResult, profileResult, feedbackResult]) => {
      if (!active) return;
      if (deckResult.error) toast(`Impossible de charger toutes les présentations : ${deckResult.error.message}`);
      else setAdminDecks((deckResult.data ?? []) as Deck[]);
      if (profileResult.error) toast(`Impossible de charger les utilisateurs : ${profileResult.error.message}`);
      else setAdminProfiles((profileResult.data ?? []) as AdminProfile[]);
      if (feedbackResult.error) toast(`Impossible de charger les demandes : ${feedbackResult.error.message}`);
      else setFeedbackItems((feedbackResult.data ?? []) as FeedbackRequest[]);
      setAdminLoading(false);
    }).catch((error: Error) => {
      if (!active) return;
      setAdminLoading(false);
      toast(`Impossible de charger les données administrateur : ${error.message}`);
    });
    return () => { active = false; };
  }, [user, isAdmin]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const exitPresentation = () => setView(presentationReturnView);

  useEffect(() => {
    if (view !== "presentation") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === " ") setSelectedCard((index) => Math.min(index + 1, (activeDeck?.payload.cards.length ?? 1) - 1));
      if (event.key === "ArrowLeft") setSelectedCard((index) => Math.max(index - 1, 0));
      if (event.key === "Escape") exitPresentation();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, activeDeck, user]);

  function toast(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  }

  function updateDeck(next: Deck) {
    setActiveDeck(next);
    setDecks((current) => [next, ...current.filter((item) => item.id !== next.id)]);
    void persistDeck(next).catch((error: Error) => toast(`Erreur de sauvegarde : ${error.message}`));
  }

  function openEditor(deck?: Deck) {
    if (!user || !supabase) {
      authenticate("signup");
      return;
    }
    const target = deck ?? {
      id: crypto.randomUUID(), title: "Ma présentation interactive", shared: false,
      updated_at: new Date().toISOString(), category: "Présentation", thumbnail: "✳", payload: { cards: [newCard(0)] },
    };
    setActiveDeck(target);
    setSelectedCard(0);
    setView("editor");
  }

  function previewDeck(deck: Deck) {
    setPresentationReturnView(view === "admin" ? "admin" : view === "editor" ? "editor" : "home");
    setActiveDeck(deck);
    setSelectedCard(0);
    setView("presentation");
  }

  function authenticate(mode: AuthMode) {
    setAuthMode(mode);
  }

  async function submitAuth(mode: AuthMode, email: string, password: string): Promise<string> {
    if (!supabase) return "L’authentification nécessite de configurer Supabase.";
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}${import.meta.env.BASE_URL}` });
      return error?.message ?? "Lien de réinitialisation envoyé. Vérifiez votre boîte e-mail.";
    }
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}${import.meta.env.BASE_URL}` } })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) return result.error.message;
    if (mode === "signup") {
      if (result.data.session) return "Compte créé et connecté.";
      setAuthMode("signin");
      return "Compte créé. Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.";
    }
    setAuthMode(null);
    toast("Connexion réussie.");
    return "Connexion réussie.";
  }

  async function createFeedback() {
    if (!feedback.title.trim() || !feedback.message.trim()) return toast("Ajoutez un titre et une description.");
    if (!supabase || !user) return toast("Connectez-vous à votre compte pour publier une demande.");
    const { data, error } = await supabase.from("feedback").insert({ ...feedback, user_id: user.id })
      .select("id, user_id, type, title, message, status, admin_reply, votes_count, created_at").single();
    if (error) return toast(error.message);
    setFeedbackItems((items) => [data as FeedbackRequest, ...items]);
    setFeedback({ type: "outil", title: "", message: "" });
    toast("Merci, votre idée a bien été envoyée !");
  }

  async function voteForFeedback(id: string) {
    if (!supabase || !user) return toast("Connectez-vous pour voter pour une demande.");
    const alreadyVoted = votedFeedback.includes(id);
    const { error } = await supabase.rpc(alreadyVoted ? "carteo_unvote_feedback" : "carteo_vote_feedback", { p_feedback_id: id });
    if (error) return toast(`Impossible d’enregistrer votre vote : ${error.message}`);
    setVotedFeedback((current) => alreadyVoted ? current.filter((value) => value !== id) : [...current, id]);
    setFeedbackItems((items) => items.map((item) => item.id === id ? { ...item, votes_count: item.votes_count + (alreadyVoted ? -1 : 1) } : item));
  }

  async function updateFeedback(id: string, status: string, adminReply: string) {
    if (!supabase || !isAdmin) return toast("Cette action est réservée aux administrateurs.");
    const { error } = await supabase.from("feedback").update({ status, admin_reply: adminReply.trim() || null }).eq("id", id);
    if (error) return toast(`Impossible de mettre à jour la demande : ${error.message}`);
    setFeedbackItems((items) => items.map((item) => item.id === id ? { ...item, status, admin_reply: adminReply.trim() || null } : item));
    toast("La demande a été mise à jour.");
  }

  function addElement(type: CardElement["type"]) {
    if (!activeDeck || !card) return;
    const defaults: Record<CardElement["type"], { text: string; color: string; size: number }> = {
      text: { text: "Votre texte ici", color: "#292b3a", size: 30 },
      image: { text: "Ajoutez une image", color: "#6f7282", size: 18 },
      shape: { text: "◆", color: "#6b63d9", size: 54 },
      reveal: { text: "Cliquez pour révéler", color: "#2f5c48", size: 22 },
      quiz: { text: "Votre question ?", color: "#463b77", size: 24 },
    };
    const element = { id: crypto.randomUUID(), type, x: 10, y: 36 + (card.els.length % 4) * 13, ...defaults[type] } as CardElement;
    const cards = activeDeck.payload.cards.map((item, index) => index === selectedCard ? { ...item, els: [...item.els, element] } : item);
    updateDeck({ ...activeDeck, updated_at: new Date().toISOString(), payload: { cards } });
  }

  function changeElement(id: string, patch: Partial<CardElement>) {
    if (!activeDeck || !card) return;
    const cards = activeDeck.payload.cards.map((item, index) => index === selectedCard
      ? { ...item, els: item.els.map((element) => element.id === id ? { ...element, ...patch } : element) }
      : item);
    updateDeck({ ...activeDeck, payload: { cards } });
  }

  function deleteDeck(deck: Deck) {
    if (!window.confirm(`Supprimer « ${deck.title} » ?`)) return;
    void removeDeck(deck.id).then(() => {
      setDecks((items) => items.filter((item) => item.id !== deck.id));
      toast("Carte supprimée.");
    }).catch((error: Error) => toast(error.message));
  }

  function duplicateDeck(deck: Deck) {
    const copy = { ...deck, id: crypto.randomUUID(), title: `${deck.title} — copie`, shared: false, updated_at: new Date().toISOString() };
    setDecks((items) => [copy, ...items]);
    void persistDeck(copy).catch((error: Error) => toast(error.message));
    toast("Copie créée.");
  }

  async function toggleFeatureFlag(key: string, enabled: boolean) {
    const updated = flags.map((flag) => flag.key === key ? { ...flag, enabled } : flag);
    setFlags(updated);
    const flag = updated.find((item) => item.key === key);
    if (!supabase || !flag) return;
    const { error } = await supabase.from("feature_flags").upsert({ key, label: flag.label, enabled, updated_by: user?.id ?? null });
    if (error) {
      setFlags(flags);
      toast(`Impossible d’enregistrer ce réglage : ${error.message}`);
    }
  }

  const title = view === "dashboard" ? "Mes présentations" : view === "templates" ? "Modèles" : view === "feedback" ? "Demandes & idées" : view === "admin" ? "Administration" : view === "settings" ? "Paramètres" : "Accueil";

  if (authLoading) return <main className="auth-loading" aria-live="polite"><img src={logoUrl} alt="Carteo" /><p>Vérification de votre compte…</p></main>;
  if (view === "home") return <><Landing onAuth={authenticate} decks={initialDecks} onOpen={previewDeck} onCreate={() => openEditor()} onTemplates={() => setView("templates")} /><AuthDialog mode={authMode} setMode={setAuthMode} onSubmit={submitAuth} isConfigured={Boolean(supabase)} /></>;
  if (view === "presentation" && activeDeck) return <PresentationMode deck={activeDeck} index={selectedCard} setIndex={setSelectedCard} exit={exitPresentation} />;
  if (view === "shared") {
    const shared = remoteShared ?? decks.find((deck) => deck.id === publicId && deck.shared) ?? initialDecks.find((deck) => deck.id === publicId && deck.shared);
    return shared ? <PresentationMode deck={shared} index={selectedCard} setIndex={setSelectedCard} exit={() => { history.replaceState(null, "", import.meta.env.BASE_URL); setView("home"); }} /> : <main className="not-found"><h1>Carte introuvable</h1><p>Ce lien n’existe pas ou la carte n’est pas partagée.</p><button className="button primary" onClick={() => { history.replaceState(null, "", import.meta.env.BASE_URL); setView("home"); }}>Retour à l’accueil</button></main>;
  }

  return (
    <div className="app-shell">
      {mobileMenu && <button className="mobile-backdrop" aria-label="Fermer le menu" onClick={() => setMobileMenu(false)} />}
      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
        <button className="brand" onClick={() => setView("home")}><img className="brand-logo sidebar-logo" src={logoUrl} alt="Carteo" /><ChevronDown size={14} /></button>
        <div className="workspace"><div className="workspace-avatar">S</div><div><strong>Studio personnel</strong><small>Offre gratuite</small></div><Ellipsis size={18} /></div>
        <div className="side-label">ESPACE DE TRAVAIL</div>
        <nav className="side-nav">
          <SideButton active={view === "dashboard"} icon={<Grid2X2 size={17} />} label="Mes présentations" onClick={() => setView("dashboard")} />
          <SideButton active={view === "templates"} icon={<LayoutTemplate size={17} />} label="Modèles" onClick={() => setView("templates")} />
          <SideButton active={view === "feedback"} icon={<Lightbulb size={17} />} label="Boîte à idées" onClick={() => setView("feedback")} />
          {isAdmin && <SideButton active={view === "admin"} icon={<ShieldCheck size={17} />} label="Administration" onClick={() => setView("admin")} />}
        </nav>
        <div className="side-label folder-label">VOS DOSSIERS <Plus size={14} /></div>
        <button className="nav-item folder"><FolderOpen size={16} /> Mes favoris</button>
        <button className="nav-item folder"><FolderOpen size={16} /> Sans catégorie</button>
        <div className="sidebar-bottom">
          <div className="storage-label"><span>Stockage</span><span>24 %</span></div><div className="storage-track"><i /></div>
          <SideButton active={view === "settings"} icon={<Settings size={17} />} label="Paramètres" onClick={() => setView("settings")} />
          <div className="profile"><div className="profile-avatar">{user?.email?.[0]?.toUpperCase() ?? "?"}</div><div><strong>{user?.email ?? "Compte Carteo"}</strong><small>{isAdmin ? "Administrateur·rice" : "Compte personnel"}</small></div>{supabase && user && <button aria-label="Déconnexion" className="icon-button" onClick={() => { if (supabase) void supabase.auth.signOut(); }}><LogOut size={15} /></button>}</div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Ouvrir le menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Espace de travail</span><span className="crumb-slash">/</span><strong>{view === "editor" ? activeDeck?.title : title}</strong></div>
          {view === "editor" && activeDeck ? <div className="editor-top-actions"><span className="saved"><Check size={14} /> Enregistré</span><button className="button subtle" onClick={() => { setPresentationReturnView("editor"); setView("presentation"); }}><Presentation size={16} /> Présenter</button><button className="button primary small-button" onClick={() => { const shared = !activeDeck.shared; updateDeck({ ...activeDeck, shared }); if (shared) { const url = new URL(location.href); url.searchParams.set("deck", activeDeck.id); void navigator.clipboard.writeText(url.toString()).then(() => toast("Carte partagée : le lien a été copié.")).catch(() => toast("Carte partagée. Copiez le lien depuis la barre d’adresse.")); } else toast("Partage désactivé."); }}><Share2 size={15} /> {activeDeck.shared ? "Partagée" : "Partager"}</button></div> : <div className="top-actions"><button className="icon-button" aria-label="Aide" onClick={() => toast("Centre d’aide bientôt disponible.")}><CircleHelp size={18} /></button><button className="icon-button" aria-label="Notifications" onClick={() => setView("feedback")}><Bell size={18} /></button><button className="theme-toggle icon-button" aria-label="Changer le thème" onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="button primary small-button" onClick={() => openEditor()}><Plus size={16} /> Créer</button></div>}
        </header>
        {view === "dashboard" && <Dashboard decks={filteredDecks} query={query} setQuery={setQuery} listMode={listMode} setListMode={setListMode} onOpen={openEditor} onDelete={deleteDeck} onDuplicate={duplicateDeck} onTemplates={() => setView("templates")} email={user?.email} />}
        {view === "editor" && activeDeck && card && <Editor deck={activeDeck} cardIndex={selectedCard} setCardIndex={setSelectedCard} updateDeck={updateDeck} addElement={addElement} changeElement={changeElement} flags={flags} onFeedback={() => setView("feedback")} />}
        {view === "templates" && <Templates onUse={(deck) => openEditor({ ...deck, id: crypto.randomUUID(), shared: false, updated_at: new Date().toISOString() })} />}
        {view === "feedback" && <FeedbackPage items={feedbackItems} voted={votedFeedback} form={feedback} setForm={setFeedback} onSubmit={createFeedback} onVote={voteForFeedback} />}
        {view === "admin" && <AdminPage decks={adminDecks} profiles={adminProfiles} feedbackItems={feedbackItems} flags={flags} setFlags={toggleFeatureFlag} isAdmin={isAdmin} loading={adminLoading} onOpenDeck={previewDeck} onUpdateFeedback={updateFeedback} />}
        {view === "settings" && <SettingsPage user={user} dark={dark} setDark={setDark} onAuth={authenticate} />}
      </main>
      {notice && <div className="toast"><Check size={16} />{notice}<button onClick={() => setNotice("")} aria-label="Fermer"><X size={14} /></button></div>}
        <AuthDialog mode={authMode} setMode={setAuthMode} onSubmit={submitAuth} isConfigured={Boolean(supabase)} />
    </div>
  );
}

function SideButton({ active, icon, label, badge, onClick }: { active: boolean; icon: React.ReactNode; label: string; badge?: string; onClick: () => void }) {
  return <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick}>{icon}<span>{label}</span>{badge && <small className="nav-badge">{badge}</small>}</button>;
}

function AuthDialog({ mode, setMode, onSubmit, isConfigured }: { mode: AuthMode | null; setMode: (mode: AuthMode | null) => void; onSubmit: (mode: AuthMode, email: string, password: string) => Promise<string>; isConfigured: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!mode) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMode(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, setMode]);
  useEffect(() => {
    setMessage("");
    setPassword("");
  }, [mode]);
  if (!mode) return null;
  const title = mode === "signin" ? "Ravi·e de vous revoir." : mode === "signup" ? "Créez votre espace." : "Retrouvons votre accès.";
  return <div className="auth-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setMode(null); }}><section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="auth-close icon-button" aria-label="Fermer" onClick={() => setMode(null)}><X size={18} /></button><img className="brand-logo auth-logo" src={logoUrl} alt="Carteo" /><h2 id="auth-title">{title}</h2><p>{mode === "forgot" ? "Nous vous enverrons un lien sécurisé par e-mail." : "Retrouvez vos idées et vos créations au même endroit."}</p>{isConfigured ? <form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setMessage(""); try { setMessage(await onSubmit(mode, email, password)); } catch (error) { setMessage(error instanceof Error ? error.message : "Une erreur inattendue est survenue."); } finally { setBusy(false); } }}><label>ADRESSE E-MAIL<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.fr" required /></label>{mode !== "forgot" && <label>MOT DE PASSE<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} placeholder="8 caractères minimum" required /></label>}{message && <div className={`auth-message ${message.includes("Compte créé") || message.includes("Lien de réinitialisation") || message.includes("Connexion réussie") ? "success" : ""}`} role="status">{message}</div>}<button className="button primary full-button" disabled={busy}>{busy ? "Veuillez patienter…" : mode === "signin" ? "Se connecter" : mode === "signup" ? "Créer mon compte" : "Envoyer le lien"}</button></form> : <div className="auth-setup" role="status"><p>La création de compte est momentanément indisponible : les identifiants du projet Supabase ne sont pas encore configurés pour le site.</p><a href="https://github.com/2cm-2026-27-studio/carteo#supabase" target="_blank" rel="noreferrer">Suivre le guide pour relier Supabase <ExternalLink size={13} /></a><small>Le mode sans compte a été retiré : il faudra un compte pour créer et enregistrer tes cartes.</small></div>}<div className="auth-switch">{isConfigured ? mode === "signin" ? <><button onClick={() => setMode("forgot")}>Mot de passe oublié ?</button><span>Pas encore de compte ? <button onClick={() => setMode("signup")}>Inscris-toi</button></span></> : mode === "signup" ? <span>Tu as déjà un compte ? <button onClick={() => setMode("signin")}>Connecte-toi</button></span> : <button onClick={() => setMode("signin")}>Retour à la connexion</button> : <button onClick={() => setMode(null)}>Fermer</button>}</div></section></div>;
}

function Landing({ onAuth, decks, onOpen, onCreate, onTemplates }: { onAuth: (mode: "signin" | "signup" | "forgot") => void; decks: Deck[]; onOpen: (deck: Deck) => void; onCreate: () => void; onTemplates: () => void }) {
  const examples = decks.slice(0, 3);
  return <div className="landing">
    <header className="landing-nav"><button className="brand" aria-label="Carteo, accueil"><img className="brand-logo landing-logo" src={logoUrl} alt="Carteo" /></button><nav><a href="#fonctionnalites">Créer une présentation</a><a href="#exemples">Idées de cartes</a><a href="#idees">À propos</a></nav><div className="landing-auth"><button className="button text-button" onClick={() => onAuth("signin")}>Connexion</button><button className="button primary" onClick={onCreate}>Créer ma carte <ArrowRight size={16} /></button></div></header>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> LE STUDIO DE PRÉSENTATIONS INTERACTIVES</div><h1>Vos idées prennent vie.<br /><span>Une carte à la fois.</span></h1><p>Créez des présentations qui se découvrent en cliquant : ajoutez du texte, des images, des révélations et des quiz, puis partagez-les en quelques secondes.</p><div className="hero-cta"><button className="button primary large" onClick={onCreate}>Créer ma présentation <ArrowRight size={17} /></button><button className="button video-cta" onClick={() => onOpen(examples[0])}><span className="play">▶</span> Voir un exemple</button></div><div className="social-proof"><div className="avatars"><span>✦</span><span>▧</span><span>✍</span><span>↗</span></div><span>Du premier croquis à la <b>présentation interactive</b>.</span></div></div>
      <div className="hero-visual"><div className="visual-glow" /><div className="book-demo"><div className="book-demo-toolbar"><div><span className="book-toolbar-mark">C</span><span>Studio de création · Présentation</span></div><span className="map-live"><i /> APERÇU</span></div><div className="book-demo-canvas"><div className="book-cover"><span className="cover-stars">✦　 ·　 ✧</span><span className="book-cover-kicker">VOTRE PROCHAINE IDÉE</span><span className="book-cover-title">Une idée<br />à explorer</span><span className="book-cover-author">UNE PRÉSENTATION À VOTRE IMAGE</span><span className="book-planet">✳</span></div><div className="book-note note-quote"><span>✦</span><div><strong>Un contenu à révéler</strong><small>Votre histoire, à votre façon.</small></div></div><button className="book-note note-character" onClick={() => onOpen(examples[0])}><span className="character-star">↗</span><div><strong>Explorer la carte</strong><small>Cliquez pour découvrir</small></div><ArrowRight size={14} /></button><div className="book-chapter"><span>01</span><i /><span>cartes interactives</span></div></div><div className="book-demo-footer"><span><i /> PRÉSENTATION INTERACTIVE</span><span>CLIQUER POUR EXPLORER ↗</span></div></div><div className="float-card map-tip"><Sparkles size={15} /><span>Chaque idée mérite une expérience à part entière</span></div><div className="map-sticker">✦</div></div>
    </section>
    <div className="trusted"><span>UN STUDIO SIMPLE, DES POSSIBILITÉS SANS LIMITE</span><div><b>✍ TEXTE</b><b>▧ IMAGES</b><b>✦ RÉVÉLATIONS</b><b>◉ QUIZ</b></div></div>
    <section className="features-section" id="fonctionnalites"><div className="section-heading"><span className="eyebrow">CRÉEZ À VOTRE FAÇON</span><h2>Des cartes simples, <span>des idées qui marquent.</span></h2><p>Composez une expérience visuelle que votre public aura envie de parcourir.</p></div><div className="feature-cards"><Feature icon={<BookOpen />} color="violet" title="Construisez votre récit" body="Créez une suite de cartes pour expliquer un sujet, présenter un projet ou raconter une histoire." /><Feature icon={<Sparkles />} color="green" title="Rendez-le interactif" body="Révélez du contenu au clic, ajoutez des questions et invitez votre public à participer." /><Feature icon={<Share2 />} color="orange" title="Partagez partout" body="Présentez en plein écran ou envoyez un lien à votre classe, équipe ou communauté." /></div></section>
    <section className="examples-section" id="exemples"><div className="section-row"><div><span className="eyebrow">DES EXEMPLES À EXPLORER</span><h2>Chaque idée mérite <span>sa propre histoire.</span></h2></div><button className="button outline" onClick={onTemplates}>Voir tous les modèles <ArrowRight size={15} /></button></div><div className="example-grid">{examples.map((deck, index) => <button className={`example-card example-${index}`} key={deck.id} onClick={() => onOpen(deck)}><div className={`example-art book-art book-art-${index}`}><span>{deck.thumbnail}</span><small>{deck.category}</small><strong>{deck.title.split("·")[0].trim()}</strong><i>Une présentation à découvrir</i></div><div className="example-meta"><div><strong>{deck.title}</strong><small>{["Une idée à présenter et les étapes pour la concrétiser", "Un sujet scientifique à explorer en plusieurs cartes", "Des questions pour jouer et apprendre"][index]}</small></div><ArrowRight size={16} /></div></button>)}</div></section>
    <section className="community-cta" id="idees"><div className="community-icon"><Lightbulb size={23} /></div><div><h2>Une idée pour améliorer Carteo ?</h2><p>Proposez de nouveaux outils et aidez-nous à construire le studio dont vous avez besoin.</p></div><button className="button primary" onClick={onCreate}>Rejoindre Carteo <ArrowRight size={16} /></button></section>
    <footer className="landing-footer"><button className="brand" aria-label="Carteo, accueil"><img className="brand-logo footer-logo" src={logoUrl} alt="Carteo" /></button><span>Transformez vos idées en expériences interactives.</span><span>© 2026 Carteo</span></footer>
  </div>;
}
function Feature({ icon, color, title, body }: { icon: React.ReactNode; color: string; title: string; body: string }) {
  return <article className="feature-card"><div className={`feature-icon ${color}`}>{icon}</div><h3>{title}</h3><p>{body}</p></article>;
}

function Dashboard({ decks, query, setQuery, listMode, setListMode, onOpen, onDelete, onDuplicate, onTemplates, email }: { decks: Deck[]; query: string; setQuery: (value: string) => void; listMode: boolean; setListMode: (value: boolean) => void; onOpen: (deck?: Deck) => void; onDelete: (deck: Deck) => void; onDuplicate: (deck: Deck) => void; onTemplates: () => void; email?: string }) {
  const [menu, setMenu] = useState<string | null>(null);
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toLocaleUpperCase("fr-FR");
  const firstName = email?.split("@")[0] ?? "lecteur·rice";
  return <section className="page-content"><div className="page-title-row"><div><p className="welcome-line">{today} <span>✳</span> BON RETOUR, {firstName.toLocaleUpperCase("fr-FR")}</p><h1>Vos idées prennent forme.</h1><p className="page-subtitle">Retrouvez vos présentations interactives et reprenez votre création.</p></div><button className="button primary" onClick={() => onOpen()}><Plus size={17} /> Nouvelle présentation</button></div>
    <div className="dashboard-welcome"><div className="welcome-art"><span>✦</span><i>✳</i><b>✧</b></div><div><span className="welcome-kicker">VOTRE STUDIO CRÉATIF</span><h2>Chaque idée mérite<br />sa propre histoire.</h2><p>Présentez un projet, partagez un savoir ou créez une expérience à explorer.</p><button className="button white-button" onClick={() => onOpen()}>Créer ma présentation <ArrowRight size={15} /></button></div><div className="welcome-count"><strong>{decks.length.toString().padStart(2, "0")}</strong><span>présentations<br />dans votre espace</span></div></div>
    <div className="list-heading"><div><h2>Mes présentations</h2><span className="count-pill">{decks.length}</span></div><div className="list-tools"><label className="searchbox"><Search size={16} /><input placeholder="Rechercher une présentation..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label><button className="icon-button bordered" aria-label="Filtres" onClick={() => setQuery("")}><Filter size={16} /></button><button className={`icon-button bordered ${listMode ? "selected" : ""}`} aria-label="Changer l’affichage" onClick={() => setListMode(!listMode)}>{listMode ? <Grid2X2 size={16} /> : <List size={16} />}</button><button className="sort-button"><ArrowDownUp size={14} /> Modifiées récemment <ChevronDown size={14} /></button></div></div>
    {decks.length ? <div className={listMode ? "deck-list" : "deck-grid"}>{decks.map((deck, index) => <article className={`deck-card ${listMode ? "in-list" : ""}`} key={deck.id}><button className={`deck-cover cover-${index % 4}`} onClick={() => onOpen(deck)}><div className="cover-top"><span className="cover-category">{deck.category ?? "Sans catégorie"}</span><span className="cover-emoji">{deck.thumbnail ?? "✦"}</span></div><div className="cover-copy"><span>CARTE INTERACTIVE</span><strong>{deck.title}</strong><i>✳</i></div><div className="cover-bottom"><span>{deck.payload.cards.length} cartes</span><span>✧ CARTEO</span></div></button><div className="deck-details"><button className="deck-name" onClick={() => onOpen(deck)}>{deck.title}</button><button className="more-menu icon-button" aria-label={`Options ${deck.title}`} onClick={() => setMenu(menu === deck.id ? null : deck.id)}><MoreHorizontal size={19} /></button>{menu === deck.id && <div className="context-menu"><button onClick={() => { onOpen(deck); setMenu(null); }}><AlignLeft size={14} /> Renommer / modifier</button><button onClick={() => { onDuplicate(deck); setMenu(null); }}><Copy size={14} /> Dupliquer</button><button onClick={() => { onDelete(deck); setMenu(null); }} className="danger"><Trash2 size={14} /> Supprimer</button></div>}<div className="deck-subline"><span>{deck.payload.cards.length} cartes · Modifié aujourd’hui</span><span className={deck.shared ? "shared-pill" : "private-pill"}>{deck.shared ? "↗ Partagée" : "Privée"}</span></div></div></article>)}
      <button className="new-deck-card" onClick={onTemplates}><span className="plus-circle"><Plus size={20} /></span><strong>Partir d’un modèle</strong><small>Choisissez une base à personnaliser</small><span className="model-link">Explorer les modèles <ArrowRight size={14} /></span></button></div> : <div className="empty-state"><div>⌕</div><h3>Aucune création trouvée</h3><p>Essayez un autre mot-clé ou créez une nouvelle carte.</p><button className="button primary" onClick={() => onOpen()}>Créer une carte</button></div>}
    <div className="quick-stats"><div><span className="stat-icon purple"><FilePlus2 size={17} /></span><div><strong>{decks.length} créations</strong><small>dans votre espace</small></div></div><div><span className="stat-icon mint"><Share2 size={17} /></span><div><strong>{decks.filter((deck) => deck.shared).length} partagées</strong><small>prêtes à être découvertes</small></div></div><div><span className="stat-icon peach"><Clock3 size={17} /></span><div><strong>12 min</strong><small>temps de création économisé</small></div></div><button onClick={onTemplates}>Besoin d’inspiration ? <ArrowRight size={14} /></button></div>
  </section>;
}

function Editor({ deck, cardIndex, setCardIndex, updateDeck, addElement, changeElement, flags, onFeedback }: { deck: Deck; cardIndex: number; setCardIndex: (index: number) => void; updateDeck: (deck: Deck) => void; addElement: (type: CardElement["type"]) => void; changeElement: (id: string, patch: Partial<CardElement>) => void; flags: FeatureFlag[]; onFeedback: () => void }) {
  const card = deck.payload.cards[cardIndex];
  const [tab, setTab] = useState<"insert" | "style">("insert");
  const [active, setActive] = useState<string | null>(null);
  const [zoom, setZoom] = useState(80);
  const fileRef = useRef<HTMLInputElement>(null);
  const enabled = (key: string) => flags.find((flag) => flag.key === key)?.enabled;
  const updateCard = (patch: Partial<typeof card>) => updateDeck({ ...deck, updated_at: new Date().toISOString(), payload: { cards: deck.payload.cards.map((item, index) => index === cardIndex ? { ...item, ...patch } : item) } });
  const useImage = (file?: File) => {
    if (!file || file.size > 5 * 1024 * 1024) return alert("Choisissez une image de moins de 5 Mo.");
    const reader = new FileReader();
    reader.onload = () => updateCard({ bgImg: String(reader.result) });
    reader.readAsDataURL(file);
  };
  return <div className="editor-layout">
    <aside className="editor-tools"><div className="editor-tabs"><button className={tab === "insert" ? "active" : ""} onClick={() => setTab("insert")}>Insérer</button><button className={tab === "style" ? "active" : ""} onClick={() => setTab("style")}>Style</button></div>
      {tab === "insert" ? <><div className="tool-section-label">ÉLÉMENTS</div><div className="tool-grid">
        {enabled("text") && <ToolButton icon={<Type />} label="Texte" onClick={() => addElement("text")} />}
        {enabled("image") && <ToolButton icon={<Image />} label="Image" onClick={() => fileRef.current?.click()} />}
        {enabled("shape") && <ToolButton icon={<span className="shapes-icon">◈</span>} label="Forme" onClick={() => addElement("shape")} />}
        {enabled("reveal") && <ToolButton icon={<Sparkles />} label="Révélation" onClick={() => addElement("reveal")} />}
        {enabled("quiz") && <ToolButton icon={<CircleHelp />} label="Quiz" onClick={() => addElement("quiz")} />}
        {enabled("audio") && <ToolButton icon={<span>♫</span>} label="Audio" onClick={() => alert("L’outil audio arrive bientôt.")} />}
      </div><button className="upload-zone" onClick={() => fileRef.current?.click()}><Upload size={19} /><strong>Importer un média</strong><small>PNG, JPG jusqu’à 5 Mo</small></button><input ref={fileRef} hidden type="file" accept="image/*" onChange={(event) => useImage(event.target.files?.[0])} /><div className="editor-tip"><Sparkles size={15} /><div><strong>Astuce du jour</strong><p>Rendez votre carte vivante avec une révélation au clic.</p></div></div></> : <div className="style-controls"><label>Couleur de fond<input type="color" value={card.bg.startsWith("#") ? card.bg : "#f1f0ff"} onChange={(event) => updateCard({ bg: event.target.value })} /></label><label>Image de fond<button className="button outline" onClick={() => fileRef.current?.click()}><Image size={15} /> Choisir une image</button></label><label>Format<select><option>Présentation 16:9</option><option>Classique 4:3</option><option>Carré 1:1</option><option>Vertical 9:16</option></select></label><div className="palette-label">PALETTES</div><div className="swatches">{["#dce5ff", "#d9f1e7", "#fde4db", "#f4e3fb", "#fff1ce", "#1e2947"].map((color) => <button key={color} style={{ background: color }} onClick={() => updateCard({ bg: color })} aria-label={`Fond ${color}`} />)}</div></div>}
      <div className="tool-bottom"><button onClick={onFeedback}><MessageSquare size={15} /> Une idée ? Envoyez-nous un retour</button></div>
    </aside>
    <section className="editor-workspace"><div className="canvas-toolbar"><div><button className="icon-button" aria-label="Annuler"><Undo2 size={16} /></button><button className="icon-button disabled" aria-label="Rétablir"><Undo2 size={16} /></button><span className="toolbar-separator" /><button className="zoom-control" onClick={() => setZoom(zoom >= 110 ? 60 : zoom + 10)}><span>−</span> {zoom}% <span>+</span></button></div><div><button className="icon-button" aria-label="Ajuster"><PanelLeftClose size={16} /></button><button className="button subtle compact"><Download size={15} /> Exporter</button></div></div>
      <div className="canvas-wrap"><div className="canvas" style={{ background: card.bgImg ? `center / cover url(${card.bgImg})` : card.bg, transform: `scale(${zoom / 80})` }} onClick={() => setActive(null)}>
        <div className="canvas-label">{card.title}</div>
        {card.els.map((element) => <div key={element.id} className={`canvas-element ${active === element.id ? "element-selected" : ""}`} style={{ left: `${element.x}%`, top: `${element.y}%`, color: element.color, fontSize: `${element.size}px` }} onClick={(event) => { event.stopPropagation(); setActive(element.id); }}><div contentEditable suppressContentEditableWarning onBlur={(event) => changeElement(element.id, { text: event.currentTarget.textContent ?? "" })}>{element.text}</div>{active === element.id && <span className="selection-handle">✧</span>}</div>)}
        {!card.els.length && <div className="canvas-empty"><span>✳</span><strong>Votre prochaine idée commence ici.</strong><small>Ajoutez un texte ou une image pour démarrer.</small></div>}
        <span className="canvas-watermark">CARTEO ✳</span>
      </div></div>
      <div className="filmstrip"><div className="filmstrip-label"><span>VOS CARTES</span><button className="icon-button" aria-label="Ajouter une carte" onClick={() => { const cards = [...deck.payload.cards, newCard(deck.payload.cards.length)]; updateDeck({ ...deck, payload: { cards } }); setCardIndex(cards.length - 1); }}><Plus size={16} /></button></div><div className="thumbnail-row">{deck.payload.cards.map((item, index) => <button key={item.id} className={`card-thumb ${index === cardIndex ? "current" : ""}`} onClick={() => setCardIndex(index)}><span style={{ background: item.bg }}>{item.els.length ? item.els[0].text.slice(0, 25) : "✳"}</span><small>{String(index + 1).padStart(2, "0")}</small></button>)}<button className="add-thumb" onClick={() => { const cards = [...deck.payload.cards, newCard(deck.payload.cards.length)]; updateDeck({ ...deck, payload: { cards } }); setCardIndex(cards.length - 1); }}><Plus size={18} /><span>Nouvelle carte</span></button></div></div>
    </section>
    <aside className="properties-panel"><div className="properties-heading"><strong>{active ? "Élément" : "Propriétés"}</strong><button className="icon-button" aria-label="Plus d’options"><Ellipsis size={17} /></button></div>{active ? <ElementProperties element={card.els.find((item) => item.id === active)!} onChange={(patch) => changeElement(active, patch)} onDelete={() => { updateCard({ els: card.els.filter((item) => item.id !== active) }); setActive(null); }} /> : <><div className="properties-card-icon">✳</div><h3>{card.title}</h3><p className="property-help">Sélectionnez un élément sur la carte pour modifier ses propriétés.</p><div className="property-divider" /><label className="property-label">TITRE DE LA CARTE<input value={card.title} onChange={(event) => updateCard({ title: event.target.value })} /></label><label className="property-label">ARRIÈRE-PLAN<div className="bg-picker"><span style={{ background: card.bg }} /><span>Couleur unie</span><button onClick={() => setTab("style")}>Modifier</button></div></label><div className="property-divider" /><div className="property-info"><span>✧</span><p><strong>Une belle histoire</strong><br />se construit carte après carte.</p></div></>}</aside>
  </div>;
}
function ToolButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return <button className="tool-button" onClick={onClick}>{icon}<span>{label}</span></button>;
}
function ElementProperties({ element, onChange, onDelete }: { element: CardElement; onChange: (patch: Partial<CardElement>) => void; onDelete: () => void }) {
  return <div className="element-properties"><label className="property-label">CONTENU<textarea value={element.text} onChange={(event) => onChange({ text: event.target.value })} rows={4} /></label><label className="property-label">TAILLE<input type="range" min="14" max="64" value={element.size ?? 24} onChange={(event) => onChange({ size: Number(event.target.value) })} /></label><label className="property-label">COULEUR<input type="color" value={element.color ?? "#292b3a"} onChange={(event) => onChange({ color: event.target.value })} /></label>{element.type === "reveal" && <label className="property-label">TEXTE RÉVÉLÉ<input value={element.reveal?.text ?? ""} placeholder="Réponse après clic" onChange={(event) => onChange({ reveal: { text: event.target.value } })} /></label>}<button className="delete-element" onClick={onDelete}><Trash2 size={15} /> Supprimer l’élément</button></div>;
}

function Templates({ onUse }: { onUse: (deck: Deck) => void }) {
  return <section className="page-content"><div className="page-title-row"><div><p className="welcome-line">VOTRE PROCHAIN DÉPART</p><h1>Une bonne idée, ça se partage.</h1><p className="page-subtitle">Choisissez un modèle, puis faites-le vôtre.</p></div></div><div className="category-pills"><button className="selected">Tout explorer</button><button>Éducation</button><button>Création</button><button>Quiz & jeux</button><button>Culture</button></div><div className="template-grid">{initialDecks.map((deck, index) => <article className="template-card" key={deck.id}><div className={`template-cover cover-${index % 4}`}><span>{deck.thumbnail}</span><small>{deck.category}</small><b>{deck.title}</b><button onClick={() => onUse(deck)}>Utiliser ce modèle <ArrowRight size={14} /></button></div><div className="template-info"><div><strong>{deck.title}</strong><small>{deck.payload.cards.length} cartes · Par Carteo</small></div><button className="icon-button" aria-label="Plus d’options"><Ellipsis size={18} /></button></div></article>)}</div></section>;
}

function FeedbackPage({ items, voted, form, setForm, onSubmit, onVote }: { items: FeedbackRequest[]; voted: string[]; form: { type: string; title: string; message: string }; setForm: (value: { type: string; title: string; message: string }) => void; onSubmit: () => void; onVote: (id: string) => void }) {
  const [roadmap, setRoadmap] = useState(false);
  const [sort, setSort] = useState("popular");
  const [query, setQuery] = useState("");
  const sortedItems = [...items].filter((item) => item.title.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")))
    .sort((a, b) => sort === "popular" ? b.votes_count - a.votes_count : Date.parse(b.created_at) - Date.parse(a.created_at));
  const statuses = ["nouveau", "étudié", "planifié", "en cours", "terminé", "refusé"];
  return <section className="page-content"><div className="page-title-row"><div><p className="welcome-line">VOTRE AVIS FAIT AVANCER LE STUDIO</p><h1>Boîte à idées</h1><p className="page-subtitle">Proposez un outil, signalez un problème ou partagez une idée d’amélioration.</p></div><button className="button primary" onClick={() => document.getElementById("feedback-form")?.scrollIntoView({ behavior: "smooth" })}><Plus size={16} /> Proposer une idée</button></div><div className="feedback-toolbar"><label className="searchbox"><Search size={16} /><input placeholder="Rechercher une demande..." value={query} onChange={(event) => setQuery(event.target.value)} /></label><select aria-label="Trier les demandes" value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">Les plus votées</option><option value="recent">Les plus récentes</option></select><button className={`button outline ${roadmap ? "selected" : ""}`} onClick={() => setRoadmap(!roadmap)}><Grid2X2 size={15} /> {roadmap ? "Liste" : "Feuille de route"}</button></div>
    {roadmap ? <div className="roadmap">{statuses.map((status) => <div className="roadmap-column" key={status}><h3>{status}<span>{items.filter((item) => item.status === status).length}</span></h3>{items.filter((item) => item.status === status).map((item) => <article key={item.id}><strong>{item.title}</strong><small>{item.type} · {item.votes_count} votes</small></article>)}</div>)}</div> : <div className="feedback-layout"><div className="feedback-list">{sortedItems.length ? sortedItems.map((item) => <article className="feedback-item" key={item.id}><button className={`vote-button ${voted.includes(item.id) ? "voted" : ""}`} onClick={() => onVote(item.id)} aria-label={voted.includes(item.id) ? "Retirer votre vote" : "Voter pour cette demande"}><span>▲</span>{item.votes_count}</button><div className="feedback-copy"><strong>{item.title}</strong><p>{item.message}</p><div><span className="tag">{item.type}</span><span className={`status-tag ${item.status.replaceAll(" ", "-")}`}>{item.status}</span><small>Proposé le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(item.created_at))}</small></div>{item.admin_reply && <div className="admin-reply"><strong>Réponse de Carteo</strong><p>{item.admin_reply}</p></div>}</div><MessageSquare size={16} className="feedback-mark" /></article>) : <div className="empty-state"><div><MessageSquare size={28} /></div><h3>Aucune demande pour le moment</h3><p>Soyez la première personne à partager une idée.</p></div>}</div><form id="feedback-form" className="feedback-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}><span className="form-kicker">CONSTRUISONS ENSEMBLE</span><h3>Votre idée compte.</h3><p>Notre équipe lit chaque message. Donnez-nous le contexte et le résultat que vous aimeriez obtenir.</p><label>TYPE DE DEMANDE<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="outil">Nouvel outil</option><option value="fonctionnalité">Fonctionnalité</option><option value="bug">Signaler un bug</option><option value="autre">Autre</option></select></label><label>TITRE DE LA DEMANDE<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Ex. Ajouter un outil de chronologie" minLength={3} maxLength={120} required /></label><label>VOTRE MESSAGE<textarea value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Expliquez comment cette amélioration vous aiderait…" rows={5} minLength={10} maxLength={3000} required /></label><button className="button primary full-button"><Send size={15} /> Envoyer la demande</button><small className="form-footnote">Votre demande sera visible par les autres membres. N’incluez pas d’informations personnelles.</small></form></div>}
  </section>;
}

function AdminPage({ decks, profiles, feedbackItems, flags, setFlags, isAdmin, loading, onOpenDeck, onUpdateFeedback }: { decks: Deck[]; profiles: AdminProfile[]; feedbackItems: FeedbackRequest[]; flags: FeatureFlag[]; setFlags: (key: string, enabled: boolean) => void; isAdmin: boolean; loading: boolean; onOpenDeck: (deck: Deck) => void; onUpdateFeedback: (id: string, status: string, reply: string) => void }) {
  const [tab, setTab] = useState("Vue d’ensemble");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { status: string; reply: string }>>({});
  const tabs = ["Vue d’ensemble", "Utilisateurs", "Présentations", "Demandes", "Outils"];
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const visibleDecks = decks.filter((deck) => deck.title.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")) || (profileById.get(deck.owner ?? "")?.email ?? "").toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")));
  const visibleProfiles = profiles.filter((profile) => profile.email.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr")));
  const pendingRequests = feedbackItems.filter((item) => item.status === "nouveau" || item.status === "étudié").length;
  if (!isAdmin) return <section className="page-content"><div className="empty-state admin-locked"><ShieldCheck size={36} /><h3>Accès réservé</h3><p>Cette section est réservée aux comptes administrateurs.</p></div></section>;
  return <section className="page-content admin-page"><div className="page-title-row"><div><p className="welcome-line"><ShieldCheck size={14} /> ESPACE SÉCURISÉ</p><h1>Administration</h1><p className="page-subtitle">Gérez les comptes, les présentations et les demandes de la communauté.</p></div><span className="admin-secure"><span /> Accès administrateur vérifié</span></div><div className="admin-tabs">{tabs.map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => { setTab(item); setQuery(""); }}>{item}{item === "Demandes" && pendingRequests > 0 && <small>{pendingRequests}</small>}</button>)}</div>
    {loading ? <div className="admin-loading"><span className="spinner" /> Chargement des données sécurisées…</div> : tab === "Vue d’ensemble" ? <><div className="admin-stats"><Stat label="Utilisateurs" value={String(profiles.length)} change="Comptes inscrits" icon={<Users />} /><Stat label="Présentations" value={String(decks.length)} change={`${decks.filter((deck) => deck.shared).length} partagées publiquement`} icon={<FilePlus2 />} /><Stat label="Demandes ouvertes" value={String(pendingRequests)} change={`${feedbackItems.length} au total`} icon={<Lightbulb />} /><Stat label="Outils actifs" value={String(flags.filter((flag) => flag.enabled).length)} change={`${flags.length} outils configurés`} icon={<Settings />} /></div><div className="admin-overview-grid"><article className="admin-panel"><div className="admin-panel-heading"><div><span className="panel-kicker">CONTENU</span><h3>Présentations récentes</h3></div><button onClick={() => setTab("Présentations")}>Tout voir <ArrowRight size={14} /></button></div>{decks.slice(0, 5).map((deck) => <div className="admin-deck-row" key={deck.id}><span className="admin-deck-icon">{deck.thumbnail ?? "✳"}</span><div><strong>{deck.title}</strong><small>{profileById.get(deck.owner ?? "")?.email ?? "Compte utilisateur"} · {deck.payload.cards.length} cartes</small></div><button className="icon-button bordered" aria-label={`Ouvrir ${deck.title}`} onClick={() => onOpenDeck(deck)}><Eye size={16} /></button></div>)}{!decks.length && <p className="admin-empty-note">Aucune présentation enregistrée.</p>}</article><article className="admin-panel"><div className="admin-panel-heading"><div><span className="panel-kicker">À TRAITER</span><h3>Demandes récentes</h3></div><button onClick={() => setTab("Demandes")}>Tout voir <ArrowRight size={14} /></button></div>{feedbackItems.slice(0, 5).map((item) => <div className="recent-request" key={item.id}><span className={`request-dot dot-${feedbackItems.indexOf(item) % 3}`} /><div><strong>{item.title}</strong><small>{item.type} · {item.votes_count} votes</small></div><span className={`status-tag ${item.status.replaceAll(" ", "-")}`}>{item.status}</span></div>)}{!feedbackItems.length && <p className="admin-empty-note">Aucune demande reçue.</p>}</article></div></> : tab === "Outils" ? <div className="flags-panel"><div><span className="panel-kicker">ÉDITEUR</span><h3>Outils disponibles</h3><p>Activez ou désactivez les outils visibles dans l’éditeur pour tous les comptes.</p></div>{flags.map((flag) => <label className="flag-row" key={flag.key}><span><strong>{flag.label}</strong><small>Identifiant : {flag.key}</small></span><input type="checkbox" checked={flag.enabled} onChange={(event) => setFlags(flag.key, event.target.checked)} /></label>)}</div> : tab === "Présentations" ? <div className="admin-data-panel"><div className="admin-data-heading"><div><span className="panel-kicker">BIBLIOTHÈQUE COMPLÈTE</span><h3>Toutes les présentations <span className="count-pill">{decks.length}</span></h3></div><label className="searchbox"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Titre ou adresse e-mail" /></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Présentation</th><th>Créateur</th><th>Cartes</th><th>Visibilité</th><th>Modifiée</th><th /></tr></thead><tbody>{visibleDecks.map((deck) => <tr key={deck.id}><td><strong>{deck.thumbnail ?? "✳"} {deck.title}</strong></td><td>{profileById.get(deck.owner ?? "")?.email ?? "Utilisateur inconnu"}</td><td>{deck.payload.cards.length}</td><td><span className={deck.shared ? "shared-pill" : "private-pill"}>{deck.shared ? "Partagée" : "Privée"}</span></td><td>{new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(deck.updated_at))}</td><td><button className="button outline compact" onClick={() => onOpenDeck(deck)}><Eye size={14} /> Voir</button></td></tr>)}</tbody></table>{!visibleDecks.length && <p className="admin-empty-note">Aucune présentation ne correspond à la recherche.</p>}</div></div> : tab === "Utilisateurs" ? <div className="admin-data-panel"><div className="admin-data-heading"><div><span className="panel-kicker">COMPTES</span><h3>Utilisateurs <span className="count-pill">{profiles.length}</span></h3></div><label className="searchbox"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher par e-mail" /></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Adresse e-mail</th><th>Rôle</th><th>Présentations</th><th>Inscription</th></tr></thead><tbody>{visibleProfiles.map((profile) => <tr key={profile.id}><td><strong>{profile.email}</strong></td><td><span className={profile.role === "admin" ? "role-pill admin-role" : "role-pill"}>{profile.role === "admin" ? "Administrateur" : "Membre"}</span></td><td>{decks.filter((deck) => deck.owner === profile.id).length}</td><td>{new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(profile.created_at))}</td></tr>)}</tbody></table>{!visibleProfiles.length && <p className="admin-empty-note">Aucun utilisateur ne correspond à la recherche.</p>}</div></div> : <div className="admin-requests">{feedbackItems.map((item) => {
      const draft = drafts[item.id] ?? { status: item.status, reply: item.admin_reply ?? "" };
      return <article className="admin-request-card" key={item.id}><div className="admin-request-top"><div><span className="tag">{item.type}</span><span className={`status-tag ${item.status.replaceAll(" ", "-")}`}>{item.status}</span></div><span>{item.votes_count} vote{item.votes_count === 1 ? "" : "s"} · {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(item.created_at))}</span></div><h3>{item.title}</h3><p>{item.message}</p><div className="admin-request-controls"><label>ÉTAT<select value={draft.status} onChange={(event) => setDrafts({ ...drafts, [item.id]: { ...draft, status: event.target.value } })}><option value="nouveau">Nouveau</option><option value="étudié">Étudié</option><option value="planifié">Planifié</option><option value="en cours">En cours</option><option value="terminé">Terminé</option><option value="refusé">Refusé</option></select></label><label>RÉPONSE VISIBLE PAR L’AUTEUR<textarea rows={2} maxLength={3000} value={draft.reply} placeholder="Répondez à cette demande…" onChange={(event) => setDrafts({ ...drafts, [item.id]: { ...draft, reply: event.target.value } })} /></label><button className="button primary compact" onClick={() => onUpdateFeedback(item.id, draft.status, draft.reply)}><Send size={14} /> Enregistrer la réponse</button></div></article>;
    })}{!feedbackItems.length && <div className="empty-state"><h3>Aucune demande</h3><p>Les propositions des membres apparaîtront ici.</p></div>}</div>}</section>;
}
function Stat({ label, value, change, icon }: { label: string; value: string; change: string; icon: React.ReactNode }) {
  return <article className="admin-stat"><span className="stat-icon purple">{icon}</span><span>{label}</span><strong>{value}</strong><small>{change}</small></article>;
}

function SettingsPage({ user, dark, setDark, onAuth }: { user: { id: string; email?: string } | null; dark: boolean; setDark: (value: boolean) => void; onAuth: (mode: "signin" | "signup" | "forgot") => void }) {
  return <section className="page-content"><div className="page-title-row"><div><p className="welcome-line">VOTRE ESPACE, VOS RÈGLES</p><h1>Paramètres</h1><p className="page-subtitle">Personnalisez votre expérience Carteo.</p></div></div><div className="settings-card"><h3>Profil</h3><p>Informations de votre compte personnel.</p><div className="settings-field"><span>Adresse e-mail</span><strong>{user?.email ?? "sophie.martin@example.com"}</strong><button onClick={() => !user && onAuth("signin")}>Modifier</button></div><div className="settings-field"><span>Mot de passe</span><strong>••••••••••••</strong><button onClick={() => onAuth("forgot")}>Réinitialiser</button></div></div><div className="settings-card"><h3>Préférences</h3><p>Choisissez votre ambiance et vos réglages.</p><div className="settings-field"><span><strong>Thème sombre</strong><small>Adaptez l’interface à vos préférences.</small></span><button className={`switch ${dark ? "on" : ""}`} onClick={() => setDark(!dark)} aria-label="Basculer le thème"><i /></button></div></div><div className="settings-card danger-zone"><h3>Zone sensible</h3><p>Les actions ci-dessous sont définitives.</p><div className="settings-field"><span><strong>Supprimer mon compte</strong><small>Votre compte et vos données personnelles seront supprimés.</small></span><button onClick={() => alert("La suppression du compte doit être configurée côté serveur.")}>Supprimer mon compte</button></div></div></section>;
}

function PresentationMode({ deck, index, setIndex, exit }: { deck: Deck; index: number; setIndex: (index: number) => void; exit: () => void }) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const current = deck.payload.cards[index];
  const touchStart = useRef<number | null>(null);
  return <main className="presentation-screen" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => { if (touchStart.current === null) return; const delta = event.changedTouches[0].clientX - touchStart.current; if (Math.abs(delta) > 60) setIndex(Math.max(0, Math.min(deck.payload.cards.length - 1, index + (delta < 0 ? 1 : -1)))); touchStart.current = null; }}>
    <header><img className="brand-logo presentation-logo" src={logoUrl} alt="Carteo" /><span>{deck.title}</span><button className="icon-button" aria-label="Quitter la présentation" onClick={exit}><X size={19} /></button></header><div className="presentation-progress"><i style={{ width: `${((index + 1) / deck.payload.cards.length) * 100}%` }} /></div>
    <div className="present-card" style={{ background: current.bgImg ? `center / cover url(${current.bgImg})` : current.bg }}><span className="present-index">{String(index + 1).padStart(2, "0")} / {String(deck.payload.cards.length).padStart(2, "0")}</span><h1>{current.title}</h1>{current.els.map((item) => <button key={item.id} className={`present-element ${item.type === "reveal" ? "reveal-card" : ""}`} style={{ color: item.color, fontSize: `clamp(20px, ${item.size ?? 28}px, 60px)` }} onClick={() => item.type === "reveal" && setRevealed((items) => items.includes(item.id) ? items.filter((id) => id !== item.id) : [...items, item.id])}>{item.type === "reveal" && revealed.includes(item.id) ? item.reveal?.text ?? item.text : item.text}</button>)}</div>
    <footer><button className="button outline" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}><ArrowLeft size={16} /> Précédente</button><div className="presentation-dots">{deck.payload.cards.map((item, itemIndex) => <button key={item.id} className={itemIndex === index ? "active" : ""} onClick={() => setIndex(itemIndex)} aria-label={`Carte ${itemIndex + 1}`} />)}</div><button className="button primary" onClick={() => setIndex(Math.min(deck.payload.cards.length - 1, index + 1))} disabled={index === deck.payload.cards.length - 1}>Suivante <ArrowRight size={16} /></button></footer>
  </main>;
}

export default App;
