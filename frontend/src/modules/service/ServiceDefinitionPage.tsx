import { useState, useEffect, useCallback } from 'react';
import { 
  ArrowLeft as ArrowLeftIcon, 
  Plus as PlusIcon, 
  Pencil as PencilIcon, 
  Trash2 as Trash2Icon, 
  ChevronDown as ChevronDownIcon, 
  Check as CheckIcon,
  X as XIcon,
  Code2 as Code2Icon,
  Loader2 as Loader2Icon,
  AlertCircle as AlertCircleIcon,
  Play as PlayIcon,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api, DeleteModal, tableContainerClassName, tableWrapperClassName, tableClassName, tableHeaderRowClassName, tableHeaderCellClassName, tableBodyClassName, tableRowClassName, tableCellClassName, GlobalSubTitle, GlobalTitle, GlobalButton, SecondButton } from '../../shared';
import ScriptEditor from '../service/components/ScriptEditor';
import { useToast } from '../../hooks/useToast';

type ScriptLanguage = 'javascript' | 'python' | 'go';

interface ServiceVariable {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean';
  required: boolean;
}

interface ServiceDefinition {
  _id: string;
  name: string;
  description?: string;
  script: string;
  language: ScriptLanguage;
  variables: ServiceVariable[];
  createdAt?: string;
}

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  editData?: ServiceDefinition | null;
}

const LANGUAGE_OPTIONS: { value: ScriptLanguage; label: string; desc: string }[] = [
  { value: 'javascript', label: 'JavaScript', desc: 'set("path", variables.key)' },
  { value: 'python', label: 'Python', desc: 'set("path", variables["key"])' },
  { value: 'go', label: 'Go', desc: 'set("path", variables.key)' },
];

function CriarDefinicaoModal({ isOpen, onClose, onSaved, editData }: ModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState<ScriptLanguage>('javascript');
  const [script, setScript] = useState('');
  const [variables, setVariables] = useState<ServiceVariable[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<{ valid: boolean; errors: { message: string; line?: number }[]; warnings: { message: string; code?: string }[]; suggestedLanguage?: string } | null>(null);
  const [validating, setValidating] = useState(false);
  const [validatingSave, setValidatingSave] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (editData) {
        setName(editData.name);
        setDescription(editData.description || '');
        setLanguage(editData.language || 'javascript');
        setScript(editData.script || '');
        setVariables(editData.variables || []);
      } else {
        setName('');
        setDescription('');
        setLanguage('javascript');
        setScript('');
        setVariables([]);
      }
      setError(null);
      setValidationResult(null);
    }
  }, [isOpen, editData]);

  if (!isOpen) return null;

  const addVariable = () => {
    setVariables(prev => [...prev, { key: '', label: '', type: 'string', required: false }]);
  };

  const updateVariable = (index: number, field: keyof ServiceVariable, value: string | boolean) => {
    setVariables(prev => prev.map((v, i) => i === index ? { ...v, [field]: value } : v));
  };

  const removeVariable = (index: number) => {
    setVariables(prev => prev.filter((_, i) => i !== index));
  };

  const handleValidate = async () => {
    if (!script.trim()) return;
    setValidating(true);
    setValidationResult(null);
    try {
      const varKeys = variables.filter(v => v.key.trim()).map(v => v.key.trim());
      const res = await api.post('/services/validate-script', {
        script,
        language,
        variables: varKeys,
      });
      setValidationResult(res.data);
      if (!res.data.valid) {
        const msg = res.data.errors.map((e: { line?: number; message: string }) => `Linha ${e.line}: ${e.message}`).join('; ');
        addToast('error-dark', 'Erros no script', msg, 8000);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string | { message: string }[] } } };
      const raw = apiErr.response?.data?.error;
      const msg = Array.isArray(raw) ? raw.map((e: { message: string }) => e.message).join('; ') : (raw || 'Erro ao validar script');
      setValidationResult({
        valid: false,
        errors: [{ message: msg }],
        warnings: [],
      });
      addToast('error-dark', 'Erro na validação', msg, 8000);
    } finally {
      setValidating(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Nome do serviço é obrigatório');
      return;
    }

    if (script.trim()) {
      setValidatingSave(true);
      setError(null);
      try {
        const varKeys = variables.filter(v => v.key.trim()).map(v => v.key.trim());
        const res = await api.post('/services/validate-script', { script, language, variables: varKeys });
        if (!res.data.valid) {
          const msgs = res.data.errors.map((e: { line?: number; message: string }) => `Linha ${e.line}: ${e.message}`).join('; ');
          setError(`Script inválido: ${msgs}`);
          setValidatingSave(false);
          return;
        }
      } catch {
        setError('Erro ao validar script antes de salvar.');
        setValidatingSave(false);
        return;
      }
      setValidatingSave(false);
    }

    setSaving(true);
    setError(null);
    try {
      const validVariables = variables.filter(v => v.key.trim());
      const payload = { name: name.trim(), description: description.trim(), language, script, variables: validVariables };
      if (editData) {
        await api.put(`/services/definitions/${editData._id}`, payload);
      } else {
        await api.post('/services/definitions', payload);
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string | { message: string }[] } } };
      const raw = apiErr.response?.data?.error;
      const msg = Array.isArray(raw) ? raw.map((e: { message: string }) => e.message).join('; ') : (raw || 'Erro ao salvar definição');
      setError(msg);
      addToast('error-dark', 'Erro ao salvar', msg, 8000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 cursor-pointer"
        onClick={onClose}
      />
      <div className="relative bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-300 max-h-[95vh] flex flex-col">
        
        <header className="px-8 py-6 bg-white flex items-center justify-between shrink-0">
          <div>
            <h3 className={GlobalTitle}>{editData ? 'Editar definição' : 'Criar definição'}</h3>
            <p className={GlobalSubTitle}>Novo modelo de serviço tr-069</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-xl transition-all active:scale-90 cursor-pointer"
          >
            <XIcon size={20} />
          </button>
        </header>

        {error && (
          <div className="px-8 pt-4">
            <div className="text-rose-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
              <AlertCircleIcon size={18} />
              {error}
            </div>
          </div>
        )}

        <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Nome do serviço</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ex: Alterar Senha Wi-Fi"
                className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Linguagem do script</label>
              <div className="relative">
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value as ScriptLanguage)}
                  className="w-full p-3.5 pr-10 text-sm font-bold rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer"
                >
                  {LANGUAGE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <ChevronDownIcon size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
              <p className="text-[10px] text-slate-400 font-medium ml-1 mt-1">
                {LANGUAGE_OPTIONS.find(o => o.value === language)?.desc}
              </p>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Descrição</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Descreva a finalidade deste serviço..."
              className="w-full p-3.5 text-sm font-medium rounded-xl border border-slate-100 bg-slate-50/50 focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all placeholder:text-slate-400 cursor-text"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Code2Icon size={16} className="text-blue-500" />
                <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">Script operacional</span>
              </div>
              <button
                onClick={handleValidate}
                disabled={validating || !script.trim()}
                className={`text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
                  validationResult?.valid
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-blue-50 text-blue-700'
                } disabled:opacity-40`}
              >
                {validating ? <Loader2Icon size={14} className="animate-spin" /> : <PlayIcon size={14} />}
                {validating ? 'Validando...' : 'Validar script'}
              </button>
            </div>

            <ScriptEditor
              value={script}
              onChange={setScript}
              language={language}
              height="320px"
            />

            {validationResult && (
              <>
                {validationResult.warnings?.some((w: { code?: string }) => w.code === 'LANGUAGE_MISMATCH') && (
                  <div className="mt-3 bg-rose-50 border border-rose-100 text-rose-700 px-4 py-3 rounded-xl flex items-start gap-3 text-sm font-medium">
                    <AlertCircleIcon size={18} className="shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        Linguagem de script incorreta
                      </p>
                      <p className="text-xs mt-0.5 font-normal">
                        {validationResult.warnings.find((w: { code?: string }) => w.code === 'LANGUAGE_MISMATCH')?.message}
                      </p>
                      {validationResult.suggestedLanguage && (
                        <p className="text-xs font-semibold mt-1">
                          Selecione &ldquo;{LANGUAGE_OPTIONS.find(o => o.value === validationResult.suggestedLanguage)?.label}&rdquo; no seletor de linguagem acima.
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div className={`mt-2 text-sm ${
                  validationResult.valid ? 'text-emerald-600' : 'text-amber-600'
                }`}>
                  {!validationResult.warnings?.some((w: { code?: string }) => w.code === 'LANGUAGE_MISMATCH') && (
                    <div className="flex items-center gap-2 font-bold mb-1">
                      {validationResult.valid ? <CheckIcon size={16} /> : <AlertCircleIcon size={16} />}
                      {validationResult.valid ? 'Script válido' : 'Erros encontrados'}
                    </div>
                  )}
                  {validationResult.errors.length > 0 && (
                    <ul className="space-y-0.5 ml-2">
                      {validationResult.errors.map((e: { message: string; line?: number }, i: number) => (
                        <li key={i} className="text-xs flex items-start gap-2">
                          <span className="mt-0.5">•</span>
                          {e.message}{e.line ? ` (linha ${e.line})` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                  {validationResult.warnings.filter((w: { code?: string }) => w.code !== 'LANGUAGE_MISMATCH').length > 0 && (
                    <ul className="space-y-0.5 ml-2 mt-1">
                      {validationResult.warnings.filter((w: { code?: string }) => w.code !== 'LANGUAGE_MISMATCH').map((w: { message: string; code?: string }, i: number) => (
                        <li key={i} className="text-xs flex items-start gap-2">
                          <span className="mt-0.5">⚠</span>
                          {w.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-4 px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">Variáveis dinâmicas</span>
              </div>
              <button onClick={addVariable} className={SecondButton} type="button">
                <PlusIcon size={14} />
                Adicionar variável
              </button>
            </div>

            {variables.length === 0 && (
              <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl p-8 text-center">
                <p className="text-sm text-slate-400 font-medium">Nenhuma variável definida. Clique em "Adicionar variável" para começar.</p>
              </div>
            )}

            {variables.map((v, idx) => (
              <div key={idx} className="bg-slate-50/50 border border-slate-100 rounded-2xl p-6 space-y-6 relative group/var mb-4">
                <div className="flex items-center justify-between">
                  <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Variável #{idx + 1}
                  </div>
                  <button
                    onClick={() => removeVariable(idx)}
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                    type="button"
                  >
                    <Trash2Icon size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome</label>
                    <input
                      type="text"
                      value={v.key}
                      onChange={e => updateVariable(idx, 'key', e.target.value)}
                      placeholder="Chave da variável"
                      className="w-full p-3 text-sm font-medium rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all cursor-text"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tipo de dado</label>
                    <div className="relative">
                      <select
                        value={v.type}
                        onChange={e => updateVariable(idx, 'type', e.target.value)}
                        className="w-full p-3 pr-10 text-sm font-bold rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="string">String (Texto)</option>
                        <option value="number">Number (Número)</option>
                        <option value="boolean">Boolean (Lógico)</option>
                      </select>
                      <ChevronDownIcon size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Descrição amigável</label>
                    <input
                      type="text"
                      value={v.label}
                      onChange={e => updateVariable(idx, 'label', e.target.value)}
                      placeholder="Para que serve esta variável?"
                      className="w-full p-3 text-sm font-medium rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 outline-none transition-all cursor-text"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 px-1">
                  <div
                    className="flex items-center gap-3 cursor-pointer group/toggle"
                    onClick={() => updateVariable(idx, 'required', !v.required)}
                  >
                    <div className={`w-10 h-5 rounded-full relative transition-colors ${v.required ? 'bg-blue-600' : 'bg-slate-200'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${v.required ? 'translate-x-[1.35rem]' : 'left-0.5'}`} />
                    </div>
                    <span className="text-xs font-semibold text-slate-600">Campo obrigatório</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="px-8 py-6 bg-white flex items-center justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || validatingSave}
            className={`${GlobalButton} disabled:opacity-50`}
          >
            {validatingSave ? <Loader2Icon size={16} className="animate-spin" /> : null}
            {validatingSave ? 'Validando...' : saving ? 'Salvando...' : 'Salvar definição'}
          </button>
        </footer>
        
      </div>
    </div>
  );
}

export default function DefinicoesServico() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [definitions, setDefinitions] = useState<ServiceDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<ServiceDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceDefinition | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDefinitions = useCallback(async () => {
    setLoading(true);
    setListError(null);
    try {
      const res = await api.get('/services/definitions');
      setDefinitions(res.data);
    } catch (err: unknown) {
      setListError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao carregar definições');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDefinitions();
  }, [fetchDefinitions]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('new') === 'true') {
      setIsModalOpen(true);
      navigate('/services/Definicao', { replace: true });
    }
  }, [location, navigate]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/services/definitions/${deleteTarget._id}`);
      fetchDefinitions();
      setDeleteTarget(null);
    } catch (err: unknown) {
      console.error('Erro ao excluir definição:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = (def: ServiceDefinition) => {
    setEditTarget(def);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditTarget(null);
  };

  const languageLabel = (lang?: string): string => {
    return LANGUAGE_OPTIONS.find(o => o.value === lang)?.label || 'JavaScript';
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/services')}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all active:scale-90 cursor-pointer"
        >
          <ArrowLeftIcon size={20} />
        </button>
        <div>
          <h1 className={GlobalTitle}>
            Definições de serviço
          </h1>
          <p className={GlobalSubTitle}>
            Gerenciamento de modelos e lógica de provisionamento
          </p>
        </div>
      </header>

      <div className="flex justify-end">
        <button 
          onClick={() => { setEditTarget(null); setIsModalOpen(true); }}
          className={GlobalButton}
        >
          <PlusIcon size={18} />
          Nova definição
        </button>
      </div>

      {listError && (
        <div className="text-rose-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
          <AlertCircleIcon size={18} />
          {listError}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <Loader2Icon size={32} className="animate-spin text-slate-300" />
          <p className="text-sm text-slate-500">Carregando definições...</p>
        </div>
      ) : definitions.length > 0 ? (
        <div className={tableContainerClassName}>
          <div className={tableWrapperClassName}>
            <table className={tableClassName}>
              <thead className={tableHeaderRowClassName}>
                <tr>
                  <th className={`${tableHeaderCellClassName} w-1/5`}>Nome</th>
                  <th className={`${tableHeaderCellClassName} w-2/5`}>Descrição</th>
                  <th className={`${tableHeaderCellClassName} text-center`}>Linguagem</th>
                  <th className={`${tableHeaderCellClassName} text-center`}>Variáveis</th>
                  <th className={`${tableHeaderCellClassName} text-right`}>Ações</th>
                </tr>
              </thead>
              <tbody className={tableBodyClassName}>
                {definitions.map((item) => (
                  <tr key={item._id} className={tableRowClassName}>
                    <td className={`${tableCellClassName} text-sm font-semibold text-slate-800 group-hover:text-blue-700 transition-colors`}>
                      {item.name}
                    </td>
                    <td className={`${tableCellClassName} text-sm text-slate-600`}>
                      {item.description || '-'}
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex justify-center">
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg uppercase">
                          {languageLabel(item.language)}
                        </span>
                      </div>
                    </td>
                    <td className={tableCellClassName}>
                      <div className="flex justify-center">
                        <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {item.variables?.length || 0}
                        </span>
                      </div>
                    </td>
                    <td className={`${tableCellClassName} text-right`}>
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleEdit(item)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                          title="Editar"
                        >
                          <PencilIcon size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2Icon size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
            <Code2Icon size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Nenhuma definição criada</h3>
            <p className="text-sm text-slate-500 max-w-xs">
              Crie sua primeira definição de serviço para começar a provisionar dispositivos via TR-069.
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-8 py-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
        <div>
          <span className="font-black text-slate-900">{definitions.length}</span> definição(ões)
        </div>
      </div>

      <CriarDefinicaoModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSaved={fetchDefinitions}
        editData={editTarget}
      />

      <DeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Excluir Definição?"
        message={`A definição "${deleteTarget?.name || ''}" será removida permanentemente. Esta ação não pode ser desfeita.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}

