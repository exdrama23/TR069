import { useState, useEffect } from 'react';
import { 
  Plus as PlusIcon, 
  Layers as LayersIcon, 
  Info as InfoIcon, 
  ArrowLeft as ArrowLeftIcon, 
  ArrowRight as ArrowRightIcon,
  Mail as MailIcon, 
  Download as DownloadIcon,
  Check as CheckIcon,
  XCircle as XCircleIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  ChevronDown as ChevronDownIcon,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Play as PlayIcon
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/Alert-Badge';
import DateTimePicker from '../../components/ui/DateTimePicker-Component';
import { messageTemplateService } from '../../api/messageTemplates-Service';
import type { MessageType, MessageTemplate } from '../../types/domain/template-Domain.types';
import { api } from '../../api/client';

function FilterInput({ placeholder }: { placeholder: string }) {
  return (
    <input
      type="text"
      placeholder={placeholder}
      className="w-full px-3 py-2 text-[11px] font-medium border border-slate-100 bg-slate-50/50 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all cursor-text"
    />
  );
}

function FilterSelect({ placeholder }: { placeholder: string }) {
  return (
    <div className="relative">
      <select 
        defaultValue=""
        className="w-full px-3 py-2 text-[11px] font-bold border border-slate-100 bg-slate-50/50 rounded-xl text-slate-400 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all cursor-pointer"
      >
        <option value="" disabled>{placeholder}</option>
        <option value="1">Opção 1</option>
      </select>
      <ChevronDownIcon size={14} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );
}

const AcoesEmMassa: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [actions, setActions] = useState<any[]>([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const [actionName, setActionName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMessageType, setSelectedMessageType] = useState<MessageType>('Set');
  const [availableTemplates, setAvailableTemplates] = useState<MessageTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [payload, setPayload] = useState('');

  // Carrega templates ao abrir ou mudar tipo
  useEffect(() => {
    const loadTemplates = async () => {
      const defaults = messageTemplateService.filterByType(selectedMessageType);
      try {
        const response = await api.get('/templates');
        const customs = response.data.filter((t: any) => t.type === selectedMessageType);
        const all = [...defaults, ...customs];
        setAvailableTemplates(all);
        if (all.length > 0) {
          setSelectedTemplateId(all[0].id || all[0]._id);
          setPayload(all[0].payload);
        }
      } catch (e) {
        setAvailableTemplates(defaults);
      }
    };
    loadTemplates();
  }, [selectedMessageType]);

  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);
  const [startDate, setStartDate] = useState('27/04/2026 09:59');
  const [endDate, setEndDate] = useState('27/04/2026 10:59');
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);

  useEffect(() => {
    const fetchActions = async () => {
      try {
        const response = await api.get('/bulk-actions');
        setActions(response.data);
      } catch (error) {
        console.error('Erro ao buscar ações em massa:', error);
      }
    };
    fetchActions();
  }, []);

  const steps = ['Ação', 'Dispositivos', 'Configuração', 'Agendamento', 'Revisão'];
  const tableData = [
    { id: 1, serial: 'ZTEGC123456', apelido: 'F670L', modelo: 'F670L', fabricante: 'ZTE', firmware: 'v1.0.4', status: 'Online' },
    { id: 2, serial: 'HWTC9876543', apelido: 'HG8145V5', modelo: 'HG8145V5', fabricante: 'Huawei', firmware: 'v1.2.0', status: 'Online' }
  ];

  const handleMessageTypeChange = (type: MessageType) => {
    setSelectedMessageType(type);
    setSelectedTemplateId(''); 
  };

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const template = availableTemplates.find(t => (t.id === id || (t as any)._id === id));
    if (template) setPayload(template.payload);
  };

  const toggleDevice = (id: number) => {
    setSelectedDevices(prev => prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]);
  };

  const handleFinalize = async () => {
    const newAction = {
      name: actionName,
      description: description,
      type: selectedMessageType,
      devicesCount: selectedDevices.length,
      startDate: startDate,
      endDate: endDate,
      status: 'Programado',
      payload: payload
    };

    try {
      const response = await api.post('/bulk-actions', newAction);
      setActions([response.data, ...actions]);
      setIsCreating(false);
      setShowConfirmModal(false);
      setCurrentStep(0);
      // Reset form
      setActionName('');
      setDescription('');
      setSelectedDevices([]);
    } catch (error) {
      console.error('Erro ao salvar ação em massa:', error);
      alert('Erro ao salvar a automação. Verifique se o backend está rodando.');
    }
  };

  if (isCreating) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500 relative">
        {showConfirmModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                  <MailIcon size={32} />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-slate-900">Mensagem Customizada</h2>
                  <p className="text-slate-500 text-sm">Tem certeza de que deseja aplicar esta ação?</p>
                </div>
              </div>
              <div className="flex border-t border-slate-100">
                <button 
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 px-6 py-4 text-sm font-bold text-slate-400 hover:bg-slate-50 transition-colors uppercase tracking-widest"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleFinalize}
                  className="flex-1 px-6 py-4 text-sm font-bold text-blue-600 hover:bg-blue-50 transition-colors border-l border-slate-100 uppercase tracking-widest"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}

        <header className="flex items-center gap-4">
          <button 
            onClick={() => currentStep === 0 ? setIsCreating(false) : setCurrentStep(currentStep - 1)}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all active:scale-90 cursor-pointer"
          >
            <ArrowLeftIcon size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">Criar nova ação</h1>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">Passo {currentStep + 1} de {steps.length}: {steps[currentStep]}</p>
          </div>
        </header>

        <div className="max-w-4xl mx-auto relative px-4">
          <div className="absolute top-5 left-0 w-full h-0.5 bg-slate-100 z-0 hidden md:block"></div>
          <div className="flex items-start justify-between relative z-10">
            {steps.map((step, index) => {
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;
              return (
                <div key={step} className="flex flex-col items-center gap-3 md:w-32">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 border-4 ${isActive ? 'bg-blue-600 text-white border-blue-100 scale-110 shadow-lg shadow-blue-600/20' : isCompleted ? 'bg-emerald-500 text-white border-emerald-50' : 'bg-white text-slate-300 border-slate-50'}`}>
                    {isCompleted ? <CheckIcon size={18} strokeWidth={3} /> : index + 1}
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-widest text-center ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>{step}</span>
                </div>
              );
            })}
          </div>
        </div>

        {currentStep === 0 && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-4 duration-500 px-4">
            <div onClick={() => setCurrentStep(1)} className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-blue-500/50 hover:shadow-2xl hover:shadow-blue-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500"><MailIcon size={120} className="text-blue-900" /></div>
              <div className="relative z-10">
                <div className="flex items-center gap-1 mb-0"><div className="w-14 h-14 rounded-2xl flex items-center justify-center text-blue-900 shrink-0 group-hover:rotate-3 transition-transform"><MailIcon size={38} /></div><h2 className="text-2xl font-bold text-slate-900">Mensagem customizada</h2></div>
                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">Envie mensagens USP ou CWMP personalizadas baseadas em modelos nativos para depuração ou comandos rápidos.</p>
                <div className="flex items-center gap-2 text-blue-900 font-bold mt-4 transition-all"><span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Configurar mensagem</span></div>
              </div>
            </div>
            <div onClick={() => setCurrentStep(1)} className="group relative bg-white rounded-3xl border border-slate-200 p-8 hover:border-fuchsia-500/50 hover:shadow-2xl hover:shadow-fuchsia-600/5 hover:bg-gray-50 transition-all duration-500 overflow-hidden cursor-pointer">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all duration-500"><DownloadIcon size={120} className="text-fuchsia-900" /></div>
              <div className="relative z-10">
                <div className="flex items-center gap-1 mb-0"><div className="w-14 h-14 rounded-2xl flex items-center justify-center text-fuchsia-900 shrink-0 group-hover:-rotate-3 transition-transform"><DownloadIcon size={38} /></div><h2 className="text-2xl font-bold text-slate-900">Atualização de firmware</h2></div>
                <p className="text-slate-500 leading-relaxed mb-5 max-w-md">Gerencie o ciclo de vida dos dispositivos aplicando versões específicas ou as mais recentes de forma automatizada.</p>
                <div className="flex items-center gap-2 text-fuchsia-900 font-bold mt-4 transition-all"><span className="inline-block transition-transform duration-300 group-hover:translate-x-1">Gerenciar firmware</span></div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 1 && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 mb-2"><SlidersHorizontalIcon size={16} className="text-blue-500" /><h3 className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Filtros de seleção</h3></div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                <FilterInput placeholder="S/N" />
                <FilterInput placeholder="Apelido" />
                <FilterInput placeholder="Endereço IP" />
                <FilterInput placeholder="PPPoE" />
                <FilterSelect placeholder="Fabricante" />
                <FilterSelect placeholder="Status" />
                <div className="flex items-center gap-2 pl-2"><button className="p-2 text-slate-300 hover:text-red-500 transition-colors cursor-pointer" title="Limpar filtros"><XCircleIcon size={20} /></button></div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-225">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="py-4 px-6 w-12 text-center"><input type="checkbox" checked={selectedDevices.length === tableData.length && tableData.length > 0} onChange={() => selectedDevices.length === tableData.length ? setSelectedDevices([]) : setSelectedDevices(tableData.map(d => d.id))} className="w-4 h-4 rounded border-slate-300 accent-blue-600 cursor-pointer" /></th>
                      <th className="py-4 px-6">S/N</th>
                      <th className="py-4 px-6">Apelido</th>
                      <th className="py-4 px-6">Modelo / Fab.</th>
                      <th className="py-4 px-6">Firmware</th>
                      <th className="py-4 px-6 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableData.map((row) => (
                      <tr key={row.id} onClick={() => toggleDevice(row.id)} className={`hover:bg-blue-50/30 transition-colors group cursor-pointer ${selectedDevices.includes(row.id) ? 'bg-blue-50/50' : ''}`}>
                        <td className="py-4 px-6 text-center"><input type="checkbox" checked={selectedDevices.includes(row.id)} onChange={() => {}} className="w-4 h-4 rounded border-slate-300 accent-blue-600 cursor-pointer" /></td>
                        <td className="py-4 px-6 text-xs font-black text-slate-800 uppercase">{row.serial || 'N/A'}</td>
                        <td className="py-4 px-6 text-xs font-semibold text-slate-600">{row.apelido}</td>
                        <td className="py-4 px-6">
                          <div className="flex flex-col"><span className="text-xs font-bold text-slate-700">{row.modelo || 'Desconhecido'}</span><span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">{row.fabricante || 'N/A'}</span></div>
                        </td>
                        <td className="py-4 px-6 text-xs font-medium text-slate-500">{row.firmware || 'N/A'}</td>
                        <td className="py-4 px-6 text-center"><StatusBadge status={row.status as any} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <footer className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <button onClick={() => setCurrentStep(0)} className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-[10px] uppercase tracking-widest transition-colors cursor-pointer"><ArrowLeftIcon size={16} /> Voltar</button>
              <div className="flex items-center gap-2"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selecionados:</span><span className={`px-2 py-0.5 rounded-lg text-xs font-black ${selectedDevices.length > 0 ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-400'}`}>{selectedDevices.length}</span></div>
              <button onClick={() => selectedDevices.length > 0 && setCurrentStep(2)} disabled={selectedDevices.length === 0} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all ${selectedDevices.length > 0 ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 cursor-pointer' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>Próximo passo <ArrowRightIcon size={16} /></button>
            </footer>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500 flex flex-col items-center max-w-5xl mx-auto w-full px-4">
            <div className="flex flex-col md:flex-row gap-4 w-full">
              <div className="flex-1 space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Nome da Ação em Massa *</label><input type="text" value={actionName} onChange={(e) => setActionName(e.target.value)} placeholder="Ex: Atualização de Firmware Lote 01" className="w-full bg-white border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl px-5 py-3.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:text-slate-300" /></div>
              <div className="flex-1 space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Descrição</label><input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descrição da operação..." className="w-full bg-white border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl px-5 py-3.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:text-slate-300" /></div>
            </div>
            <div className="w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
              <div className="flex flex-col md:flex-row gap-12 mb-10">
                <div className="flex flex-col gap-2.5 w-full md:w-64"><label className="text-[11px] font-bold text-slate-400">Mensagem</label><select value={selectedMessageType} onChange={(e) => handleMessageTypeChange(e.target.value as MessageType)} className="w-full bg-transparent border-b-2 border-slate-900 pb-2 text-base text-slate-900 font-bold tracking-tight outline-none cursor-pointer appearance-none"><optgroup label="TR-069 (USP)"><option value="Set">Set</option><option value="Delete">Delete</option><option value="Add">Add</option><option value="Operate">Operate</option><option value="Get">Get</option><option value="Get Supported DM">Get Supported DM</option><option value="Get Instances">Get Instances</option></optgroup><optgroup label="CWMP (Classic)"><option value="SetParameterValues">SetParameterValues</option><option value="DeleteObject">DeleteObject</option><option value="AddObject">AddObject</option><option value="Reboot">Reboot</option><option value="GetParameterValues">GetParameterValues</option><option value="GetParameterNames">GetParameterNames</option><option value="GetParameterAttributes">GetParameterAttributes</option></optgroup></select></div>
                <div className="flex flex-col gap-2.5 w-full md:w-64"><label className="text-[11px] font-bold text-slate-400">Template</label><select value={selectedTemplateId} onChange={(e) => handleTemplateChange(e.target.value)} className="w-full bg-transparent border-b-2 border-slate-100 pb-2 text-base text-slate-700 font-bold tracking-tight outline-none cursor-pointer appearance-none focus:border-blue-500 transition-colors">{availableTemplates.map(t => (<option key={t.id} value={t.id}>{t.name}</option>))}</select></div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Corpo da Mensagem ({selectedMessageType.startsWith('Get') && !selectedMessageType.includes('Param') ? 'JSON' : 'XML/JSON'})</label><span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-tighter">Sintaxe OK</span></div>
                <div className="w-full h-[320px] border border-slate-100 rounded-2xl p-6 bg-slate-50/30"><textarea value={payload} onChange={(e) => setPayload(e.target.value)} className="w-full h-full bg-transparent border-none outline-none resize-none text-blue-900/80 font-mono text-[13px] leading-relaxed" /></div>
              </div>
            </div>
            <footer className="w-full flex items-center justify-between mt-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <button onClick={() => setCurrentStep(1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-[10px] uppercase tracking-widest transition-colors cursor-pointer"><ArrowLeftIcon size={20} /> Voltar</button>
              <button onClick={() => actionName.trim() && setCurrentStep(3)} disabled={!actionName.trim()} className={`flex items-center gap-3 px-8 py-3.5 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all ${actionName.trim() ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 cursor-pointer' : 'bg-slate-100 text-slate-300 cursor-not-allowed'}`}>Próximo passo <ArrowRightIcon size={20} /></button>
            </footer>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-12 animate-in slide-in-from-right-4 duration-500 flex flex-col items-center max-w-5xl mx-auto w-full px-4">
            <div className="flex flex-col md:flex-row gap-8 items-start relative">
              <div className="flex flex-col gap-2 relative">
                <div onClick={() => setIsStartDatePickerOpen(!isStartDatePickerOpen)} className={`flex justify-between items-center w-72 border-2 rounded-2xl px-5 py-3.5 cursor-pointer bg-white transition-all ${isStartDatePickerOpen ? 'border-blue-600 shadow-lg shadow-blue-600/10' : 'border-slate-100 hover:border-blue-200'}`}>
                  <div className="flex flex-col"><span className={`text-[10px] font-black uppercase tracking-widest ${isStartDatePickerOpen ? 'text-blue-600' : 'text-slate-400'}`}>Data de Início</span><span className="text-sm text-slate-900 font-bold tracking-tight">{startDate}</span></div>
                  <CalendarIcon size={20} className={isStartDatePickerOpen ? 'text-blue-600' : 'text-slate-400'} />
                </div>
                {isStartDatePickerOpen && <div className="absolute top-[calc(100%+12px)] left-0 z-50 animate-in zoom-in-95 duration-200 origin-top-left"><DateTimePicker onConfirm={(date) => { setStartDate(date); setIsStartDatePickerOpen(false); }} onCancel={() => setIsStartDatePickerOpen(false)} /></div>}
              </div>
              <div className="flex items-center text-slate-200 mt-6"><ArrowRightIcon size={24} /></div>
              <div className="flex flex-col gap-2 relative">
                <div onClick={() => setIsEndDatePickerOpen(!isEndDatePickerOpen)} className={`flex justify-between items-center w-72 border-2 rounded-2xl px-5 py-3.5 cursor-pointer bg-white transition-all ${isEndDatePickerOpen ? 'border-blue-600 shadow-lg shadow-blue-600/10' : 'border-slate-100 hover:border-blue-200'}`}>
                  <div className="flex flex-col"><span className={`text-[10px] font-black uppercase tracking-widest ${isEndDatePickerOpen ? 'text-blue-600' : 'text-slate-400'}`}>Data de Término</span><span className="text-sm text-slate-900 font-bold tracking-tight">{endDate}</span></div>
                  <CalendarIcon size={20} className={isEndDatePickerOpen ? 'text-blue-600' : 'text-slate-400'} />
                </div>
                {isEndDatePickerOpen && <div className="absolute top-[calc(100%+12px)] right-0 z-50 animate-in zoom-in-95 duration-200 origin-top-right"><DateTimePicker onConfirm={(date) => { setEndDate(date); setIsEndDatePickerOpen(false); }} onCancel={() => setIsEndDatePickerOpen(false)} /></div>}
              </div>
            </div>
            <footer className="w-full flex items-center justify-between mt-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <button onClick={() => setCurrentStep(2)} className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-[10px] uppercase tracking-widest transition-colors cursor-pointer"><ArrowLeftIcon size={20} /> Voltar</button>
              <button onClick={() => setCurrentStep(4)} className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-2xl font-bold text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 cursor-pointer">Revisar Ação <ArrowRightIcon size={20} /></button>
            </footer>
          </div>
        )}

        {currentStep === 4 && (
          <div className="max-w-[1200px] mx-auto w-full flex flex-col gap-8 animate-in slide-in-from-right-4 duration-500 pb-12">
            <div className="flex gap-10">
              <div className="flex flex-col flex-1 border-b border-gray-300 pb-1.5 focus-within:border-[#C8521D] transition-colors"><label className="text-[12px] font-medium text-gray-500 mb-1 uppercase tracking-wider">Nome da Ação em Massa</label><input type="text" value={actionName} onChange={(e) => setActionName(e.target.value)} className="w-full text-[14px] text-gray-900 font-bold outline-none bg-transparent" /></div>
              <div className="flex flex-col flex-1 border-b border-gray-300 pb-1.5 focus-within:border-[#C8521D] transition-colors"><label className="text-[12px] font-medium text-gray-500 mb-1 uppercase tracking-wider">Descrição da Ação em Massa</label><input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full text-[14px] text-gray-900 outline-none bg-transparent" /></div>
            </div>
            <div className="flex gap-10 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
              <div className="flex flex-col flex-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Início</label><span className="text-sm font-bold text-slate-700">{startDate}</span></div>
              <div className="flex flex-col flex-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Término</label><span className="text-sm font-bold text-slate-700">{endDate}</span></div>
              <div className="flex flex-col flex-1"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Dispositivos</label><span className="text-sm font-black text-blue-600">{selectedDevices.length}</span></div>
            </div>
            <div className="relative w-full border border-gray-200 rounded-xl bg-white overflow-hidden flex flex-col shadow-sm">
              <div className="px-5 pt-4 pb-1 text-[13px] font-medium text-gray-500">Payload</div>
              <div className="w-full h-[240px] px-8 pb-6 pt-2"><textarea value={payload} onChange={(e) => setPayload(e.target.value)} className="w-full h-full bg-transparent border-none outline-none resize-none text-gray-800 font-mono text-[14px] leading-relaxed [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#9CA3AF] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-4 [&::-webkit-scrollbar-thumb]:border-white" /></div>
            </div>
            <div className="w-full bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] overflow-hidden border border-gray-100">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#163645] text-white">
                  <tr><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Número de série</th><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Apelido</th><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Modelo</th><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Fabricante</th><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Versão do firmware</th><th className="py-4 text-center text-[11px] font-bold tracking-wider uppercase w-1/6">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tableData.filter(d => selectedDevices.includes(d.id)).map(device => (
                    <tr key={device.id} className="bg-white hover:bg-gray-50 transition-colors"><td className="py-5 px-2 text-center text-[14px] text-gray-800 font-medium">{device.serial}</td><td className="py-5 px-2 text-center text-[14px] text-gray-800">{device.apelido}</td><td className="py-5 px-2 text-center text-[14px] text-gray-800">{device.modelo}</td><td className="py-5 px-2 text-center text-[14px] text-gray-800 font-bold uppercase text-[10px] text-gray-400">{device.fabricante}</td><td className="py-5 px-2 text-center text-[14px] text-gray-800">{device.firmware}</td><td className="py-5 px-2 text-center"><StatusBadge status={device.status as any} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="w-full flex items-center justify-between mt-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <button onClick={() => setCurrentStep(3)} className="flex items-center gap-2 font-bold text-[13px] uppercase tracking-widest text-[#C8521D] hover:opacity-80 transition-opacity"><ArrowLeftIcon size={20} /> Voltar</button>
              <div className="text-[13px] text-gray-800 font-bold uppercase tracking-widest">Dispositivos Selecionados: <span className="text-[#C8521D] ml-2 text-lg font-black">{selectedDevices.length}</span></div>
              <button onClick={() => setShowConfirmModal(true)} className="flex items-center gap-2 font-black text-[13px] uppercase tracking-widest px-8 py-3.5 rounded-2xl hover:opacity-90 transition-all bg-[#F4DED3] text-[#C8521D] shadow-lg shadow-[#C8521D]/10">Finalizar Ação <CheckIcon size={20} /></button>
            </footer>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight leading-snug">Ações em massa</h1>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-0.5">Execução de tarefas em múltiplos dispositivos simultaneamente</p>
        </div>
        <button onClick={() => setIsCreating(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer"><PlusIcon size={18} /> Criar nova ação</button>
      </div>

      {actions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300"><LayersIcon size={32} /></div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Nenhuma ação encontrada</h3>
            <p className="text-sm text-slate-500 max-w-xs">Você ainda não programou nenhuma execução em massa. Clique em "Criar nova ação" para começar.</p>
          </div>
          <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 px-4 py-2.5 rounded-xl mt-2 cursor-default"><InfoIcon size={16} className="text-blue-500" /><span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Aguardando novas operações</span></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 animate-in slide-in-from-bottom-4 duration-500">
          {actions.map((action) => (
            <div key={action.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-blue-500/30 transition-all group">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0"><PlayIcon size={24} /></div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{action.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{action.description || 'Sem descrição'}</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-8">
                  <div className="flex flex-col"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tipo</span><span className="text-xs font-bold text-slate-700">{action.type}</span></div>
                  <div className="flex flex-col"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Dispositivos</span><span className="text-xs font-bold text-blue-600">{action.devicesCount}</span></div>
                  <div className="flex flex-col"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Início</span><div className="flex items-center gap-1.5 text-xs font-bold text-slate-700"><ClockIcon size={12} className="text-slate-400" />{action.start}</div></div>
                  <div className="flex flex-col items-end"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</span><StatusBadge status={action.status as any} /></div>
                </div>

                <button className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"><ArrowRightIcon size={20} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AcoesEmMassa;
