import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  BookOpen,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Plus,
  Trash2,
  Bookmark,
  FileText,
  HelpCircle,
  X,
  Send,
  AlertCircle,
  Lightbulb,
  GraduationCap,
  ArrowRight,
  Filter,
  CheckCircle2,
  Tag,
  Share2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  BASES_PESQUISA,
  BasePesquisaItem,
  SECOES_PESQUISA,
  SecaoPesquisa,
} from '../data/basesPesquisa';
import { MontarBuscaResponse, ReferenciaAcademica } from '../types';
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

export const PesquisaCientificaView: React.FC = () => {
  const { user } = useAuth();

  // Filtros gerais
  const [busca, setBusca] = useState('');
  const [secaoAtiva, setSecaoAtiva] = useState<string>('Todas');

  // Ferramenta 1: "Montar minha busca"
  const [temaBusca, setTemaBusca] = useState('');
  const [montandoBusca, setMontandoBusca] = useState(false);
  const [resultadoBusca, setResultadoBusca] = useState<MontarBuscaResponse | null>(null);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [copiadoTipo, setCopiadoTipo] = useState<string | null>(null);

  // Ferramenta 2: "Minhas referências"
  const [referencias, setReferencias] = useState<ReferenciaAcademica[]>([]);
  const [carregandoRefs, setCarregandoRefs] = useState(false);
  const [modalNovaRef, setModalNovaRef] = useState(false);
  const [formatandoComIa, setFormatandoComIa] = useState(false);

  // Formulário de Nova Referência
  const [novoTitulo, setNovoTitulo] = useState('');
  const [novosAutores, setNovosAutores] = useState('');
  const [novoAno, setNovoAno] = useState('');
  const [novoTipo, setNovoTipo] = useState<ReferenciaAcademica['tipo']>('Artigo');
  const [novaRevista, setNovaRevista] = useState('');
  const [novoUrl, setNovoUrl] = useState('');
  const [novoDoi, setNovoDoi] = useState('');
  const [novaCitacaoAbnt, setNovaCitacaoAbnt] = useState('');
  const [novoStatus, setNovoStatus] = useState<ReferenciaAcademica['statusLeitura']>('Para ler');
  const [novasAnotacoes, setNovasAnotacoes] = useState('');
  const [novasTags, setNovasTags] = useState('');
  const [salvandoRef, setSalvandoRef] = useState(false);

  // Modal "Link com problema?"
  const [modalAjudaItem, setModalAjudaItem] = useState<BasePesquisaItem | null>(null);
  const [motivoProblema, setMotivoProblema] = useState('Link quebrado ou fora do ar');
  const [detalhesProblema, setDetalhesProblema] = useState('');
  const [enviandoAjuda, setEnviandoAjuda] = useState(false);
  const [sucessoAjuda, setSucessoAjuda] = useState(false);

  // Carregar referências do aluno
  useEffect(() => {
    if (!user) return;
    const carregarReferencias = async () => {
      try {
        setCarregandoRefs(true);
        const snap = await getDocs(collection(db, 'users', user.uid, 'referencias'));
        const lista: ReferenciaAcademica[] = [];
        snap.forEach((d) => {
          lista.push({ id: d.id, ...(d.data() as Omit<ReferenciaAcademica, 'id'>) });
        });
        setReferencias(lista);
      } catch (err) {
        console.warn('Erro ao carregar referências do Firestore:', err);
        // Fallback localStorage
        try {
          const local = localStorage.getItem(`estuda_referencias_${user.uid}`);
          if (local) setReferencias(JSON.parse(local));
        } catch {
          // ignore
        }
      } finally {
        setCarregandoRefs(false);
      }
    };
    carregarReferencias();
  }, [user]);

  // Salvar no localStorage de backup
  const persistirLocalStorage = (lista: ReferenciaAcademica[]) => {
    if (!user) return;
    try {
      localStorage.setItem(`estuda_referencias_${user.uid}`, JSON.stringify(lista));
    } catch {
      // ignore
    }
  };

  // 1. Ação: Montar Busca com Gemini
  const handleMontarBusca = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!temaBusca.trim()) return;

    setMontandoBusca(true);
    setErroBusca(null);

    try {
      const res = await fetch('/api/pesquisa/montar-busca', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tema: temaBusca.trim() }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Não foi possível gerar a estratégia de busca.');
      }

      const data: MontarBuscaResponse = await res.json();
      setResultadoBusca(data);
    } catch (err: any) {
      console.error('Erro ao montar busca:', err);
      setErroBusca(err?.message || 'Erro ao consultar IA. Tente novamente.');
    } finally {
      setMontandoBusca(false);
    }
  };

  const handleCopiarTexto = (texto: string, chave: string) => {
    navigator.clipboard.writeText(texto);
    setCopiadoTipo(chave);
    setTimeout(() => {
      setCopiadoTipo(null);
    }, 2000);
  };

  // 2. Ação: Formatar ABNT com IA
  const handleGerarAbntComIa = async () => {
    if (!novoTitulo.trim()) {
      alert('Digite ao menos o título do artigo ou trabalho para a IA formatar a referência.');
      return;
    }

    setFormatandoComIa(true);
    try {
      const res = await fetch('/api/pesquisa/formatar-abnt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: novoTitulo,
          autores: novosAutores,
          ano: novoAno,
          tipo: novoTipo,
          revistaOuEvento: novaRevista,
          url: novoUrl,
          doi: novoDoi,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.citacaoAbnt) {
          setNovaCitacaoAbnt(data.citacaoAbnt);
        }
      }
    } catch (err) {
      console.warn('Erro ao gerar ABNT automática:', err);
    } finally {
      setFormatandoComIa(false);
    }
  };

  // 3. Ação: Salvar Referência
  const handleSalvarReferencia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !novoTitulo.trim()) return;

    setSalvandoRef(true);
    try {
      const tagsArray = novasTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      let citacaoFinal = novaCitacaoAbnt.trim();
      if (!citacaoFinal) {
        // Formatação simples de fallback se não preencheu
        const autorParte = novosAutores ? `${novosAutores.toUpperCase()}. ` : '';
        const anoParte = novoAno ? ` ${novoAno}.` : '';
        citacaoFinal = `${autorParte}${novoTitulo}.${anoParte}`;
      }

      const docData = {
        titulo: novoTitulo.trim(),
        autores: novosAutores.trim(),
        ano: novoAno.trim(),
        tipo: novoTipo,
        revistaOuEvento: novaRevista.trim(),
        url: novoUrl.trim(),
        doi: novoDoi.trim(),
        citacaoAbnt: citacaoFinal,
        statusLeitura: novoStatus,
        anotacoes: novasAnotacoes.trim(),
        tags: tagsArray,
        criadoEm: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'users', user.uid, 'referencias'), docData);

      const novaItem: ReferenciaAcademica = {
        id: docRef.id,
        ...docData,
      };

      const atualizadas = [novaItem, ...referencias];
      setReferencias(atualizadas);
      persistirLocalStorage(atualizadas);

      // Limpar formulário
      setNovoTitulo('');
      setNovosAutores('');
      setNovoAno('');
      setNovaRevista('');
      setNovoUrl('');
      setNovoDoi('');
      setNovaCitacaoAbnt('');
      setNovasAnotacoes('');
      setNovasTags('');
      setModalNovaRef(false);
    } catch (err) {
      console.error('Erro ao salvar referência:', err);
      // Fallback local
      const novaItem: ReferenciaAcademica = {
        id: 'local_' + Date.now(),
        titulo: novoTitulo.trim(),
        autores: novosAutores.trim(),
        ano: novoAno.trim(),
        tipo: novoTipo,
        revistaOuEvento: novaRevista.trim(),
        url: novoUrl.trim(),
        doi: novoDoi.trim(),
        citacaoAbnt: novaCitacaoAbnt || novoTitulo,
        statusLeitura: novoStatus,
        anotacoes: novasAnotacoes.trim(),
        tags: novasTags.split(',').map((t) => t.trim()).filter(Boolean),
        criadoEm: new Date().toISOString(),
      };
      const atualizadas = [novaItem, ...referencias];
      setReferencias(atualizadas);
      persistirLocalStorage(atualizadas);
      setModalNovaRef(false);
    } finally {
      setSalvandoRef(false);
    }
  };

  const handleExcluirReferencia = async (id: string) => {
    if (!confirm('Deseja realmente remover esta referência da sua lista?')) return;
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'referencias', id));
      } catch (err) {
        console.warn('Erro ao deletar do Firestore:', err);
      }
    }
    const filtradas = referencias.filter((r) => r.id !== id);
    setReferencias(filtradas);
    persistirLocalStorage(filtradas);
  };

  const handleAtualizarStatus = async (id: string, novoStatus: ReferenciaAcademica['statusLeitura']) => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'referencias', id), {
          statusLeitura: novoStatus,
        });
      } catch (err) {
        console.warn('Erro ao atualizar status:', err);
      }
    }
    const atualizadas = referencias.map((r) =>
      r.id === id ? { ...r, statusLeitura: novoStatus } : r
    );
    setReferencias(atualizadas);
    persistirLocalStorage(atualizadas);
  };

  // Enviar relatório de Ajuda
  const handleEnviarReportAjuda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAjudaItem) return;

    setEnviandoAjuda(true);
    try {
      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'ajuda'), {
          tipo: 'Link com problema - Pesquisa Científica',
          itemNome: modalAjudaItem.nome,
          itemUrl: modalAjudaItem.url,
          itemSecao: modalAjudaItem.secao,
          motivo: motivoProblema,
          detalhes: detalhesProblema.trim(),
          criadoEm: new Date().toISOString(),
        });
      }
      setSucessoAjuda(true);
      setTimeout(() => {
        setModalAjudaItem(null);
        setSucessoAjuda(false);
      }, 1800);
    } catch {
      setSucessoAjuda(true);
      setTimeout(() => {
        setModalAjudaItem(null);
        setSucessoAjuda(false);
      }, 1800);
    } finally {
      setEnviandoAjuda(false);
    }
  };

  // Filtragem dos Cards
  const basesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return BASES_PESQUISA.filter((item) => {
      const matchBusca =
        !termo ||
        item.nome.toLowerCase().includes(termo) ||
        item.descricao.toLowerCase().includes(termo) ||
        (item.dica && item.dica.toLowerCase().includes(termo));

      const matchSecao = secaoAtiva === 'Todas' || item.secao === secaoAtiva;
      return matchBusca && matchSecao;
    });
  }, [busca, secaoAtiva]);

  // Agrupamento por seção na ordem estrita solicitada
  const gruposPorSecao = useMemo(() => {
    return SECOES_PESQUISA.map((secao) => {
      const itens = basesFiltradas.filter((b) => b.secao === secao);
      return { secao, itens };
    }).filter((g) => g.itens.length > 0);
  }, [basesFiltradas]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cabeçalho da Página */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/80 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold mb-2">
            <GraduationCap className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Pesquisa & Produção Acadêmica</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Pesquisa científica
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bases de periódicos, inteligência artificial para literatura científica e gestão de referências para artigos e TCC.
          </p>
        </div>

        {/* Botão rápido para adicionar referência */}
        <button
          onClick={() => setModalNovaRef(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Referência</span>
        </button>
      </div>

      {/* =========================================================================
          DUAS FERRAMENTAS NO TOPO (Item 6.2)
          1. "Montar minha busca"
          2. "Minhas referências"
      ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. MONTAR MINHA BUSCA */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-purple-200/80 dark:border-purple-900/40 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-600/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Montar minha busca
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Descreva o tema em uma frase e receba operadores booleanos, palavras-chave e bases indicadas.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleMontarBusca} className="space-y-3">
            <div className="relative">
              <input
                type="text"
                value={temaBusca}
                onChange={(e) => setTemaBusca(e.target.value)}
                placeholder="Ex: Impacto da telemedicina no diagnóstico precoce do câncer no SUS"
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                O assistente estrutura para Google Acadêmico e CAPES.
              </span>
              <button
                type="submit"
                disabled={montandoBusca || !temaBusca.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
              >
                {montandoBusca ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Estruturando...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Montar busca</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {erroBusca && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{erroBusca}</span>
            </div>
          )}

          {/* Resultado da Estratégia de Busca */}
          {resultadoBusca && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in duration-300">
              {/* Frase Google Acadêmico */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                    Frase para o Google Acadêmico:
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://scholar.google.com.br/scholar?q=${encodeURIComponent(resultadoBusca.fraseGoogleAcademico)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline inline-flex items-center gap-0.5 font-medium"
                    >
                      <span>Abrir busca</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopiarTexto(resultadoBusca.fraseGoogleAcademico, 'scholar')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shadow-2xs"
                    >
                      {copiadoTipo === 'scholar' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 break-all select-all">
                  {resultadoBusca.fraseGoogleAcademico}
                </div>
              </div>

              {/* Frase Periódicos CAPES */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
                    Frase para o Portal CAPES / SciELO:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopiarTexto(resultadoBusca.fraseCapes, 'capes')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shadow-2xs"
                  >
                    {copiadoTipo === 'capes' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 break-all select-all">
                  {resultadoBusca.fraseCapes}
                </div>
              </div>

              {/* Palavras-chave em Português e Inglês */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Palavras-chave (PT)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {resultadoBusca.palavrasChavePt?.map((pt, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 text-xs font-medium"
                      >
                        {pt}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Keywords (EN - Para bases globais)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {resultadoBusca.palavrasChaveEn?.map((en, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-xs font-medium"
                      >
                        {en}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bases mais recomendadas */}
              {resultadoBusca.basesRecomendadas?.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Bases mais indicadas para este tema:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {resultadoBusca.basesRecomendadas.map((base, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                          <span>{base.nome}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                          {base.motivo}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. MINHAS REFERÊNCIAS (Item 6.2) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    Minhas referências
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Artigos, livros e teses salvos para citações e TCC.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                {referencias.length}
              </span>
            </div>

            {/* Lista prévia ou vazia */}
            {carregandoRefs ? (
              <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
                Carregando suas referências...
              </div>
            ) : referencias.length === 0 ? (
              <div className="py-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2 p-4">
                <BookOpen className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Nenhuma referência salva ainda
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Cadastre seus artigos para gerar citações em ABNT com um clique e acompanhar o status de leitura.
                </p>
                <button
                  onClick={() => setModalNovaRef(true)}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cadastrar primeiro artigo</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {referencias.slice(0, 4).map((ref) => (
                  <div
                    key={ref.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                          {ref.tipo} {ref.ano ? `• ${ref.ano}` : ''}
                        </span>
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {ref.titulo}
                        </h4>
                        {ref.autores && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {ref.autores}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleCopiarTexto(ref.citacaoAbnt, ref.id)}
                        title="Copiar citação ABNT"
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-purple-600 cursor-pointer shrink-0 shadow-2xs"
                      >
                        {copiadoTipo === ref.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px]">
                      <select
                        value={ref.statusLeitura}
                        onChange={(e) =>
                          handleAtualizarStatus(ref.id, e.target.value as ReferenciaAcademica['statusLeitura'])
                        }
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none"
                      >
                        <option value="Para ler">📖 Para ler</option>
                        <option value="Lendo">⏳ Lendo</option>
                        <option value="Lido">✅ Lido</option>
                        <option value="Citado no trabalho">🎓 Citado no trabalho</option>
                      </select>

                      <div className="flex items-center gap-2">
                        {ref.url && (
                          <a
                            href={ref.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-purple-600"
                            title="Acessar link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          onClick={() => handleExcluirReferencia(ref.id)}
                          className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Remover referência"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setModalNovaRef(true)}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar nova referência ao seu fichamento</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          SEÇÃO DE CARDS AGRUPADOS POR SEÇÃO (Item 6.1)
          Bases de pesquisa | Ferramentas de IA para pesquisa | Gestão de referências
      ========================================================================= */}
      <div className="space-y-6 pt-4">
        {/* Barra de Busca e Filtro de Seção */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Campo de Busca */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar bases, repositórios ou ferramentas..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            {busca && (
              <button
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtro por Seções */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setSecaoAtiva('Todas')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                secaoAtiva === 'Todas'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
            >
              Todas ({BASES_PESQUISA.length})
            </button>
            {SECOES_PESQUISA.map((sec) => {
              const count = BASES_PESQUISA.filter((b) => b.secao === sec).length;
              return (
                <button
                  key={sec}
                  onClick={() => setSecaoAtiva(sec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    secaoAtiva === sec
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {sec} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Lista de Seções com Cards */}
        {gruposPorSecao.map(({ secao, itens }) => (
          <div key={secao} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {secao}
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {itens.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {itens.map((base) => (
                <div
                  key={base.id}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-purple-300 dark:hover:border-purple-800 transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-extrabold text-base text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                        {base.nome}
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 shrink-0">
                        {base.secao === 'Bases de pesquisa'
                          ? 'Periódico'
                          : base.secao === 'Ferramentas de IA para pesquisa'
                          ? 'IA'
                          : 'Gestão'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {base.descricao}
                    </p>

                    {/* Dica em destaque discreto (quando houver) */}
                    {base.dica && (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-tight">
                          <strong>Dica:</strong> {base.dica}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Rodapé do Card: Botão Acessar e link "Link com problema?" */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setModalAjudaItem(base);
                        setMotivoProblema('Link quebrado ou fora do ar');
                        setDetalhesProblema('');
                        setSucessoAjuda(false);
                      }}
                      className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:underline cursor-pointer"
                    >
                      Link com problema?
                    </button>

                    <a
                      href={base.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/80 hover:bg-purple-600 dark:hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white dark:hover:text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      <span>Acessar</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* =========================================================================
          MODAL: CADASTRAR NOVA REFERÊNCIA ACADÊMICA
      ========================================================================= */}
      {modalNovaRef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-600" />
                <h3 className="font-black text-lg text-slate-900 dark:text-white">
                  Nova Referência Acadêmica
                </h3>
              </div>
              <button
                onClick={() => setModalNovaRef(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarReferencia} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Título do Artigo / Livro / Tese *
                </label>
                <input
                  type="text"
                  required
                  value={novoTitulo}
                  onChange={(e) => setNovoTitulo(e.target.value)}
                  placeholder="Ex: Metodologia da pesquisa científica em saúde"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Autores
                  </label>
                  <input
                    type="text"
                    value={novosAutores}
                    onChange={(e) => setNovosAutores(e.target.value)}
                    placeholder="Ex: SILVA, J. A.; SANTOS, M."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Ano de Publicação
                  </label>
                  <input
                    type="text"
                    value={novoAno}
                    onChange={(e) => setNovoAno(e.target.value)}
                    placeholder="Ex: 2024"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tipo de Obra
                  </label>
                  <select
                    value={novoTipo}
                    onChange={(e) => setNovoTipo(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Artigo">Artigo de Periódico</option>
                    <option value="Livro">Livro / Capítulo</option>
                    <option value="Tese/Dissertação">Tese ou Dissertação</option>
                    <option value="Site">Site / Artigo Web</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Status de Leitura
                  </label>
                  <select
                    value={novoStatus}
                    onChange={(e) => setNovoStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Para ler">Para ler</option>
                    <option value="Lendo">Lendo</option>
                    <option value="Lido">Lido</option>
                    <option value="Citado no trabalho">Citado no trabalho</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Revista / Evento / Editora
                  </label>
                  <input
                    type="text"
                    value={novaRevista}
                    onChange={(e) => setNovaRevista(e.target.value)}
                    placeholder="Ex: Revista Brasileira de Educação"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    URL ou DOI (opcional)
                  </label>
                  <input
                    type="text"
                    value={novoUrl}
                    onChange={(e) => setNovoUrl(e.target.value)}
                    placeholder="https://doi.org/10.1016/..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Botão de Assistente IA para formatar ABNT */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Citação Formatada em ABNT NBR 6023
                  </label>
                  <button
                    type="button"
                    onClick={handleGerarAbntComIa}
                    disabled={formatandoComIa || !novoTitulo.trim()}
                    className="text-[11px] text-purple-600 dark:text-purple-400 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{formatandoComIa ? 'Formatando...' : 'Formatar com IA'}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={novaCitacaoAbnt}
                  onChange={(e) => setNovaCitacaoAbnt(e.target.value)}
                  placeholder="SOBRENOME, Nome. Título do trabalho. Cidade: Editora, 2024."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Anotações / Fichamento Pessoal (opcional)
                </label>
                <textarea
                  rows={2}
                  value={novasAnotacoes}
                  onChange={(e) => setNovasAnotacoes(e.target.value)}
                  placeholder="Principais achados, argumentos para citar no capítulo 2 do TCC..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tags (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={novasTags}
                  onChange={(e) => setNovasTags(e.target.value)}
                  placeholder="TCC, Metodologia, Introdução"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalNovaRef(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoRef || !novoTitulo.trim()}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
                >
                  {salvandoRef ? 'Salvando...' : 'Salvar Referência'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: LINK COM PROBLEMA? (REPORT DE AJUDA)
      ========================================================================= */}
      {modalAjudaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <HelpCircle className="w-5 h-5" />
                <h3 className="font-black text-base text-slate-900 dark:text-white">
                  Reportar Link com Problema
                </h3>
              </div>
              <button
                onClick={() => setModalAjudaItem(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sucessoAjuda ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Relatório recebido com sucesso!
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nossa equipe pedagógica irá verificar o link do portal{' '}
                  <strong>{modalAjudaItem.nome}</strong>. Obrigado pelo apoio!
                </p>
              </div>
            ) : (
              <form onSubmit={handleEnviarReportAjuda} className="space-y-3.5">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    Ferramenta / Base relatada:
                  </span>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white">
                    {modalAjudaItem.nome} ({modalAjudaItem.secao})
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Qual o problema encontrado?
                  </label>
                  <select
                    value={motivoProblema}
                    onChange={(e) => setMotivoProblema(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="Link quebrado ou fora do ar">Link quebrado ou fora do ar (Erro 404/500)</option>
                    <option value="Portal passou a cobrar mensalidade paga">Portal passou a cobrar assinatura paga</option>
                    <option value="Endereço oficial mudou">Endereço oficial mudou</option>
                    <option value="Outro">Outro motivo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Detalhes adicionais (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={detalhesProblema}
                    onChange={(e) => setDetalhesProblema(e.target.value)}
                    placeholder="Ex: A página agora pede login institucional que não carrega..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalAjudaItem(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoAjuda}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-purple-600/20 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {enviandoAjuda ? (
                      <span>Enviando...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar relatório</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
