import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, DollarSign, Edit2, Loader2, MessageCircle, Package, Plus, Trash2, Truck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api';

interface Order {
    id: string;
    customer_name: string;
    customer_phone: string;
    items_summary: string;
    total_amount: number;
    paid_amount: number;
    status: 'orcamento' | 'producao' | 'pronto' | 'enviado' | 'entregue' | 'cancelado';
    delivery_type: 'correios' | 'retirada' | 'entrega';
    tracking_code: string;
    due_date?: string | null;
    notes?: string;
    created_at: string;
}

const STATUS_LABELS: Record<Order['status'], { label: string; color: string }> = {
    orcamento: { label: 'Orçamento', color: 'bg-gray-100 text-gray-800' },
    producao: { label: 'Em Produção', color: 'bg-amber-100 text-amber-800' },
    pronto: { label: 'Pronto', color: 'bg-blue-100 text-blue-800' },
    enviado: { label: 'Enviado (Correios)', color: 'bg-purple-100 text-purple-800' },
    entregue: { label: 'Entregue', color: 'bg-green-100 text-green-800' },
    cancelado: { label: 'Cancelado', color: 'bg-red-100 text-red-800' },
};

const emptyForm = {
    customer_name: '',
    customer_phone: '',
    items_summary: '',
    total_amount: '',
    paid_amount: '0',
    status: 'orcamento' as Order['status'],
    delivery_type: 'correios' as Order['delivery_type'],
    tracking_code: '',
    due_date: '',
    notes: '',
};

export const OrdersManager: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>('todos');
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const list = await apiRequest<Order[]>('/orders');
            setOrders(list);
        } catch (err) {
            console.error('Erro ao carregar pedidos:', err);
        }
        setLoading(false);
    };

    const openNew = () => {
        setEditingId(null);
        setForm(emptyForm);
        setShowModal(true);
    };

    const openEdit = (order: Order) => {
        setEditingId(order.id);
        setForm({
            customer_name: order.customer_name,
            customer_phone: order.customer_phone || '',
            items_summary: order.items_summary,
            total_amount: String(order.total_amount || ''),
            paid_amount: String(order.paid_amount || 0),
            status: order.status,
            delivery_type: order.delivery_type || 'correios',
            tracking_code: order.tracking_code || '',
            due_date: order.due_date || '',
            notes: order.notes || '',
        });
        setShowModal(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.customer_name.trim() || !form.items_summary.trim()) return;
        setIsSaving(true);
        try {
            const payload = {
                ...form,
                total_amount: parseFloat((form.total_amount || '0').replace(',', '.')) || 0,
                paid_amount: parseFloat((form.paid_amount || '0').replace(',', '.')) || 0,
                due_date: form.due_date || null,
            };
            if (editingId) {
                await apiRequest(`/orders/${editingId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                });
            } else {
                await apiRequest('/orders', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                });
            }
            setShowModal(false);
            await fetchOrders();
        } catch (err: any) {
            alert('Erro ao salvar pedido: ' + (err?.message || 'Erro desconhecido'));
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Excluir este pedido?')) return;
        try {
            await apiRequest(`/orders/${id}`, { method: 'DELETE' });
            await fetchOrders();
        } catch (err: any) {
            alert('Erro ao excluir: ' + (err?.message || 'Erro desconhecido'));
        }
    };

    const sendToCashFlow = async (order: Order) => {
        const remaining = Math.max(0, order.total_amount - order.paid_amount);
        const suggested = remaining > 0 ? remaining : order.total_amount;
        const input = window.prompt(
            `Qual valor deseja lançar como ENTRADA no Fluxo de Caixa para ${order.customer_name}?`,
            suggested.toFixed(2)
        );
        if (!input) return;
        const val = parseFloat(input.replace(',', '.'));
        if (!val || val <= 0) return;

        try {
            await apiRequest('/cash-flow', {
                method: 'POST',
                body: JSON.stringify({
                    type: 'entrada',
                    category: 'Venda / Encomenda',
                    description: `Pedido: ${order.customer_name} (${order.items_summary.slice(0, 40)})`,
                    amount: val,
                    entry_date: new Date().toISOString().slice(0, 10),
                    payment_method: 'Pix',
                    order_id: order.id,
                }),
            });
            // Atualiza o valor pago no pedido automaticamente
            await apiRequest(`/orders/${order.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    ...order,
                    paid_amount: Math.min(order.total_amount, (order.paid_amount || 0) + val),
                }),
            });
            await fetchOrders();
            alert('Entrada registrada no Fluxo de Caixa com sucesso!');
        } catch (err: any) {
            alert('Erro ao lançar no caixa: ' + (err?.message || 'Erro desconhecido'));
        }
    };

    const openWhatsApp = (order: Order, template: 'cobranca' | 'pronto' | 'rastreio') => {
        const digits = (order.customer_phone || '').replace(/\D/g, '');
        const phone = digits ? (digits.startsWith('55') ? digits : `55${digits}`) : '';
        const remaining = Math.max(0, order.total_amount - order.paid_amount);

        let text = '';
        if (template === 'cobranca') {
            text =
                `Olá ${order.customer_name}! Tudo bem? Aqui é do *Ateliê Leandra Ribeiro*.\n\n` +
                `Resumo da sua encomenda: *${order.items_summary}*\n` +
                `Valor total: R$ ${order.total_amount.toFixed(2)}\n` +
                (order.paid_amount > 0 ? `Já pago: R$ ${order.paid_amount.toFixed(2)}\n` : '') +
                `*Valor pendente: R$ ${remaining.toFixed(2)}*\n\n` +
                `Assim que fizer o pagamento via Pix, me envie o comprovante por aqui para seguirmos com o envio/produção. Obrigada!`;
        } else if (template === 'pronto') {
            text =
                `Olá ${order.customer_name}! Boa notícia do *Ateliê Leandra Ribeiro* ✨\n\n` +
                `Sua encomenda (*${order.items_summary}*) já está *prontinha*!\n` +
                (remaining > 0 ? `Falta apenas o acerto de R$ ${remaining.toFixed(2)} para combinarmos a entrega/envio.` : `Podemos combinar a entrega/envio!`);
        } else {
            text =
                `Olá ${order.customer_name}! Sua encomenda do *Ateliê Leandra Ribeiro* foi postada nos Correios! 📦\n\n` +
                `Código de rastreio: *${order.tracking_code || 'A confirmar'}*\n` +
                `Você pode acompanhar em: https://rastreamento.correios.com.br/`;
        }

        const url = phone
            ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
            : `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    };

    const filtered = statusFilter === 'todos' ? orders : orders.filter((o) => o.status === statusFilter);

    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link to="/admin" className="p-2 bg-wood-200 text-wood-800 rounded-full hover:bg-wood-300 transition-colors">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-wood-900">Pedidos e Encomendas</h1>
                        <p className="text-sm text-wood-600">Gerencie clientes, cobranças no WhatsApp e envios pelos Correios</p>
                    </div>
                </div>
                <button
                    onClick={openNew}
                    className="flex items-center justify-center gap-2 bg-green-600 text-white px-5 py-3 rounded-lg hover:bg-green-700 font-bold shadow"
                >
                    <Plus size={20} />
                    <span>Novo Pedido</span>
                </button>
            </div>

            {/* Filtros de Status */}
            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => setStatusFilter('todos')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border ${statusFilter === 'todos' ? 'bg-wood-800 text-gold-400 border-wood-800' : 'bg-white text-wood-700 border-wood-200'}`}
                >
                    Todos ({orders.length})
                </button>
                {(Object.keys(STATUS_LABELS) as Order['status'][]).map((st) => (
                    <button
                        key={st}
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border ${statusFilter === st ? 'bg-wood-800 text-gold-400 border-wood-800' : 'bg-white text-wood-700 border-wood-200'}`}
                    >
                        {STATUS_LABELS[st].label}
                    </button>
                ))}
            </div>

            {/* Lista de Pedidos */}
            {loading ? (
                <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-gold-500" size={32} /></div>
            ) : filtered.length === 0 ? (
                <div className="bg-white rounded-xl p-10 text-center text-gray-500 border border-wood-200">
                    <Package size={40} className="mx-auto mb-3 text-wood-300" />
                    <p>Nenhum pedido cadastrado neste filtro ainda.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filtered.map((order) => {
                        const remaining = Math.max(0, order.total_amount - order.paid_amount);
                        const st = STATUS_LABELS[order.status] || STATUS_LABELS.orcamento;
                        return (
                            <div key={order.id} className="bg-white rounded-xl shadow-sm border border-wood-200 p-5 flex flex-col justify-between gap-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-start gap-2">
                                        <div>
                                            <h3 className="font-bold text-lg text-wood-900">{order.customer_name}</h3>
                                            {order.customer_phone && (
                                                <p className="text-xs text-gray-500">WhatsApp: {order.customer_phone}</p>
                                            )}
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${st.color}`}>
                                            {st.label}
                                        </span>
                                    </div>

                                    <p className="text-sm text-wood-800 bg-wood-50 p-3 rounded-lg border border-wood-100">
                                        {order.items_summary}
                                    </p>

                                    <div className="flex flex-wrap gap-4 text-xs text-gray-600 pt-1">
                                        <span><strong>Total:</strong> R$ {order.total_amount.toFixed(2)}</span>
                                        <span><strong>Pago:</strong> R$ {order.paid_amount.toFixed(2)}</span>
                                        <span className={remaining > 0 ? 'text-red-600 font-bold' : 'text-green-700 font-bold'}>
                                            {remaining > 0 ? `Resta: R$ ${remaining.toFixed(2)}` : 'Quitado ✓'}
                                        </span>
                                        {order.due_date && (
                                            <span><strong>Prazo:</strong> {new Date(order.due_date + 'T12:00:00').toLocaleDateString('pt-BR')}</span>
                                        )}
                                    </div>

                                    {order.tracking_code && (
                                        <p className="text-xs text-purple-700 font-semibold flex items-center gap-1">
                                            <Truck size={14} /> Rastreio: {order.tracking_code}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-wrap gap-2 pt-3 border-t border-wood-100">
                                    <button
                                        onClick={() => openWhatsApp(order, 'cobranca')}
                                        className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold hover:bg-green-700 flex items-center gap-1"
                                    >
                                        <MessageCircle size={14} /> Cobrar
                                    </button>
                                    <button
                                        onClick={() => openWhatsApp(order, 'pronto')}
                                        className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 flex items-center gap-1"
                                    >
                                        <CheckCircle2 size={14} /> Pronto
                                    </button>
                                    {order.tracking_code && (
                                        <button
                                            onClick={() => openWhatsApp(order, 'rastreio')}
                                            className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 flex items-center gap-1"
                                        >
                                            <Truck size={14} /> Enviar Rastreio
                                        </button>
                                    )}
                                    <button
                                        onClick={() => sendToCashFlow(order)}
                                        className="px-3 py-1.5 bg-gold-500 text-wood-900 rounded-lg text-xs font-bold hover:bg-gold-600 flex items-center gap-1"
                                    >
                                        <DollarSign size={14} /> Lançar Caixa
                                    </button>
                                    <div className="ml-auto flex gap-1">
                                        <button onClick={() => openEdit(order)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                                            <Edit2 size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(order.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal Criar / Editar Pedido */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-xl">
                        <div className="flex justify-between items-center p-5 border-b border-wood-100">
                            <h2 className="text-xl font-bold text-wood-900">{editingId ? 'Editar Pedido' : 'Novo Pedido'}</h2>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
                        </div>
                        <form id="order-form" onSubmit={handleSave} className="p-5 space-y-3 overflow-y-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Nome do Cliente *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.customer_name}
                                        onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">WhatsApp</label>
                                    <input
                                        type="text"
                                        value={form.customer_phone}
                                        onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                                        placeholder="Ex: (18) 99999-9999"
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-wood-700 mb-1">Itens da Encomenda *</label>
                                <textarea
                                    required
                                    rows={3}
                                    value={form.items_summary}
                                    onChange={(e) => setForm({ ...form, items_summary: e.target.value })}
                                    placeholder="Ex: 2 Caixas Padrinhos em linho bege com monograma dourado"
                                    className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Valor Total (R$)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={form.total_amount}
                                        onChange={(e) => setForm({ ...form, total_amount: e.target.value })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Já Pago / Sinal (R$)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={form.paid_amount}
                                        onChange={(e) => setForm({ ...form, paid_amount: e.target.value })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Status</label>
                                    <select
                                        value={form.status}
                                        onChange={(e) => setForm({ ...form, status: e.target.value as Order['status'] })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm bg-white"
                                    >
                                        {(Object.keys(STATUS_LABELS) as Order['status'][]).map((st) => (
                                            <option key={st} value={st}>{STATUS_LABELS[st].label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Entrega</label>
                                    <select
                                        value={form.delivery_type}
                                        onChange={(e) => setForm({ ...form, delivery_type: e.target.value as Order['delivery_type'] })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm bg-white"
                                    >
                                        <option value="correios">Correios</option>
                                        <option value="retirada">Retirada no Ateliê</option>
                                        <option value="entrega">Entrega Local</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Código de Rastreio</label>
                                    <input
                                        type="text"
                                        value={form.tracking_code}
                                        onChange={(e) => setForm({ ...form, tracking_code: e.target.value })}
                                        placeholder="Ex: AA123456789BR"
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-wood-700 mb-1">Prazo de Entrega</label>
                                    <input
                                        type="date"
                                        value={form.due_date}
                                        onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                                        className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                                    />
                                </div>
                            </div>
                        </form>
                        <div className="p-4 border-t border-wood-100 flex justify-end gap-2">
                            <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-600 font-semibold">Cancelar</button>
                            <button
                                type="submit"
                                form="order-form"
                                disabled={isSaving}
                                className="px-6 py-2 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:opacity-60"
                            >
                                {isSaving ? 'Salvando...' : 'Salvar Pedido'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
