import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ExchangeMember, TeamNote, TeamNoteCategory } from '../types';
import {
  EXCHANGE_OWNER_EMAIL,
  signInWithGoogleForExchange,
  signOutGoogleExchange,
} from '../firebase';
import {
  addExchangeMemberToFirestore,
  addTeamNoteToFirestore,
  deleteTeamNoteFromFirestore,
  removeExchangeMemberFromFirestore,
  subscribeToExchangeMembers,
  toggleTeamNoteResolvedInFirestore,
} from '../utils/firebaseSync';

interface TeamExchangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  notes: TeamNote[];
  currentUserName?: string;
  canAccessExchange?: boolean;
  firebaseUser?: User | null;
  exchangeAuthState?: {
    checking: boolean;
    authorized: boolean;
    displayName: 'Jérôme' | 'Benoît' | null;
    isOwner: boolean;
  };
}

export const TeamExchangeModal: React.FC<TeamExchangeModalProps> = ({
  isOpen,
  onClose,
  notes,
  canAccessExchange = false,
  firebaseUser = null,
  exchangeAuthState = {
    checking: false,
    authorized: false,
    displayName: null,
    isOwner: false,
  },
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Formulaire d'ajout (auteur verrouillé sur l'identité Google vérifiée)
  const verifiedAuthor: 'Jérôme' | 'Benoît' = exchangeAuthState.displayName || 'Benoît';
  const [category, setCategory] = useState<TeamNoteCategory>('terrain');
  const [content, setContent] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Authentification Google & gestion des accès autorisés (propriétaire uniquement)
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showMembersPanel, setShowMembersPanel] = useState<boolean>(false);
  const [members, setMembers] = useState<ExchangeMember[]>([]);
  const [newMemberEmail, setNewMemberEmail] = useState<string>('');
  const [newMemberName, setNewMemberName] = useState<'Jérôme' | 'Benoît'>('Jérôme');
  const [memberSaving, setMemberSaving] = useState<boolean>(false);
  const [memberFeedback, setMemberFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !exchangeAuthState.isOwner) {
      setMembers([]);
      return;
    }
    const unsub = subscribeToExchangeMembers(
      list => setMembers(list),
      () => setMembers([])
    );
    return () => unsub();
  }, [isOpen, exchangeAuthState.isOwner]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogleForExchange();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Connexion annulée.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Ce domaine (${window.location.hostname}) n'est pas encore déclaré dans Firebase Authentication → Paramètres → Domaines autorisés.`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('La fenêtre de connexion Google a été bloquée par le navigateur. Autorisez les popups pour ce site puis réessayez.');
      } else {
        setAuthError('Impossible de vérifier le compte Google pour le moment. Réessayez.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutGoogleExchange();
    } catch {
      setAuthError('Erreur lors de la déconnexion.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newMemberEmail.trim().toLowerCase();
    if (!email) return;
    setMemberSaving(true);
    setMemberFeedback(null);
    try {
      await addExchangeMemberToFirestore(email, newMemberName);
      setNewMemberEmail('');
      setMemberFeedback(`✓ Accès autorisé pour ${email} (${newMemberName}).`);
    } catch (err) {
      setMemberFeedback(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Impossible d’ajouter ce compte.'
      );
    } finally {
      setMemberSaving(false);
    }
  };

  const handleRemoveMember = async (email: string) => {
    setMemberSaving(true);
    setMemberFeedback(null);
    try {
      await removeExchangeMemberFromFirestore(email);
      setMemberFeedback(`✓ Accès révoqué pour ${email}.`);
    } catch (err) {
      setMemberFeedback(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Impossible de révoquer ce compte.'
      );
    } finally {
      setMemberSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || !exchangeAuthState.authorized) return;

    setIsSubmitting(true);
    setActionError(null);
    try {
      await addTeamNoteToFirestore({
        author: verifiedAuthor,
        category,
        content: text,
        createdAt: Date.now(),
        isResolved: false,
      });
      setContent('');
    } catch (err) {
      console.error("Erreur ajout note d'équipe:", err);
      setActionError('Envoi refusé par la sécurité serveur. Vérifiez votre connexion Google.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleResolved = async (note: TeamNote) => {
    if (!exchangeAuthState.authorized) return;
    const nextState = !note.isResolved;
    setActionError(null);
    try {
      await toggleTeamNoteResolvedInFirestore(note.id, nextState, verifiedAuthor);
    } catch (err) {
      console.error('Erreur mise à jour note:', err);
      setActionError('Impossible de mettre à jour ce message.');
    }
  };

  const handleConfirmDelete = async (noteId: string) => {
    if (!exchangeAuthState.authorized) return;
    setActionError(null);
    try {
      await deleteTeamNoteFromFirestore(noteId);
      setConfirmDeleteId(null);
    } catch (err) {
      console.error('Erreur suppression note:', err);
      setActionError('Impossible de supprimer ce message.');
    }
  };

  const filteredNotes = notes.filter(n => {
    if (filterStatus === 'open' && n.isResolved) return false;
    if (filterStatus === 'resolved' && !n.isResolved) return false;
    if (filterCategory !== 'all' && n.category !== filterCategory) return false;
    return true;
  });

  const isJeromeAuthor = (name: string) => {
    const low = (name || '').toLowerCase();
    return low.includes('jérôme') || low.includes('jerome');
  };

  const openNotes = notes.filter(n => !n.isResolved);
  const openCount = openNotes.length;
  const jeromeOpenCount = openNotes.filter(n => isJeromeAuthor(n.author)).length;
  const benoitOpenCount = openCount - jeromeOpenCount;

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Aujourd'hui à ${timeStr}`;
    return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${timeStr}`;
  };

  const getCategoryBadge = (cat: TeamNoteCategory) => {
    switch (cat) {
      case 'terrain':
        return { label: '🏖️ Terrain / Plage', bg: '#fef3c7', text: '#92400e', border: '#fde68a' };
      case 'technique':
        return { label: '⚙️ Marées & Calculs', bg: '#e0f2fe', text: '#0369a1', border: '#bae6fd' };
      case 'organisation':
        return { label: '📋 Organisation & Matériel', bg: '#f3e8ff', text: '#6b21a8', border: '#e9d5ff' };
      default:
        return { label: '💬 Échange', bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.70)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          maxWidth: '700px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          border: '1.5px solid #e2e8f0',
          overflow: 'hidden',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Entête */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            background: 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 100%)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.25rem' }}>🔒</span>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>
                Espace d&apos;échange sécurisé Ben ↔ Jérôme
              </h2>
              {exchangeAuthState.authorized && benoitOpenCount > 0 && (
                <span
                  style={{
                    background: '#0284c7',
                    color: '#ffffff',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '2px 9px',
                    borderRadius: '12px',
                  }}
                >
                  Ben : {benoitOpenCount}
                </span>
              )}
              {exchangeAuthState.authorized && jeromeOpenCount > 0 && (
                <span
                  style={{
                    background: '#dc2626',
                    color: '#ffffff',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '2px 9px',
                    borderRadius: '12px',
                  }}
                >
                  Jérôme : {jeromeOpenCount}
                </span>
              )}
            </div>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.75rem', color: '#475569' }}>
              Accès vérifié côté serveur Firestore · réservé uniquement à Benoît et Jérôme.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '1rem',
              color: '#64748b',
              fontWeight: 700,
              flexShrink: 0,
            }}
            title="Fermer"
          >
            ✕
          </button>
        </div>

        {/* Corps défilable */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
          {!canAccessExchange ? (
            <div
              style={{
                padding: '28px 20px',
                borderRadius: '12px',
                background: '#fef2f2',
                border: '1.5px solid #fca5a5',
                textAlign: 'center',
                color: '#991b1b',
              }}
            >
              <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>⛔</div>
              <div style={{ fontWeight: 900, fontSize: '0.96rem', marginBottom: '4px' }}>
                Accès réservé à Benoît et Jérôme
              </div>
              <div style={{ fontSize: '0.80rem', color: '#7f1d1d' }}>
                Ce carnet de liaison est verrouillé pour les comptes en lecture seule ou saisonniers.
              </div>
            </div>
          ) : !firebaseUser ? (
            /* Écran de verrouillage serveur : Connexion Google requise */
            <div
              style={{
                padding: '24px 20px',
                borderRadius: '14px',
                background: '#f8fafc',
                border: '1.5px solid #cbd5e1',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '2.1rem', marginBottom: '8px' }}>🛡️</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
                Connexion Google requise pour ouvrir la boîte de dialogue
              </h3>
              <p
                style={{
                  margin: '0 auto 16px',
                  maxWidth: '470px',
                  fontSize: '0.80rem',
                  color: '#475569',
                  lineHeight: 1.5,
                }}
              >
                La lecture et l&apos;écriture des messages sont bloquées directement par le serveur tant que votre compte Google autorisé n&apos;est pas vérifié.
              </p>

              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '11px 20px',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  cursor: authLoading ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.25)',
                }}
              >
                <span>🔐</span>
                <span>{authLoading ? 'Vérification en cours…' : 'Se connecter avec Google'}</span>
              </button>

              {authError && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#fef2f2',
                    border: '1px solid #fca5a5',
                    color: '#991b1b',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    textAlign: 'left',
                  }}
                >
                  ⚠️ {authError}
                </div>
              )}

              <div
                style={{
                  marginTop: '16px',
                  fontSize: '0.72rem',
                  color: '#64748b',
                  lineHeight: 1.45,
                }}
              >
                Compte propriétaire : <strong>{EXCHANGE_OWNER_EMAIL}</strong>.
                <br />
                Une fois connecté, Benoît autorise l&apos;adresse Gmail de Jérôme en 1 clic.
              </div>
            </div>
          ) : exchangeAuthState.checking ? (
            <div style={{ textAlign: 'center', padding: '32px', color: '#475569', fontSize: '0.85rem' }}>
              ⏳ Vérification des droits serveur en cours…
            </div>
          ) : !exchangeAuthState.authorized ? (
            /* Compte connecté mais NON présent dans la liste blanche serveur */
            <div
              style={{
                padding: '24px 20px',
                borderRadius: '14px',
                background: '#fef2f2',
                border: '1.5px solid #fca5a5',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⛔</div>
              <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 900, color: '#991b1b' }}>
                Compte Google non autorisé par le serveur
              </h3>
              <p style={{ margin: '0 auto 14px', maxWidth: '460px', fontSize: '0.79rem', color: '#7f1d1d', lineHeight: 1.45 }}>
                Le compte <strong>{firebaseUser.email}</strong> n&apos;est pas dans la liste blanche de la boîte de dialogue. Le serveur Firestore refuse toute lecture et toute écriture.
              </p>
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignOut}
                style={{
                  background: '#ffffff',
                  color: '#991b1b',
                  border: '1.5px solid #fca5a5',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  fontSize: '0.80rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Changer de compte Google
              </button>
            </div>
          ) : (
            /* Utilisateur Google vérifié et autorisé */
            <>
              {/* Barre d'identité vérifiée + gestion liste blanche */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  background: '#ecfdf5',
                  border: '1px solid #86efac',
                  marginBottom: '14px',
                  fontSize: '0.74rem',
                  color: '#14532d',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span>✅</span>
                  <span>
                    Identité vérifiée : <strong>{verifiedAuthor}</strong> ({firebaseUser.email})
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {exchangeAuthState.isOwner && (
                    <button
                      type="button"
                      onClick={() => setShowMembersPanel(prev => !prev)}
                      style={{
                        background: showMembersPanel ? '#0f172a' : '#ffffff',
                        color: showMembersPanel ? '#ffffff' : '#0f172a',
                        border: '1px solid #94a3b8',
                        borderRadius: '6px',
                        padding: '4px 9px',
                        fontSize: '0.71rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🔐 Accès autorisés ({members.length + 1})
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={handleGoogleSignOut}
                    style={{
                      background: '#ffffff',
                      color: '#475569',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '4px 9px',
                      fontSize: '0.71rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Déconnecter
                  </button>
                </div>
              </div>

              {/* Panneau de gestion des emails autorisés (propriétaire uniquement) */}
              {exchangeAuthState.isOwner && showMembersPanel && (
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: '0.80rem', color: '#0f172a', marginBottom: '6px' }}>
                    🔐 Comptes Google autorisés (liste blanche serveur)
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: '10px' }}>
                    Ajoutez ici l&apos;adresse Gmail de Jérôme pour lui ouvrir la boîte de dialogue. Tout autre compte est bloqué par Firestore.
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 9px',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                      }}
                    >
                      <span>
                        <strong>Benoît</strong> · {EXCHANGE_OWNER_EMAIL}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0369a1' }}>
                        Propriétaire
                      </span>
                    </div>

                    {members.map(m => (
                      <div
                        key={m.email}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 9px',
                          background: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                        }}
                      >
                        <span>
                          <strong>{m.displayName}</strong> · {m.email}
                        </span>
                        <button
                          type="button"
                          disabled={memberSaving}
                          onClick={() => handleRemoveMember(m.email)}
                          style={{
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            borderRadius: '5px',
                            padding: '2px 8px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Révoquer
                        </button>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={handleAddMember}
                    style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}
                  >
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={e => setNewMemberEmail(e.target.value)}
                      placeholder="Adresse Gmail de Jérôme (ex: jerome@gmail.com)"
                      style={{
                        flex: '1 1 210px',
                        padding: '6px 9px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.76rem',
                        background: '#ffffff',
                      }}
                    />
                    <select
                      value={newMemberName}
                      onChange={e => setNewMemberName(e.target.value as 'Jérôme' | 'Benoît')}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.75rem',
                        background: '#ffffff',
                        fontWeight: 700,
                      }}
                    >
                      <option value="Jérôme">⛵ Jérôme</option>
                      <option value="Benoît">💻 Benoît</option>
                    </select>
                    <button
                      type="submit"
                      disabled={memberSaving || !newMemberEmail.trim()}
                      style={{
                        background: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '6px 12px',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {memberSaving ? '…' : '+ Autoriser'}
                    </button>
                  </form>

                  {memberFeedback && (
                    <div
                      style={{
                        marginTop: '8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: memberFeedback.startsWith('✓') ? '#15803d' : '#b91c1c',
                      }}
                    >
                      {memberFeedback}
                    </div>
                  )}
                </div>
              )}

              {actionError && (
                <div
                  style={{
                    marginBottom: '12px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: '#fef2f2',
                    border: '1px solid #fca5a5',
                    color: '#991b1b',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  ⚠️ {actionError}
                </div>
              )}

              {/* Formulaire de nouveau message (auteur verrouillé sur compte vérifié) */}
              <form
                onSubmit={handleSubmit}
                style={{
                  background: '#f8fafc',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  marginBottom: '18px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>
                      Signé par :
                    </span>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        border:
                          verifiedAuthor === 'Jérôme'
                            ? '1.5px solid #dc2626'
                            : '1.5px solid #0284c7',
                        background: verifiedAuthor === 'Jérôme' ? '#fee2e2' : '#e0f2fe',
                        color: verifiedAuthor === 'Jérôme' ? '#991b1b' : '#0369a1',
                      }}
                    >
                      {verifiedAuthor === 'Jérôme' ? '⛵ Jérôme' : '💻 Concepteur : Benoît'}
                    </span>
                  </div>

                  {/* Choix catégorie */}
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as TeamNoteCategory)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.76rem',
                      background: '#ffffff',
                      color: '#334155',
                      fontWeight: 600,
                    }}
                  >
                    <option value="terrain">🏖️ Terrain / Plage</option>
                    <option value="technique">⚙️ Marées & Calculs</option>
                    <option value="organisation">📋 Organisation & Matériel</option>
                    <option value="autre">💬 Autre échange</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  maxLength={5000}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Écrivez un retour de séance, une observation sur l'état de la plage ou une question technique..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    padding: '10px',
                    fontSize: '0.84rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    background: '#ffffff',
                    marginBottom: '10px',
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={isSubmitting || !content.trim()}
                    style={{
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '7px 16px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: content.trim() ? 'pointer' : 'not-allowed',
                      opacity: content.trim() ? 1 : 0.6,
                    }}
                  >
                    {isSubmitting ? 'Envoi…' : 'Poster la note ✉️'}
                  </button>
                </div>
              </form>

              {/* Filtres de la liste */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginBottom: '14px',
                }}
              >
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('all')}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '5px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      border: filterStatus === 'all' ? '1px solid #0284c7' : '1px solid #cbd5e1',
                      background: filterStatus === 'all' ? '#0284c7' : '#ffffff',
                      color: filterStatus === 'all' ? '#ffffff' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    Toutes ({notes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('open')}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '5px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      border: filterStatus === 'open' ? '1px solid #d97706' : '1px solid #cbd5e1',
                      background: filterStatus === 'open' ? '#fef3c7' : '#ffffff',
                      color: filterStatus === 'open' ? '#92400e' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    En cours ({openCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('resolved')}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '5px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      border: filterStatus === 'resolved' ? '1px solid #16a34a' : '1px solid #cbd5e1',
                      background: filterStatus === 'resolved' ? '#dcfce7' : '#ffffff',
                      color: filterStatus === 'resolved' ? '#15803d' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    Traitées ({notes.length - openCount})
                  </button>
                </div>

                <select
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                  style={{
                    fontSize: '0.74rem',
                    padding: '3px 8px',
                    borderRadius: '5px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                  }}
                >
                  <option value="all">Toutes les catégories</option>
                  <option value="terrain">🏖️ Terrain</option>
                  <option value="technique">⚙️ Marées & Calculs</option>
                  <option value="organisation">📋 Organisation</option>
                </select>
              </div>

              {/* Liste des notes */}
              {filteredNotes.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '36px 16px',
                    color: '#94a3b8',
                    fontSize: '0.84rem',
                    border: '1.5px dashed #e2e8f0',
                    borderRadius: '12px',
                  }}
                >
                  <span>Aucun message dans cette section. Vous pouvez laisser une note ci-dessus !</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {filteredNotes.map(n => {
                    const badge = getCategoryBadge(n.category);
                    const isJerome = isJeromeAuthor(n.author);
                    const isUnverifiedLegacy = !n.authorUid;
                    const pendingBorder = isJerome ? '#fca5a5' : '#93c5fd';
                    const pendingAccent = isJerome ? '#dc2626' : '#0284c7';
                    const pendingBg = isJerome ? '#fff5f5' : '#f0f9ff';
                    return (
                      <div
                        key={n.id}
                        style={{
                          background: n.isResolved ? '#f8fafc' : pendingBg,
                          border: n.isResolved ? '1px solid #e2e8f0' : `1.5px solid ${pendingBorder}`,
                          borderLeft: n.isResolved ? '1px solid #e2e8f0' : `4px solid ${pendingAccent}`,
                          borderRadius: '10px',
                          padding: '12px 14px',
                          opacity: n.isResolved ? 0.75 : 1,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '6px',
                            marginBottom: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                padding: '2px 8px',
                                borderRadius: '5px',
                                background: isJerome ? '#fee2e2' : '#e0f2fe',
                                color: isJerome ? '#991b1b' : '#0369a1',
                                border: `1px solid ${isJerome ? '#fca5a5' : '#bae6fd'}`,
                              }}
                            >
                              {isJerome ? '⛵ Jérôme (Moniteur)' : '💻 Concepteur : Benoît'}
                            </span>

                            {n.authorUid ? (
                              <span
                                style={{
                                  fontSize: '0.66rem',
                                  fontWeight: 800,
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  background: '#dcfce7',
                                  color: '#166534',
                                }}
                                title={n.authorEmail ? `Signé par ${n.authorEmail}` : 'Identité vérifiée'}
                              >
                                🔒 Vérifié
                              </span>
                            ) : (
                              isUnverifiedLegacy && (
                                <span
                                  style={{
                                    fontSize: '0.66rem',
                                    fontWeight: 800,
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    background: '#fef3c7',
                                    color: '#92400e',
                                  }}
                                  title="Message antérieur à la sécurisation Google Auth — supprimable si suspect"
                                >
                                  ⚠️ Non signé (ancien)
                                </span>
                              )
                            )}

                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: badge.bg,
                                color: badge.text,
                                border: `1px solid ${badge.border}`,
                              }}
                            >
                              {badge.label}
                            </span>

                            <span style={{ fontSize: '0.70rem', color: '#94a3b8' }}>
                              {formatDate(n.createdAt)}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleResolved(n)}
                              style={{
                                border: 'none',
                                background: n.isResolved ? '#dcfce7' : '#f1f5f9',
                                color: n.isResolved ? '#15803d' : '#64748b',
                                borderRadius: '5px',
                                padding: '3px 8px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              title={n.isResolved ? 'Marquer comme non résolu' : 'Marquer comme traité'}
                            >
                              <span>{n.isResolved ? '✓ Traité' : '○ En cours'}</span>
                            </button>

                            {confirmDeleteId === n.id ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDelete(n.id)}
                                  style={{
                                    border: 'none',
                                    background: '#dc2626',
                                    color: '#ffffff',
                                    borderRadius: '4px',
                                    padding: '2px 7px',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Supprimer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  style={{
                                    border: '1px solid #cbd5e1',
                                    background: '#ffffff',
                                    color: '#475569',
                                    borderRadius: '4px',
                                    padding: '2px 6px',
                                    fontSize: '0.68rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Annuler
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(n.id)}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: '#94a3b8',
                                  fontSize: '0.85rem',
                                  cursor: 'pointer',
                                  padding: '2px 4px',
                                }}
                                title="Supprimer la note"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>

                        <div
                          style={{
                            fontSize: '0.85rem',
                            color: '#1e293b',
                            lineHeight: 1.5,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          {n.content}
                        </div>

                        {n.isResolved && n.resolvedBy && (
                          <div style={{ marginTop: '6px', fontSize: '0.68rem', color: '#16a34a' }}>
                            ✓ Validé / traité par {n.resolvedBy}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Pied de fenêtre */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid #e2e8f0',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
            🛡️ Protection serveur Firestore · Google Auth vérifié
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '0.80rem',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
