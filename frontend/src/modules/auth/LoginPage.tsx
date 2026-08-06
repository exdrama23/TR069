import { useState, createElement, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, Loader2 } from 'lucide-react';
import '@google/model-viewer';
import { useAuth } from '.';
import { api } from '../../shared';
import { useToast } from '../../hooks/useToast';

function RouterModelViewer() {
  return createElement('model-viewer', {
    src: '/design/3D/router_with_antennas.glb',
    alt: 'Router 3D',
    className: 'h-full w-full',
    'camera-controls': true,
    'interaction-prompt': 'none',
    'shadow-intensity': '0.8',
    exposure: '1',
    'camera-orbit': '155deg 72deg 2.35m',
    'disable-zoom': true,
    'disable-pan': true,
    loading: 'eager',
  } as React.HTMLAttributes<HTMLElement>);
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password, lembreMe: rememberMe });
      login(response.data.user);
      addToast('success', 'Bem-vindo de volta!', 'Autenticação realizada com sucesso.');
      navigate('/dashboard');
    } catch (error: unknown) {
      const data = (error as { response?: { data?: { message?: string; error?: { code?: string; details?: unknown } } } })?.response?.data;
      const message = data?.message || 'Credenciais inválidas.';
      addToast('error', 'Erro ao entrar', message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full font-sans bg-white text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Logo no Canto */}
      <div className="fixed -top-14 right-6 z-50 pointer-events-none">
        <img
          src="https://res.cloudinary.com/dtskn1ns3/image/upload/v1778508775/Logomarca_AE_g9aedb.png"
          alt="ACESSO"
          className="h-56 w-auto object-contain"
        />
      </div>
      
      {/* ================= LADO ESQUERDO (BRANDING) ================= */}
      <div 
        className="hidden lg:flex w-[45%] p-12 flex-col justify-between relative overflow-visible"
        style={{
          backgroundImage: 'url(https://res.cloudinary.com/dtskn1ns3/image/upload/v1778519731/background3_wjboup.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* Elementos Decorativos de Fundo (Simulando o ambiente 3D) */}
        {/* <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" /> */}


        <div className="absolute top-24 md:top-28 lg:top-42 2xl:top-72 left-12 z-30 flex flex-col items-start gap-3 max-w-137.5">
          
          <p className="px-4 py-8 text-sm font-semibold leading-relaxed text-slate-100 drop-shadow-lg">
            Bem-vindo ao Sistema de Gerenciamento Avançado ACESSO.NET
            Este portal é a interface oficial de nossa operação técnica (NOC). Através de nossa arquitetura centralizada e integração com o protocolo TR-069 Mantenha suas credenciais seguras e bom trabalho!
          </p>
        </div>

        {/* Centro (Micro-copy + Ilustração Descrita) */}
        <div className="z-10 max-w-md -mt-14">
          

          {/* Modelo 3D local */}
          <div className="absolute top-1/2 right-0 z-20 h-65 w-65 md:h-24 md:w-24 lg:h-80 lg:w-80 2xl:h-130 2xl:w-130 -translate-y-1/2 translate-x-1/2 pointer-events-auto">
            <RouterModelViewer />
          </div>

        </div>

        {/* Depoimento (Social Proof) */}
        
      </div>

      {/* ================= LADO DIREITO (FORMULÁRIO) ================= */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 md:px-24 bg-white relative">
        <div className="w-full max-w-105 mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Fazer Login</h2>
            <p className="text-slate-500 text-sm">Insira suas credenciais para acessar seu workspace.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Input Email */}
            <div className="space-y-1.5 group">
              <label htmlFor="email" className="block text-[13px] font-semibold text-slate-700 group-focus-within:text-indigo-600 transition-colors">
                E-mail Profissional
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@suaempresa.com"
                  className="w-full pl-11 pr-4 py-3 h-13 bg-white border border-slate-200 rounded-xl text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 hover:border-slate-300 disabled:opacity-50"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Input Senha */}
            <div className="space-y-1.5 group">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="block text-[13px] font-semibold text-slate-700 group-focus-within:text-indigo-600 transition-colors">
                  Senha
                </label>
                <button 
                  type="button" 
                  className="text-[13px] font-semibold text-indigo-600 hover:text-indigo-700 transition-colors outline-none focus-visible:underline cursor-pointer"
                >
                  Esqueceu a senha?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 transition-colors group-focus-within:text-indigo-500" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-12 py-3 h-13 bg-white border border-slate-200 rounded-xl text-base text-slate-900 placeholder:text-slate-400 transition-all duration-200 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 hover:border-slate-300 disabled:opacity-50"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors outline-none focus-visible:text-indigo-600 rounded-sm cursor-pointer"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* CTA Secundário: Permanecer Logado */}
            <div className="flex items-center gap-2 pt-1 pb-2">
              <input type="checkbox" id="remember" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer" />
              <label htmlFor="remember" className="text-sm text-slate-600 cursor-pointer">Lembrar de mim por 7 dias</label>
            </div>

            {/* Main CTA */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-13 mt-2 bg-[#b40505] hover:bg-[#ff294f] text-white rounded-xl text-base font-semibold shadow-lg shadow-[#ff5757]/25 transition-all duration-200 hover:shadow-xl active:translate-y-0 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-70 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Autenticando...</span>
                </>
              ) : (
                'Entrar na plataforma'
              )}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
