import React, { useState } from 'react';
import { X, FileText, Lock, Shield, Mail, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface PublicLegalModalProps {
  page: 'sobre' | 'contato' | 'termos' | 'privacidade' | null;
  onClose: () => void;
}

export const PublicLegalModal: React.FC<PublicLegalModalProps> = ({ page, onClose }) => {
  const [contatoNome, setContatoNome] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [contatoMensagem, setContatoMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!page) return null;

  const handleEnviarContato = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contatoNome.trim() || !contatoEmail.trim() || !contatoMensagem.trim()) {
      setErro('Preencha todos os campos do formulário.');
      return;
    }
    try {
      setEnviando(true);
      setErro(null);
      await addDoc(collection(db, 'feedbacks'), {
        tipo: 'Contato',
        nome: contatoNome.trim(),
        email: contatoEmail.trim(),
        mensagem: contatoMensagem.trim(),
        criadoEm: new Date().toISOString(),
      });
      setSucesso(true);
      setContatoNome('');
      setContatoEmail('');
      setContatoMensagem('');
    } catch (err) {
      console.error(err);
      setErro('Erro ao enviar mensagem.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {page === 'termos' && <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
            {page === 'privacidade' && <Lock className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
            {page === 'sobre' && <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
            {page === 'contato' && <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
            <h3 className="font-bold text-base text-slate-900 dark:text-white capitalize">
              {page === 'termos' ? 'Termos de Uso' : page === 'privacidade' ? 'Política de Privacidade' : page === 'sobre' ? 'Sobre o Estuda.ai' : 'Contato'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {page === 'termos' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                O Estuda.ai é regido pelos seguintes termos essenciais:
              </p>
              <ol className="space-y-3.5 list-decimal list-inside bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <li className="pl-1">
                  <strong>Ferramenta de apoio:</strong> O Estuda.ai é uma ferramenta de apoio aos estudos. A IA pode cometer erros: confira as informações nas fontes indicadas.
                </li>
                <li className="pl-1">
                  <strong>Integridade acadêmica:</strong> É proibido usar o app para produzir trabalhos, provas ou avaliações para entregar como se fossem de sua autoria.
                </li>
                <li className="pl-1">
                  <strong>Materiais de estudo:</strong> Envie apenas materiais que você tem direito de usar para estudo pessoal.
                </li>
                <li className="pl-1">
                  <strong>Plataformas externas:</strong> Os links de cursos e ferramentas levam a sites de terceiros, que têm seus próprios termos e preços.
                </li>
                <li className="pl-1">
                  <strong>Condições de uso:</strong> Podemos suspender contas que violem estes termos.
                </li>
              </ol>
            </div>
          )}

          {page === 'privacidade' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compromisso com sua privacidade e com a Lei Geral de Proteção de Dados (LGPD):
              </p>
              <ol className="space-y-3.5 list-decimal list-inside bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <li className="pl-1">
                  <strong>Quais dados coletamos:</strong> nome e e-mail do login; instituição, curso, semestre e metas informados por você; materiais que você envia; histórico de questões, flashcards e conversas com o Tutor; cursos e certificados que você registra.
                </li>
                <li className="pl-1">
                  <strong>Para que usamos:</strong> personalizar o app, gerar resumos, questões e respostas com IA, mostrar seu progresso e sugerir cursos e ferramentas. Não vendemos seus dados.
                </li>
                <li className="pl-1">
                  <strong>Inteligência artificial:</strong> seus materiais e perguntas são processados pela API do Google Gemini apenas para gerar as respostas do app.
                </li>
                <li className="pl-1">
                  <strong>Quem vê seus dados:</strong> só você. Certificados, materiais e conversas são privados.
                </li>
                <li className="pl-1">
                  <strong>Seus direitos (LGPD):</strong> você pode ver, corrigir, baixar ou excluir seus dados a qualquer momento em Configurações.
                </li>
                <li className="pl-1">
                  <strong>Contato do encarregado:</strong> samuellemos.estudai@gmail.com
                </li>
              </ol>
            </div>
          )}

          {page === 'sobre' && (
            <div className="space-y-4">
              <p className="text-base text-slate-800 dark:text-slate-200 leading-relaxed">
                O Estuda.ai organiza disciplinas, materiais e provas; transforma PDFs em resumos e flashcards; tem um Tutor que guia com perguntas em vez de dar respostas prontas; traz um catálogo de mais de 100 sites de cursos, muitos gratuitos; ajuda com certificados e horas complementares. Desenvolvido seguindo os princípios da LGPD.
              </p>
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 text-xs text-purple-900 dark:text-purple-200">
                Feito sob medida para universitários brasileiros de todas as áreas do conhecimento.
              </div>
            </div>
          )}

          {page === 'contato' && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800/80 text-xs flex items-center justify-between">
                <span>E-mail direto:</span>
                <a href="mailto:samuellemos.estudai@gmail.com" className="font-bold text-purple-600 dark:text-purple-400 hover:underline">
                  samuellemos.estudai@gmail.com
                </a>
              </div>

              {sucesso ? (
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <h4 className="font-bold text-emerald-900 dark:text-emerald-200">Mensagem registrada!</h4>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Obrigado pelo seu contato. Em breve retornaremos pelo seu e-mail.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleEnviarContato} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nome
                    </label>
                    <input
                      type="text"
                      required
                      value={contatoNome}
                      onChange={(e) => setContatoNome(e.target.value)}
                      placeholder="Seu nome completo"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      E-mail
                    </label>
                    <input
                      type="email"
                      required
                      value={contatoEmail}
                      onChange={(e) => setContatoEmail(e.target.value)}
                      placeholder="seu.email@dominio.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mensagem
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={contatoMensagem}
                      onChange={(e) => setContatoMensagem(e.target.value)}
                      placeholder="Sua mensagem ou sugestão..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                    />
                  </div>

                  {erro && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{erro}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={enviando}
                    className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {enviando ? 'Enviando...' : 'Enviar mensagem'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
