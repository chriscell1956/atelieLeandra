import * as React from 'react';
import { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../lib/api';

export interface CarouselSlide {
    id: string | number;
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
            const list = await apiRequest<CarouselSlide[]>('/slides');
            setSlides(list);
        } catch (err) {
            console.error('Error fetching slides:', err);
        }
    };

    const updateSlide = async (id: string | number, data: Partial<CarouselSlide>) => {
        try {
            await apiRequest(`/slides/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            });
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao atualizar slide: ' + (err?.message || 'Erro desconhecido'));
        }
    };

    const addSlide = async (data: Omit<CarouselSlide, 'id'>) => {
        try {
            await apiRequest('/slides', {
                method: 'POST',
                body: JSON.stringify(data),
            });
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao adicionar slide: ' + (err?.message || 'Erro desconhecido'));
        }
    };

    const removeSlide = async (id: string | number) => {
        try {
            await apiRequest(`/slides/${id}`, { method: 'DELETE' });
            await fetchSlides();
        } catch (err: any) {
            alert('Erro ao remover slide: ' + (err?.message || 'Erro desconhecido'));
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
