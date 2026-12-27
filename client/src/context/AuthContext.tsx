import * as React from 'react';
import { createContext, useState, useContext } from 'react';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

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

const ADMIN_EMAIL = 'leandraribeiro.lr.lr@gmail.com';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchUserProfile = async (firebaseUser: import('firebase/auth').User) => {
        let name = firebaseUser.displayName || '';

        if (!name) {
            try {
                const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
                if (snap.exists()) {
                    name = snap.data().name || '';
                }
            } catch (err) {
                console.error('Error loading user profile:', err);
            }
        }

        const email = firebaseUser.email || '';
        setUser({
            id: firebaseUser.uid,
            email,
            name: name || 'Usuário',
            role: email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'user',
        });
    };

    React.useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                await fetchUserProfile(firebaseUser);
            } else {
                setUser(null);
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const login = async (email: string, password: string) => {
        setIsLoading(true);
        try {
            const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
            setIsLoading(false);
            return !!cred.user;
        } catch (err: any) {
            setIsLoading(false);
            return err?.message || 'Credenciais inválidas';
        }
    };

    const signup = async (name: string, email: string, password: string, phone: string) => {
        setIsLoading(true);
        try {
            const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
            await updateProfile(cred.user, { displayName: name });
            await setDoc(doc(db, 'users', cred.user.uid), {
                id: cred.user.uid,
                email: email.trim(),
                name,
                phone,
                created_at: new Date().toISOString(),
            });
            setIsLoading(false);
            return true;
        } catch (err: any) {
            setIsLoading(false);
            return err?.message || 'Erro ao criar conta';
        }
    };

    const logout = async () => {
        await signOut(auth);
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
