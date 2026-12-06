import { useEffect, useState } from 'react';
import { Flashcard, Disciplina } from '../types';

const CARDS_CACHE_PREFIX = 'estuda_ai_cached_cards_';
const DISCIPLINAS_CACHE_PREFIX = 'estuda_ai_cached_disciplinas_';
const PENDING_SYNC_PREFIX = 'estuda_ai_pending_reviews_';

export interface PendingCardReview {
  id: string;
  disciplinaId: string;
  repeticoes: number;
  intervalo: number;
  facilidade: number;
  proximaRevisao: string;
  qualidade: number;
  topico: string;
  timestamp: number;
}

/**
 * Retorna true se o navegador estiver explicitamente sem conexão à internet
 */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

/**
 * Salva no localStorage uma cópia completa dos flashcards do aluno para redundância offline
 */
export function saveOfflineFlashcards(userId: string, cards: Flashcard[]): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const key = `${CARDS_CACHE_PREFIX}${userId}`;
    localStorage.setItem(key, JSON.stringify(cards));
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao salvar flashcards no cache local:', err);
  }
}

/**
 * Recupera os flashcards cacheados localmente do aluno
 */
export function getOfflineFlashcards(userId: string): Flashcard[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const key = `${CARDS_CACHE_PREFIX}${userId}`;
    const data = localStorage.getItem(key);
    if (!data) return [];
    return JSON.parse(data) as Flashcard[];
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao recuperar flashcards do cache local:', err);
    return [];
  }
}

/**
 * Salva as disciplinas cadastradas no cache local
 */
export function saveOfflineDisciplinas(userId: string, disciplinas: Disciplina[]): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const key = `${DISCIPLINAS_CACHE_PREFIX}${userId}`;
    localStorage.setItem(key, JSON.stringify(disciplinas));
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao salvar disciplinas no cache local:', err);
  }
}

/**
 * Recupera as disciplinas cacheadas localmente
 */
export function getOfflineDisciplinas(userId: string): Disciplina[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const key = `${DISCIPLINAS_CACHE_PREFIX}${userId}`;
    const data = localStorage.getItem(key);
    if (!data) return [];
    return JSON.parse(data) as Disciplina[];
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao recuperar disciplinas do cache local:', err);
    return [];
  }
}

/**
 * Atualiza um card individual no cache local de flashcards com os novos valores SM-2
 */
export function updateOfflineCardReview(
  userId: string,
  cardId: string,
  updatedValues: Partial<Flashcard>
): void {
  if (!userId || !cardId || typeof window === 'undefined') return;
  try {
    const cards = getOfflineFlashcards(userId);
    const index = cards.findIndex((c) => c.id === cardId);
    if (index !== -1) {
      cards[index] = { ...cards[index], ...updatedValues };
      saveOfflineFlashcards(userId, cards);
    }
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao atualizar card offline no cache local:', err);
  }
}

/**
 * Enfileira uma revisão feita offline para sincronização futura caso necessário
 */
export function queuePendingReview(userId: string, review: PendingCardReview): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const key = `${PENDING_SYNC_PREFIX}${userId}`;
    const raw = localStorage.getItem(key);
    const list: PendingCardReview[] = raw ? JSON.parse(raw) : [];
    // Substitui se já houver registro do mesmo card ou adiciona novo
    const filtered = list.filter((r) => r.id !== review.id);
    filtered.push(review);
    localStorage.setItem(key, JSON.stringify(filtered));
  } catch (err) {
    console.warn('[OfflineStorage] Erro ao enfileirar revisão offline:', err);
  }
}

/**
 * Obtém todas as revisões pendentes de sincronização
 */
export function getPendingReviews(userId: string): PendingCardReview[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const key = `${PENDING_SYNC_PREFIX}${userId}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Limpa a fila de revisões sincronizadas
 */
export function clearPendingReviews(userId: string): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${PENDING_SYNC_PREFIX}${userId}`);
  } catch {
    // ignore
  }
}

/**
 * Hook para monitorar estado de conectividade online/offline e sincronização
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      console.log('[Network] Conexão restabelecida.');
      setIsOnline(true);
      setJustReconnected(true);
      const timer = setTimeout(() => setJustReconnected(false), 5000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      console.warn('[Network] Conexão com a internet perdida. Modo Offline ativo.');
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, isOffline: !isOnline, justReconnected };
}
