import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login, loginWithGoogle, isLoading } = useAuth();
    const navigate = useNavigate();

    const handleGoogleLogin = async () => {
        setError('');
        const res = await loginWithGoogle();
        if (res.ok) {
            navigate(res.user?.role === 'admin' ? '/admin' : '/');
        } else {
            setError(res.error || 'Erro ao entrar com Google');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const success = await login(email, password);
        if (success === true) {
            if (email.trim().toLowerCase() === 'leandraribeiro.lr.lr@gmail.com') {
                navigate('/admin');
            } else {
                navigate('/');
            }
        } else {
            setError(typeof success === 'string' ? success : 'Credenciais inválidas');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-wood-800 to-wood-600 p-4">
            <div className="bg-wood-50 p-6 md:p-8 rounded-lg shadow-2xl w-full max-w-md border-2 border-wood-400">
                <h2 className="text-3xl font-bold text-wood-800 text-center mb-2 font-serif">Entrar na Conta</h2>
                <p className="text-sm text-wood-600 text-center mb-8">Acesse sua conta de cliente ou área do ateliê</p>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-wood-700 font-bold mb-2" htmlFor="email">
                            E-mail
                        </label>
                        <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 border border-wood-300 rounded focus:outline-none focus:ring-2 focus:ring-wood-500 bg-wood-100"
                            placeholder="seu@email.com"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-wood-700 font-bold mb-2" htmlFor="password">
                            Senha
                        </label>
                        <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 border border-wood-300 rounded focus:outline-none focus:ring-2 focus:ring-wood-500 bg-wood-100"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-b from-wood-600 to-wood-700 text-white font-bold py-3 px-4 rounded hover:from-wood-700 hover:to-wood-800 transition duration-300 shadow-md uppercase tracking-wider"
                    >
                        {isLoading ? 'Entrando...' : 'Entrar'}
                    </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                    <div className="h-px bg-wood-200 flex-1" />
                    <span className="text-xs text-wood-500 uppercase font-semibold">ou</span>
                    <div className="h-px bg-wood-200 flex-1" />
                </div>

                <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="w-full bg-white border border-wood-300 text-wood-800 font-semibold py-2.5 px-4 rounded hover:bg-wood-100 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>Entrar com Google</span>
                </button>

                <div className="mt-6 text-center space-y-2">
                    <p className="text-sm">Não tem conta? <Link to="/cadastro" className="text-wood-800 font-bold hover:underline">Cadastre-se</Link></p>
                    <Link to="/" className="text-wood-600 hover:underline text-sm font-semibold block">Voltar para o site</Link>
                </div>
            </div>
        </div>
    );
};
