/**
 * Serviço para integração com a API do Google Calendar v3
 */

export interface GoogleCalendarEventPayload {
  summary: string;
  description: string;
  start: {
    date?: string; // YYYY-MM-DD para evento de dia inteiro
    dateTime?: string; // ISO String para evento com horário
  };
  end: {
    date?: string;
    dateTime?: string;
  };
}

export async function exportarProvaParaGoogleCalendar(
  accessToken: string,
  prova: {
    titulo: string;
    data: string; // YYYY-MM-DD
    disciplinaNome?: string;
    professor?: string;
    topicos?: string[];
  }
): Promise<any> {
  // Configura evento de dia inteiro
  const descricao = [
    `📚 Disciplina: ${prova.disciplinaNome || 'Geral'}`,
    prova.professor ? `👨‍🏫 Professor(a): ${prova.professor}` : null,
    prova.topicos && prova.topicos.length > 0 ? `🎯 Tópicos cobrados: ${prova.topicos.join(', ')}` : null,
    '\nCadastrado e exportado pelo Estuda.ai - Assistente Universitário com IA 🎓',
  ]
    .filter(Boolean)
    .join('\n');

  // Para evento de dia inteiro na Google Calendar API v3,
  // end.date é exclusivo (o dia seguinte):
  const dataInicio = prova.data;
  const d = new Date(prova.data + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  const dataFim = d.toISOString().split('T')[0];

  const payload: GoogleCalendarEventPayload = {
    summary: `[Prova] ${prova.disciplinaNome ? `${prova.disciplinaNome}: ` : ''}${prova.titulo}`,
    description: descricao,
    start: {
      date: dataInicio,
    },
    end: {
      date: dataFim,
    },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody?.error?.message || response.statusText;
    throw new Error(`Google Calendar API (${response.status}): ${message}`);
  }

  return response.json();
}
