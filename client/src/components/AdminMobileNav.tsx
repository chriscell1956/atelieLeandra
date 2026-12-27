import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
    BookOpen,
    DollarSign,
    Home,
    LayoutDashboard,
    ListTodo,
    Menu,
    Package,
    Power,
    ShoppingCart,
    X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminMobileNav: React.FC = () => {
    const location = useLocation();
    const { logout } = useAuth();
    const [showMore, setShowMore] = useState(false);

    if (!location.pathname.startsWith('/admin')) return null;

    const isActive = (path: string) =>
        path === '/admin'
            ? location.pathname === '/admin'
            : location.pathname.startsWith(path);

    const navItems = [
        { to: '/admin', label: 'Painel', icon: LayoutDashboard },
        { to: '/admin/pedidos', label: 'Pedidos', icon: ShoppingCart },
        { to: '/admin/financeiro', label: 'Caixa', icon: DollarSign },
        { to: '/admin/produtos', label: 'Produtos', icon: Package },
    ];

    return (
        <>
            {/* Drawer / Sheet "Mais" */}
            {showMore && (
                <div className="md:hidden fixed inset-0 z-50 bg-black/50 flex items-end" onClick={() => setShowMore(false)}>
                    <div
                        className="w-full bg-white rounded-t-2xl p-5 pb-8 space-y-3 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between pb-2 border-b border-wood-100">
                            <span className="font-bold text-wood-900 text-base">Mais opções do Ateliê</span>
                            <button onClick={() => setShowMore(false)} className="p-1.5 rounded-full text-wood-500 hover:bg-wood-100">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Link
                                to="/admin/insumos"
                                onClick={() => setShowMore(false)}
                                className="flex items-center gap-3 p-3.5 rounded-xl bg-wood-50 border border-wood-200 text-wood-900 font-semibold text-sm active:scale-95 transition"
                            >
                                <BookOpen size={20} className="text-gold-600 shrink-0" />
                                <span>Insumos e Notas</span>
                            </Link>
                            <Link
                                to="/admin/lista-compras"
                                onClick={() => setShowMore(false)}
                                className="flex items-center gap-3 p-3.5 rounded-xl bg-wood-50 border border-wood-200 text-wood-900 font-semibold text-sm active:scale-95 transition"
                            >
                                <ListTodo size={20} className="text-gold-600 shrink-0" />
                                <span>Lembretes</span>
                            </Link>
                            <Link
                                to="/"
                                onClick={() => setShowMore(false)}
                                className="flex items-center gap-3 p-3.5 rounded-xl bg-wood-50 border border-wood-200 text-wood-900 font-semibold text-sm active:scale-95 transition"
                            >
                                <Home size={20} className="text-wood-600 shrink-0" />
                                <span>Ver Loja</span>
                            </Link>
                            <button
                                onClick={() => {
                                    setShowMore(false);
                                    logout();
                                }}
                                className="flex items-center gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold text-sm active:scale-95 transition"
                            >
                                <Power size={20} className="shrink-0" />
                                <span>Sair</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Barra Inferior Estilo Aplicativo */}
            <nav
                aria-label="Navegação do aplicativo"
                className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-wood-900/95 backdrop-blur border-t border-wood-700 px-1 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.18)]"
            >
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.to);
                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl min-w-[60px] transition active:scale-95 ${
                                active ? 'text-gold-400 bg-wood-800' : 'text-wood-200 hover:text-white'
                            }`}
                        >
                            <Icon size={20} />
                            <span className="text-[11px] font-semibold mt-0.5">{item.label}</span>
                        </Link>
                    );
                })}
                <button
                    type="button"
                    onClick={() => setShowMore(true)}
                    className="flex flex-col items-center justify-center py-1 px-2 rounded-xl min-w-[60px] text-wood-200 hover:text-white active:scale-95 transition"
                >
                    <Menu size={20} />
                    <span className="text-[11px] font-semibold mt-0.5">Mais</span>
                </button>
            </nav>
        </>
    );
};
