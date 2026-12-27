import * as React from 'react';
import { createContext, useState, useContext } from 'react';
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
    };

    return (
        <AuthContext.Provider value={{ user, login, signup, logout, isLoading }}>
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
