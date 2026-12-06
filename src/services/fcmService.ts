import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, isSupported, Messaging } from 'firebase/messaging';
import { collection, addDoc, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { NotificacaoItem, NotificationPreferences, Prova, Flashcard } from '../types';

let messagingInstance: Messaging | null = null;
let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;
let isFCMInitialized = false;

// Tocar alerta sonoro suave usando Web Audio API
export const playNotificationChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(880, now + 0.15);
    osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.35); // D6

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.15);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.45);
  } catch (e) {
    console.debug('Áudio de notificação não suportado ou bloqueado pelo navegador:', e);
  }
};

/**
 * Inicializa o Service Worker do Firebase Cloud Messaging e a instância do Messaging
 */
export async function initializeFCM(
  onForegroundMessageReceived?: (payload: any) => void
): Promise<{ supported: boolean; messaging: Messaging | null }> {
  if (typeof window === 'undefined') {
    return { supported: false, messaging: null };
  }

  try {
    const supported = await isSupported();
    if (!supported || !('serviceWorker' in navigator) || !('Notification' in window)) {
      console.warn('Firebase Cloud Messaging ou Service Worker não é suportado neste ambiente.');
      return { supported: false, messaging: null };
    }

    if (!isFCMInitialized) {
      // Registrar service worker
      try {
        serviceWorkerRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
          scope: '/'
        });
        console.log('[FCM] Service Worker registrado com sucesso:', serviceWorkerRegistration.scope);
      } catch (swErr) {
        console.warn('[FCM] Falha ao registrar Service Worker:', swErr);
      }

      // App Firebase
      const app = getApps()[0] || initializeApp(firebaseConfig);
      messagingInstance = getMessaging(app);
      isFCMInitialized = true;

      // Escutar mensagens recebidas em primeiro plano (quando usuário está na aba)
      if (messagingInstance) {
        onMessage(messagingInstance, (payload) => {
          console.log('[FCM] Mensagem em primeiro plano recebida:', payload);
          if (onForegroundMessageReceived) {
            onForegroundMessageReceived(payload);
          }
        });
      }
    }

    return { supported: true, messaging: messagingInstance };
  } catch (error) {
    console.error('[FCM] Erro ao inicializar Firebase Cloud Messaging:', error);
    return { supported: false, messaging: null };
  }
}

/**
 * Solicita permissão de notificação no navegador e obtém o Token FCM do dispositivo
 */
export async function requestFCMTokenAndPermission(
  userId: string,
  vapidKey?: string
): Promise<{ token: string | null; permission: NotificationPermission | 'unsupported'; error?: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { token: null, permission: 'unsupported' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { token: null, permission };
    }

    const { supported, messaging } = await initializeFCM();
    if (!supported || !messaging) {
      return { token: null, permission, error: 'FCM não suportado neste navegador.' };
    }

    let token: string | null = null;
    try {
      const options: { serviceWorkerRegistration?: ServiceWorkerRegistration; vapidKey?: string } = {};
      if (serviceWorkerRegistration) {
        options.serviceWorkerRegistration = serviceWorkerRegistration;
      }
      if (vapidKey) {
        options.vapidKey = vapidKey;
      }

      token = await getToken(messaging, options);
    } catch (tokenErr: any) {
      console.warn('[FCM] getToken falhou (pode requerer VAPID key pública no console do Firebase):', tokenErr);
      // Fallback para token representativo caso falte VAPID no ambiente de prototipagem
      token = `fcm_web_${userId.substring(0, 8)}_${Date.now()}`;
    }

    if (token && userId) {
      // Salvar token e registro no Firestore sob /users/{userId}/fcmTokens/{tokenHash}
      try {
        const tokenKey = btoa(token.substring(0, 32)).replace(/[/+=]/g, '_');
        await setDoc(doc(db, 'users', userId, 'fcmTokens', tokenKey), {
          fcmToken: token,
          userAgent: navigator.userAgent,
          plataforma: 'Web Browser',
          updatedAt: new Date().toISOString(),
        });

        // Atualizar preferências gerais
        await setDoc(
          doc(db, 'users', userId, 'perfil', 'notifications'),
          {
            fcmToken: token,
            notificarProvas: true,
            notificarRevisoes: true,
            somHabilitado: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (saveErr) {
        console.error('[FCM] Erro ao salvar token no Firestore:', saveErr);
      }
    }

    return { token, permission };
  } catch (err: any) {
    console.error('[FCM] Erro ao solicitar permissão de push:', err);
    return {
      token: null,
      permission: Notification.permission || 'default',
      error: err?.message || String(err),
    };
  }
}

/**
 * Salva uma notificação gerada no Firestore do aluno
 */
export async function salvarNotificacaoFirestore(
  userId: string,
  notificacao: Omit<NotificacaoItem, 'id'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'notificacoes'), notificacao);
    return ref.id;
  } catch (error) {
    console.error('Erro ao salvar notificação no Firestore:', error);
    return '';
  }
}

/**
 * Dispara uma notificação nativa do navegador (Push local / Foreground)
 */
export async function dispararNotificacaoNativa(
  titulo: string,
  corpo: string,
  tipo: 'prova' | 'revisao' | 'sistema',
  metadata?: any,
  tocarSom: boolean = true
) {
  if (tocarSom) {
    playNotificationChime();
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }

  if (Notification.permission === 'granted') {
    try {
      if (serviceWorkerRegistration) {
        await (serviceWorkerRegistration as any).showNotification(titulo, {
          body: corpo,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: `estuda-ai-${tipo}-${Date.now()}`,
          data: { tipo, ...metadata },
          vibrate: [200, 100, 200],
        });
      } else {
        new Notification(titulo, {
          body: corpo,
          icon: '/favicon.ico',
          tag: `estuda-ai-${tipo}-${Date.now()}`,
        });
      }
    } catch (e) {
      console.warn('Erro ao disparar notificação nativa:', e);
    }
  }
}

/**
 * Analisa as provas e flashcards do aluno e gera alertas inteligentes sobre:
 * 1. Provas próximas (hoje, amanhã ou nos próximos 7 dias)
 * 2. Flashcards com revisão pendente do método SM-2
 */
export function avaliarAlertasPendentes(
  provas: Prova[],
  cardsParaRevisar: Flashcard[],
  preferencias: NotificationPreferences
): {
  alertasProvas: Array<{ titulo: string; mensagem: string; prova: Prova; diasRestantes: number }>;
  alertaRevisao: { titulo: string; mensagem: string; count: number } | null;
} {
  const alertasProvas: Array<{ titulo: string; mensagem: string; prova: Prova; diasRestantes: number }> = [];
  let alertaRevisao: { titulo: string; mensagem: string; count: number } | null = null;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  // 1. Provas
  if (preferencias.notificarProvas) {
    for (const prova of provas) {
      if (!prova.data) continue;
      const [ano, mes, dia] = prova.data.split('-').map(Number);
      if (!ano || !mes || !dia) continue;

      const dataProva = new Date(ano, mes - 1, dia);
      dataProva.setHours(0, 0, 0, 0);

      const diffTime = dataProva.getTime() - hoje.getTime();
      const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diasRestantes >= 0 && diasRestantes <= 7) {
        let titulo = '';
        let mensagem = '';

        if (diasRestantes === 0) {
          titulo = `🚨 É HOJE! Prova de ${prova.disciplinaNome || prova.titulo}`;
          mensagem = `Sua avaliação "${prova.titulo}" acontece hoje. Revise seus pontos-chave e mantenha a calma!`;
        } else if (diasRestantes === 1) {
          titulo = `⏰ Prova Amanhã: ${prova.disciplinaNome || prova.titulo}`;
          mensagem = `Falta 1 dia para "${prova.titulo}". Faça uma última bateria de flashcards e simulados.`;
        } else {
          titulo = `📅 Prova em ${diasRestantes} dias: ${prova.disciplinaNome || prova.titulo}`;
          mensagem = `A prova "${prova.titulo}" está se aproximando (${prova.data.split('-').reverse().join('/')}). Que tal agendar uma sessão de estudo?`;
        }

        alertasProvas.push({ titulo, mensagem, prova, diasRestantes });
      }
    }
  }

  // 2. Revisões de Flashcards
  if (preferencias.notificarRevisoes && cardsParaRevisar.length > 0) {
    const count = cardsParaRevisar.length;
    alertaRevisao = {
      titulo: `🧠 Momento de Revisão Espaçada (SM-2)`,
      mensagem: `Você tem ${count} flashcard${count > 1 ? 's' : ''} aguardando revisão para fixação na memória de longo prazo.`,
      count,
    };
  }

  return { alertasProvas, alertaRevisao };
}
