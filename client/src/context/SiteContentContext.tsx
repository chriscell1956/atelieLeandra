import * as React from 'react';
import { createContext, useContext, useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface CarouselSlide {
    id: string;
    title: string;
    subtitle: string;
    image: string;
    button_text: string;
    link?: string;
    created_at?: string;
}

interface SiteContentContextType {
    slides: CarouselSlide[];
    updateSlide: (id: string | number, data: Partial<CarouselSlide>) => Promise<void>;
    addSlide: (data: Omit<CarouselSlide, 'id'>) => Promise<void>;
    removeSlide: (id: string | number) => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextType | undefined>(undefined);

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [slides, setSlides] = useState<CarouselSlide[]>([]);

    useEffect(() => {
        fetchSlides();
    }, []);

    const fetchSlides = async () => {
        try {
            const q = query(collection(db, 'carousel_slides'), orderBy('created_at', 'asc'));
            const snap = await getDocs(q);
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CarouselSlide));
            setSlides(list);
        } catch (err) {
            console.error('Error fetching slides:', err);
        }
    };

    const updateSlide = async (id: string | number, data: Partial<CarouselSlide>) => {
        try {
            await updateDoc(doc(db, 'carousel_slides', String(id)), data as Record<string, unknown>);
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao atualizar slide: ' + (err?.message || 'Erro desconhecido'));
            console.error('Firestore error updating slide:', err);
        }
    };

    const addSlide = async (data: Omit<CarouselSlide, 'id'>) => {
        try {
            await addDoc(collection(db, 'carousel_slides'), {
                ...data,
                created_at: new Date().toISOString(),
            });
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao adicionar slide: ' + (err?.message || 'Erro desconhecido'));
            console.error('Firestore error adding slide:', err);
        }
    };

    const removeSlide = async (id: string | number) => {
        try {
            await deleteDoc(doc(db, 'carousel_slides', String(id)));
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao remover slide: ' + (err?.message || 'Erro desconhecido'));
            console.error('Firestore error removing slide:', err);
        }
    };

    return (
        <SiteContentContext.Provider value={{ slides, updateSlide, addSlide, removeSlide }}>
            {children}
        </SiteContentContext.Provider>
    );
};

export const useSiteContent = () => {
    const context = useContext(SiteContentContext);
    if (!context) {
        throw new Error('useSiteContent must be used within a SiteContentProvider');
    }
    return context;
};
