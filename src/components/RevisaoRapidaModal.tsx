import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Sparkles,
  Download,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Bot,
  BookOpen,
  FileText,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { Prova, Material, RevisaoRapidaConteudo, Flashcard, Disciplina } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { jsPDF } from 'jspdf';

interface RevisaoRapidaModalProps {
  prova: Prova;
  disciplina: Disciplina;
  materiais: Material[];
  cardsVencidos?: Flashcard[];
  onClose: () => void;
  onNavigateToTutor?: (topico: string) => void;
}

export const RevisaoRapidaModal: React.FC<RevisaoRapidaModalProps> = ({
  prova,
  disciplina,
  materiais,
  cardsVencidos = [],
  onClose,
  onNavigateToTutor,
}) => {
  const { stats, adicionarXpEstudo } = useAuth();

  // Etapas: 'config' | 'carregando' | 'resumo' | 'pontos_pegadinhas' | 'questoes' | 'flashcards' | 'fim'
  const [etapa, setEtapa] = useState<
    'config' | 'carregando' | 'resumo' | 'pontos_pegadinhas' | 'questoes' | 'flashcards' | 'fim'
  >('config');

  const [tempoMinutos, setTempoMinutos] = useState<number>(20); // 10, 20 ou 30
  const [conteudo, setConteudo] = useState<RevisaoRapidaConteudo | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Questões relâmpago (1 por tela com resposta imediata)
  const [questaoIdx, setQuestaoIdx] = useState(0);
  const [respostasQuestoes, setRespostasQuestoes] = useState<Record<string, string>>({});
  const [respostasReveladas, setRespostasReveladas] = useState<Record<string, boolean>>({});

  // Flashcards vencidos
  const [cardIdx, setCardIdx] = useState(0);
  const [cardVirado, setCardVirado] = useState(false);

  // Pontos fracos apurados na sessão
  const [topicosFracosSessao, setTopicosFracosSessao] = useState<string[]>([]);

  // 1. Iniciar Revisão Rápida e chamar API
  const handleIniciar = async () => {
    setEtapa('carregando');
    setErro(null);

    try {
      const res = await fetch('/api/provas/revisao-rapida', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provaTitulo: prova.titulo,
          disciplinaNome: disciplina.nome,
          tempoMinutos,
          materiaisContexto: materiais.map((m) => ({
            titulo: m.titulo,
            resumo: m.resumo || [],
            conceitos: m.conceitos || [],
            textoExtraido: m.textoExtraido,
          })),
          topicosComErro: stats?.topicosComErro || [],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Falha ao estruturar revisão de véspera de prova.');
      }

      const data: RevisaoRapidaConteudo = await res.json();
      setConteudo(data);
      setQuestaoIdx(0);
      setRespostasQuestoes({});
      setRespostasReveladas({});
      setCardIdx(0);
      setCardVirado(false);
      setTopicosFracosSessao([]);
      setEtapa('resumo');
    } catch (err: any) {
      console.error('Erro na revisão rápida:', err);
      setErro(err?.message || 'Erro ao comunicar com a IA.');
      setEtapa('config');
    }
  };

  // 2. Baixar Resumão em PDF formatado para celular (Item 7.6.5)
  const handleBaixarPdf = () => {
    if (!conteudo) return;

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text(`Revisão Rápida de Véspera: ${prova.titulo}`, 14, 20);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Disciplina: ${disciplina.nome} | Duração: ${tempoMinutos} min`, 14, 27);
      doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 32);

      let y = 42;

      // Resumão de conceitos-chave
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('1. CONCEITOS-CHAVE & DEFINIÇÕES:', 14, y);
      y += 8;

      doc.setFontSize(10);
      conteudo.resumaoConceitos.forEach((item) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`• ${item.titulo} (${item.topico}):`, 14, y);
        y += 5;

        doc.setFont('helvetica', 'normal');
        const splitText = doc.splitTextToSize(item.conteudo, 180);
        doc.text(splitText, 14, y);
        y += splitText.length * 5 + 3;

        if (item.formulasEDefinicoes && item.formulasEDefinicoes.length > 0) {
          doc.setFont('helvetica', 'italic');
          item.formulasEDefinicoes.forEach((form) => {
            doc.text(`  Regra/Fórmula: ${form}`, 14, y);
            y += 5;
          });
          y += 2;
        }
      });

      // Pontos que mais caem e pegadinhas
      if (y > 250) {
        doc.addPage();
        y = 20;
      }
      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('2. PONTOS QUE MAIS CAEM & PEGADINHAS CLÁSSICAS:', 14, y);
      y += 8;

      doc.setFontSize(10);
      conteudo.pontosQueMaisCaem.forEach((ponto) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`• O que cai: ${ponto.ponto} [p. ${ponto.paginaOrigem || 1}]`, 14, y);
        y += 5;

        doc.setFont('helvetica', 'normal');
        doc.text(`  Cuidado: ${ponto.pegadinha}`, 14, y);
        y += 7;
      });

      doc.save(`Revisao_Rapida_${disciplina.nome.replace(/\s+/g, '_')}_${prova.titulo.replace(/\s+/g, '_')}.pdf`);
    } catch (pdfErr) {
      console.warn('Erro ao gerar PDF:', pdfErr);
      alert('Não foi possível gerar o arquivo PDF no momento.');
    }
  };

  // Resposta da questão relâmpago
  const handleResponderQuestao = (questaoId: string, alt: string) => {
    setRespostasQuestoes((prev) => ({ ...prev, [questaoId]: alt }));
    setRespostasReveladas((prev) => ({ ...prev, [questaoId]: true }));

    const q = conteudo?.questoesRelampago.find((item) => item.id === questaoId);
    if (q) {
      const letraCorreta = q.respostaCorreta.trim().charAt(0).toUpperCase();
      const letraAluno = alt.trim().charAt(0).toUpperCase();
      if (letraAluno !== letraCorreta) {
        setTopicosFracosSessao((prev) => Array.from(new Set([...prev, q.topico])));
      }
    }
  };

  const handleConcluirSessao = () => {
    if (adicionarXpEstudo) {
      adicionarXpEstudo(40, `Revisão Rápida para ${prova.titulo}`);
    }
    setEtapa('fim');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col justify-between">
        {/* =====================================================================
            ETAPA 1: CONFIGURAÇÃO DE DURAÇÃO
        ===================================================================== */}
        {etapa === 'config' && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Zap className="w-5 h-5 fill-amber-500" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    Revisão Rápida de Véspera
                  </h3>
                  <p className="text-xs text-slate-400">
                    {prova.titulo} • {disciplina.nome}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {erro && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Um modo focado de 15 a 20 minutos ideal para a véspera da prova com:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 dark:text-slate-300 font-medium">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-purple-600 font-bold">1.</span>
                  <span>Resumão de conceitos e fórmulas com PDF para celular</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-purple-600 font-bold">2.</span>
                  <span>Pontos que mais caem e pegadinhas da banca</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-purple-600 font-bold">3.</span>
                  <span>10 questões relâmpago de resposta imediata</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-purple-600 font-bold">4.</span>
                  <span>Flashcards pendentes da matéria</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Escolha a duração desejada:
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[10, 20, 30].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => setTempoMinutos(mins)}
                      className={`p-3 rounded-2xl font-black text-xs transition-all cursor-pointer border ${
                        tempoMinutos === mins
                          ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mins} minutos
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
              <button
                onClick={handleIniciar}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Iniciar Revisão Rápida</span>
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            CARREGANDO CONTEÚDO
        ===================================================================== */}
        {etapa === 'carregando' && (
          <div className="p-12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center mx-auto animate-pulse">
              <Zap className="w-7 h-7 fill-amber-500" />
            </div>
            <h3 className="font-black text-base text-slate-900 dark:text-white">
              Sintetizando conceitos de véspera...
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              O Gemini está cruzando os materiais da prova com seus tópicos de dificuldade para criar o resumão definitivo e as pegadinhas mais comuns.
            </p>
          </div>
        )}

        {/* =====================================================================
            ETAPA 2: RESUMÃO DE UMA PÁGINA COM PDF PARA CELULAR (Item 7.6.3a)
        ===================================================================== */}
        {etapa === 'resumo' && conteudo && (
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase">
                  Passo 1 de 4
                </span>
                <h3 className="font-black text-base text-slate-900 dark:text-white">
                  Resumão de Conceitos & Fórmulas
                </h3>
              </div>

              <button
                onClick={handleBaixarPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/80 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                title="Baixar em PDF formatado para leitura no celular"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar PDF (Celular)</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {conteudo.resumaoConceitos.map((conc, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {conc.titulo}
                    </h4>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                      {conc.topico}
                    </span>
                  </div>

                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {conc.conteudo}
                  </p>

                  {conc.formulasEDefinicoes && conc.formulasEDefinicoes.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 space-y-1 font-mono text-[11px] text-purple-700 dark:text-purple-300">
                      {conc.formulasEDefinicoes.map((f, fIdx) => (
                        <div key={fIdx}>📌 {f}</div>
                      ))}
                    </div>
                  )}

                  {conc.paginaOrigem && (
                    <span className="text-[10px] text-slate-400 block text-right">
                      Fonte: p. {conc.paginaOrigem}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Você pode baixar o PDF e revisar no ônibus ou no intervalo.
              </span>
              <button
                onClick={() => setEtapa('pontos_pegadinhas')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
              >
                <span>Ver pegadinhas da prova</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            ETAPA 3: PONTOS QUE MAIS CAEM & PEGADINHAS COMUNS (Item 7.6.3b)
        ===================================================================== */}
        {etapa === 'pontos_pegadinhas' && conteudo && (
          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase">
                  Passo 2 de 4
                </span>
                <h3 className="font-black text-base text-slate-900 dark:text-white">
                  Pontos que Mais Caem & Pegadinhas
                </h3>
              </div>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {conteudo.pontosQueMaisCaem.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>{item.ponto}</span>
                    </span>
                    {item.paginaOrigem && (
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        p. {item.paginaOrigem}
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300 space-y-1">
                    <div className="font-black flex items-center gap-1 text-[11px] uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Pegadinha típica de prova:</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {item.pegadinha}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                onClick={() => setEtapa('resumo')}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 cursor-pointer"
              >
                Voltar
              </button>
              <button
                onClick={() => setEtapa('questoes')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
              >
                <span>10 Questões Relâmpago</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* =====================================================================
            ETAPA 4: 10 QUESTÕES RELÂMPAGO (1 por tela, resposta imediata)
        ===================================================================== */}
        {etapa === 'questoes' && conteudo && (
          <div className="p-6 sm:p-7 space-y-5">
            {(() => {
              const q = conteudo.questoesRelampago[questaoIdx];
              if (!q) return null;
              const respondida = Boolean(respostasReveladas[q.id]);
              const respAluno = respostasQuestoes[q.id];
              const letraCorreta = q.respostaCorreta.trim().charAt(0).toUpperCase();

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase">
                        Questão {questaoIdx + 1} de {conteudo.questoesRelampago.length}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        {q.topico}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                    {q.enunciado}
                  </p>

                  <div className="space-y-2">
                    {q.alternativas.map((alt, aIdx) => {
                      const letraAlt = alt.trim().charAt(0).toUpperCase();
                      const ehCorreta = letraAlt === letraCorreta;
                      const ehAluno = respAluno === alt;

                      let estilo = 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300';
                      if (respondida) {
                        if (ehCorreta) {
                          estilo = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-100 font-bold';
                        } else if (ehAluno) {
                          estilo = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-100';
                        }
                      }

                      return (
                        <div
                          key={aIdx}
                          onClick={() => !respondida && handleResponderQuestao(q.id, alt)}
                          className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium transition-all ${
                            !respondida ? 'cursor-pointer hover:border-purple-400' : ''
                          } ${estilo}`}
                        >
                          {alt}
                        </div>
                      );
                    })}
                  </div>

                  {respondida && (
                    <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 text-xs space-y-1 animate-in fade-in">
                      <span className="font-bold text-purple-700 dark:text-purple-300">
                        {respAluno.trim().charAt(0).toUpperCase() === letraCorreta
                          ? '✅ Resposta Certa!'
                          : '❌ Atenção para a pegadinha:'}
                      </span>
                      <p className="text-slate-600 dark:text-slate-300">
                        {q.explicacao}
                      </p>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      disabled={questaoIdx === 0}
                      onClick={() => setQuestaoIdx((prev) => prev - 1)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      Anterior
                    </button>

                    {questaoIdx + 1 < conteudo.questoesRelampago.length ? (
                      <button
                        disabled={!respondida}
                        onClick={() => setQuestaoIdx((prev) => prev + 1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        <span>Próxima questão</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        disabled={!respondida}
                        onClick={() => {
                          if (cardsVencidos.length > 0) setEtapa('flashcards');
                          else handleConcluirSessao();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        <span>{cardsVencidos.length > 0 ? 'Revisar Flashcards' : 'Concluir Revisão'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* =====================================================================
            ETAPA 5: FLASHCARDS VENCIDOS (Item 7.6.3d)
        ===================================================================== */}
        {etapa === 'flashcards' && cardsVencidos.length > 0 && (
          <div className="p-6 sm:p-7 space-y-5">
            {(() => {
              const card = cardsVencidos[cardIdx];
              if (!card) return null;

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase">
                      Flashcard {cardIdx + 1} de {cardsVencidos.length}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {card.topico}
                    </span>
                  </div>

                  <div
                    onClick={() => setCardVirado((prev) => !prev)}
                    className="min-h-[220px] p-6 rounded-3xl bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-purple-300 dark:border-purple-800 flex flex-col justify-between cursor-pointer text-center select-none shadow-xs"
                  >
                    <span className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">
                      {cardVirado ? 'Resposta / Explicação' : 'Pergunta (Clique no cartão para virar)'}
                    </span>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white my-auto">
                      {cardVirado ? card.resposta : card.pergunta}
                    </p>
                    <span className="text-[10px] text-slate-400">
                      Toque para {cardVirado ? 'ver pergunta' : 'virar e ver resposta'}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      disabled={cardIdx === 0}
                      onClick={() => {
                        setCardIdx((prev) => prev - 1);
                        setCardVirado(false);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      Anterior
                    </button>

                    {cardIdx + 1 < cardsVencidos.length ? (
                      <button
                        onClick={() => {
                          setCardIdx((prev) => prev + 1);
                          setCardVirado(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs cursor-pointer"
                      >
                        <span>Próximo card</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={handleConcluirSessao}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Finalizar sessão</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* =====================================================================
            ETAPA 6: TELA FINAL (O que ainda está fraco + Revisar com o Tutor)
        ===================================================================== */}
        {etapa === 'fim' && (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Revisão Rápida Concluída!
              </h3>
              <p className="text-xs text-slate-400">
                Você reforçou os pontos mais críticos da prova "{prova.titulo}".
              </p>
            </div>

            {/* O que ainda está fraco */}
            {topicosFracosSessao.length > 0 ? (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-left space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  <span>Tópicos que ainda precisam de reforço:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {topicosFracosSessao.map((top, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200 font-semibold text-xs"
                    >
                      {top}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                Excelente retenção! Você acertou todas as questões relâmpago.
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {topicosFracosSessao.length > 0 && onNavigateToTutor && (
                <button
                  onClick={() => {
                    onClose();
                    onNavigateToTutor(topicosFracosSessao[0]);
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>Revisar com o Tutor</span>
                </button>
              )}

              <button
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Voltar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
