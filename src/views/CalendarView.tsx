import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  BookOpen,
  ArrowRight,
  Filter,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  List,
  Sparkles,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Prova, Disciplina } from '../types';
import { ExportGoogleCalendarModal } from '../components/ExportGoogleCalendarModal';

interface CalendarViewProps {
  onSelectDisciplinaById?: (disciplinaId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ onSelectDisciplinaById }) => {
  const { user } = useAuth();
  const [provas, setProvas] = useState<Prova[]>([]);
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [filtroDisciplina, setFiltroDisciplina] = useState<string>('todas');
  const [modoVisualizacao, setModoVisualizacao] = useState<'grade' | 'lista'>('grade');
  const [loading, setLoading] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);

  // Mês e Ano atual para a navegação do calendário mensal
  const [dataNavegacao, setDataNavegacao] = useState<Date>(() => new Date());
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null);

  useEffect(() => {
    const carregarProvas = async () => {
      if (!user) return;
      setLoading(true);
      const uid = user.uid;

      try {
        const discSnap = await getDocs(collection(db, 'users', uid, 'disciplinas'));
        const discList: Disciplina[] = discSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Disciplina, 'id'>),
        }));
        setDisciplinas(discList);

        const todasProvas: Prova[] = [];
        for (const disc of discList) {
          const provasSnap = await getDocs(
            collection(db, 'users', uid, 'disciplinas', disc.id, 'provas')
          );
          provasSnap.docs.forEach((p) => {
            todasProvas.push({
              id: p.id,
              disciplinaId: disc.id,
              disciplinaNome: disc.nome,
              disciplinaCor: disc.cor,
              ...(p.data() as Omit<Prova, 'id' | 'disciplinaId'>),
            });
          });
        }

        todasProvas.sort((a, b) => (a.data > b.data ? 1 : -1));
        setProvas(todasProvas);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      } finally {
        setLoading(false);
      }
    };

    carregarProvas();
  }, [user]);

  const provasFiltradas = useMemo(() => {
    return filtroDisciplina === 'todas'
      ? provas
      : provas.filter((p) => p.disciplinaId === filtroDisciplina);
  }, [provas, filtroDisciplina]);

  // Mapa de provas indexadas por data (YYYY-MM-DD)
  const provasPorData = useMemo(() => {
    const mapa: { [dataIso: string]: Prova[] } = {};
    for (const prova of provasFiltradas) {
      if (!mapa[prova.data]) mapa[prova.data] = [];
      mapa[prova.data].push(prova);
    }
    return mapa;
  }, [provasFiltradas]);

  const calcularDiasRestantes = (dataIso: string) => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const dataAlvo = new Date(dataIso + 'T00:00:00');
    return Math.ceil((dataAlvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
  };

  // Funções de navegação do calendário mensal
  const anoAtual = dataNavegacao.getFullYear();
  const mesAtual = dataNavegacao.getMonth();

  const handleMesAnterior = () => {
    setDataNavegacao(new Date(anoAtual, mesAtual - 1, 1));
  };

  const handleProximoMes = () => {
    setDataNavegacao(new Date(anoAtual, mesAtual + 1, 1));
  };

  const handleIrParaHoje = () => {
    setDataNavegacao(new Date());
  };

  // Cálculo da grade do mês
  const diasDaGrade = useMemo(() => {
    const primeiroDiaMes = new Date(anoAtual, mesAtual, 1);
    const ultimoDiaMes = new Date(anoAtual, mesAtual + 1, 0);
    const diaDaSemanaInicial = primeiroDiaMes.getDay(); // 0 (Dom) a 6 (Sáb)
    const totalDiasNoMes = ultimoDiaMes.getDate();

    const dias: {
      dataIso: string;
      diaNumero: number;
      isMesAtual: boolean;
      isHoje: boolean;
    }[] = [];

    const hojeIso = new Date().toISOString().split('T')[0];

    // Dias do mês anterior para preencher a primeira linha
    const ultimoDiaMesAnterior = new Date(anoAtual, mesAtual, 0).getDate();
    for (let i = diaDaSemanaInicial - 1; i >= 0; i--) {
      const diaNum = ultimoDiaMesAnterior - i;
      const data = new Date(anoAtual, mesAtual - 1, diaNum);
      const dataIso = data.toISOString().split('T')[0];
      dias.push({
        dataIso,
        diaNumero: diaNum,
        isMesAtual: false,
        isHoje: dataIso === hojeIso,
      });
    }

    // Dias do mês atual
    for (let i = 1; i <= totalDiasNoMes; i++) {
      const data = new Date(anoAtual, mesAtual, i);
      const yyyy = data.getFullYear();
      const mm = String(data.getMonth() + 1).padStart(2, '0');
      const dd = String(i).padStart(2, '0');
      const dataIso = `${yyyy}-${mm}-${dd}`;
      dias.push({
        dataIso,
        diaNumero: i,
        isMesAtual: true,
        isHoje: dataIso === hojeIso,
      });
    }

    // Dias do próximo mês para completar 35 ou 42 células
    const celulasTotais = dias.length > 35 ? 42 : 35;
    const diasRestantes = celulasTotais - dias.length;
    for (let i = 1; i <= diasRestantes; i++) {
      const data = new Date(anoAtual, mesAtual + 1, i);
      const dataIso = data.toISOString().split('T')[0];
      dias.push({
        dataIso,
        diaNumero: i,
        isMesAtual: false,
        isHoje: dataIso === hojeIso,
      });
    }

    return dias;
  }, [anoAtual, mesAtual]);

  const nomeMesAno = dataNavegacao.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

  const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const provasDoDiaSelecionado = diaSelecionado ? provasPorData[diaSelecionado] || [] : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* Header com título e ações */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs uppercase tracking-wider">
            <CalendarIcon className="w-4 h-4" />
            <span>Calendário Acadêmico Geral</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Calendário de Provas & Avaliações
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Acompanhe o cronograma de todas as suas disciplinas com datas identificadas pelas cores de cada matéria.
          </p>
        </div>

        {/* Filtros e Modo de Visualização */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Seletor de visualização (Grade Mensal vs Lista) */}
          <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setModoVisualizacao('grade')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                modoVisualizacao === 'grade'
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Grade Mensal</span>
            </button>
            <button
              onClick={() => setModoVisualizacao('lista')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                modoVisualizacao === 'lista'
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Lista ({provasFiltradas.length})</span>
            </button>
          </div>

          {disciplinas.length > 0 && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filtroDisciplina}
                onChange={(e) => setFiltroDisciplina(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="todas">Todas as disciplinas ({provas.length})</option>
                {disciplinas.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {provas.length > 0 && (
            <button
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Exportar p/ Google Calendar</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-96 rounded-3xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />
        </div>
      ) : modoVisualizacao === 'grade' ? (
        /* ========================================================================= */
        /* MODO GRADE MENSAL (Calendário com cores de cada disciplina) */
        /* ========================================================================= */
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
            {/* Controles de Navegação de Mês */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white capitalize">
                  {nomeMesAno}
                </h2>
                <button
                  onClick={handleIrParaHoje}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-colors cursor-pointer"
                >
                  Mês Atual
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleMesAnterior}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Mês anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleProximoMes}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Próximo mês"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Legenda de Cores das Disciplinas */}
            {disciplinas.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Legenda:
                </span>
                {disciplinas.map((d) => (
                  <div key={d.id} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: d.cor || '#7c3aed' }}
                    />
                    <span className="font-medium truncate max-w-[140px]">{d.nome}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Grade de Dias da Semana */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider py-2">
              {DIAS_SEMANA.map((dia) => (
                <div key={dia} className="py-1">
                  {dia}
                </div>
              ))}
            </div>

            {/* Grade de Células de Dias */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {diasDaGrade.map((diaItem) => {
                const provasNesteDia = provasPorData[diaItem.dataIso] || [];
                const isSelected = diaSelecionado === diaItem.dataIso;

                return (
                  <div
                    key={diaItem.dataIso}
                    onClick={() => {
                      if (provasNesteDia.length > 0) {
                        setDiaSelecionado(isSelected ? null : diaItem.dataIso);
                      }
                    }}
                    className={`min-h-[90px] sm:min-h-[115px] p-1.5 sm:p-2 rounded-2xl border transition-all flex flex-col justify-between ${
                      diaItem.isMesAtual
                        ? 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800'
                        : 'bg-transparent border-slate-100 dark:border-slate-900 opacity-40'
                    } ${
                      diaItem.isHoje
                        ? 'ring-2 ring-purple-500 ring-offset-1 dark:ring-offset-slate-900 bg-purple-50/30 dark:bg-purple-950/20'
                        : ''
                    } ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/40 shadow-sm'
                        : ''
                    } ${
                      provasNesteDia.length > 0
                        ? 'cursor-pointer hover:border-purple-300 dark:hover:border-purple-700'
                        : ''
                    }`}
                  >
                    {/* Número do dia */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs sm:text-sm font-bold ${
                          diaItem.isHoje
                            ? 'w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs shadow-xs'
                            : diaItem.isMesAtual
                            ? 'text-slate-800 dark:text-slate-200'
                            : 'text-slate-400'
                        }`}
                      >
                        {diaItem.diaNumero}
                      </span>

                      {provasNesteDia.length > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 sm:hidden">
                          {provasNesteDia.length}
                        </span>
                      )}
                    </div>

                    {/* Provas do dia na cor da disciplina */}
                    <div className="space-y-1 mt-1 overflow-hidden">
                      {provasNesteDia.slice(0, 3).map((prova) => (
                        <div
                          key={prova.id}
                          className="px-1.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold text-white truncate shadow-xs flex items-center gap-1 transition-transform hover:scale-[1.02]"
                          style={{ backgroundColor: prova.disciplinaCor || '#7c3aed' }}
                          title={`${prova.disciplinaNome}: ${prova.titulo}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                          <span className="truncate">{prova.titulo}</span>
                        </div>
                      ))}

                      {provasNesteDia.length > 3 && (
                        <span className="text-[10px] font-bold text-slate-500 block text-right pr-1">
                          +{provasNesteDia.length - 3} mais
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Painel do Dia Selecionado */}
          {diaSelecionado && provasDoDiaSelecionado.length > 0 && (
            <div className="p-6 rounded-3xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 shadow-md space-y-4 animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                    {new Date(diaSelecionado + 'T00:00:00').getDate()}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                      Provas em {new Date(diaSelecionado + 'T00:00:00').toLocaleDateString('pt-BR', { dateStyle: 'full' })}
                    </h3>
                    <span className="text-xs text-purple-700 dark:text-purple-300">
                      {provasDoDiaSelecionado.length} {provasDoDiaSelecionado.length === 1 ? 'avaliação agendada' : 'avaliações agendadas'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setDiaSelecionado(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Fechar detalhes
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {provasDoDiaSelecionado.map((p) => {
                  const dias = calcularDiasRestantes(p.data);
                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900 shadow-xs space-y-2 relative overflow-hidden"
                    >
                      <div
                        className="absolute top-0 left-0 bottom-0 w-2"
                        style={{ backgroundColor: p.disciplinaCor || '#7c3aed' }}
                      />
                      <div className="pl-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                            {p.disciplinaNome}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                            {dias === 0 ? 'Hoje!' : dias === 1 ? 'Amanhã!' : dias < 0 ? 'Passou' : `Em ${dias} dias`}
                          </span>
                        </div>
                        <h4 className="font-black text-slate-900 dark:text-white text-base">
                          {p.titulo}
                        </h4>
                        {p.topicos && p.topicos.length > 0 && (
                          <p className="text-xs text-slate-500">
                            Tópicos: {p.topicos.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ========================================================================= */
        /* MODO LISTA CRONOLÓGICA */
        /* ========================================================================= */
        <div className="space-y-4">
          {provasFiltradas.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
                <CalendarIcon className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Nenhuma prova encontrada
                </h3>
                <p className="text-xs text-slate-500">
                  Para adicionar provas, abra a disciplina desejada no painel e vá na aba "Provas".
                </p>
              </div>
            </div>
          ) : (
            provasFiltradas.map((prova) => {
              const dias = calcularDiasRestantes(prova.data);
              const urgente = dias <= 3 && dias >= 0;
              const passou = dias < 0;

              return (
                <div
                  key={prova.id}
                  className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center text-white font-bold shrink-0 shadow-xs"
                      style={{ backgroundColor: prova.disciplinaCor || '#7c3aed' }}
                    >
                      <span className="text-[10px] uppercase font-semibold opacity-80 leading-none">
                        {new Date(prova.data + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                      </span>
                      <span className="text-lg leading-tight">
                        {new Date(prova.data + 'T00:00:00').getDate()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {prova.disciplinaNome}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        {prova.titulo}
                      </h3>
                      {prova.topicos && prova.topicos.length > 0 && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Foco: {prova.topicos.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    {passou ? (
                      <span className="px-3 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold">
                        Avaliação Realizada
                      </span>
                    ) : urgente ? (
                      <span className="px-3.5 py-1.5 rounded-xl text-xs bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1.5 animate-pulse">
                        <Clock className="w-4 h-4" />
                        <span>{dias === 0 ? 'Prova Hoje!' : dias === 1 ? 'Prova Amanhã!' : `Faltam ${dias} dias`}</span>
                      </span>
                    ) : (
                      <span className="px-3.5 py-1.5 rounded-xl text-xs bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                        Faltam {dias} dias
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal de exportação para Google Calendar */}
      {showExportModal && (
        <ExportGoogleCalendarModal
          provas={provasFiltradas}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
};
