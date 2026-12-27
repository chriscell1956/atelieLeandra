import * as React from 'react';
import { createContext, useState, useContext } from 'react';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { apiRequest, getToken, setToken } from '../lib/api';

interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'user';
}

interface AuthContextType {
    user: User | null;
    login: (email: string, password: string) => Promise<boolean | string>;
    loginWithGoogle: () => Promise<{ ok: boolean; user?: User; error?: string }>;
    signup: (name: string, email: string, password: string, phone: string) => Promise<boolean | string>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    React.useEffect(() => {
        const token = getToken();
        if (!token) {
            setIsLoading(false);
            return;
        }
        apiRequest<{ user: User | null }>('/auth/me')
            .then((res) => {
                setUser(res.user);
            })
            .catch(() => {
                setToken(null);
                setUser(null);
            })
            .finally(() => setIsLoading(false));
    }, []);

    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const res = await apiRequest<{ user: User; token: string }>('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email: email.trim(), password }),
            });
            setToken(res.token);
            setUser(res.user);
            setIsLoading(false);
            return true;
        } catch (err: any) {
            setIsLoading(false);
            return err?.message || 'Credenciais inválidas';
        }
    };

    const loginWithGoogle = async () => {
        setIsLoading(true);
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const idToken = await result.user.getIdToken();
            const res = await apiRequest<{ user: User; token: string }>('/auth/firebase', {
                method: 'POST',
                body: JSON.stringify({
                    idToken,
                    name: result.user.displayName || 'Usuário',
                }),
            });
            setToken(res.token);
            setUser(res.user);
            setIsLoading(false);
            return { ok: true, user: res.user };
        } catch (err: any) {
            setIsLoading(false);
            const msg = err?.code === 'auth/operation-not-allowed'
                ? 'Login com Google ainda não foi ativado no painel do Firebase.'
                : err?.code === 'auth/unauthorized-domain'
                ? 'Adicione este domínio em Domínios Autorizados no Firebase Authentication.'
                : err?.message || 'Não foi possível entrar com o Google.';
            return { ok: false, error: msg };
        }
    };

    const signup = async (name: string, email: string, password: string, phone: string) => {
        setIsLoading(true);
        try {
            const res = await apiRequest<{ user: User; token: string }>('/auth/signup', {
                method: 'POST',
                body: JSON.stringify({ name, email: email.trim(), password, phone }),
            });
            setToken(res.token);
            setUser(res.user);
            setIsLoading(false);
            return true;
        } catch (err: any) {
            setIsLoading(false);
            return err?.message || 'Erro ao criar conta';
        }
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        signOut(auth).catch(() => {});
    };

    return (
        <AuthContext.Provider value={{ user, login, loginWithGoogle, signup, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
