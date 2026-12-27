import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowDownCircle, ArrowUpCircle, DollarSign, FileText, Loader2, Plus, Trash2, Upload, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, uploadImage } from '../../lib/api';

interface CashFlowEntry {
    id: string;
    type: 'entrada' | 'saida';
    category: string;
    description: string;
    amount: number;
    entry_date: string;
    payment_method: string;
    receipt_url?: string | null;
    created_at: string;
}

const CATEGORIES_ENTRADA = ['Venda / Encomenda', 'Sinal de Pedido', 'Outros'];
const CATEGORIES_SAIDA = ['Compra de Material', 'Frete / Correios', 'Embalagem', 'Energia / Internet', 'Outros'];

export const CashFlowManager: React.FC = () => {
    const [entries, setEntries] = useState<CashFlowEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [monthFilter, setMonthFilter] = useState(() => new Date().toISOString().slice(0, 7));

    // Form state
    const [type, setType] = useState<'entrada' | 'saida'>('entrada');
    const [category, setCategory] = useState('Venda / Encomenda');
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [paymentMethod, setPaymentMethod] = useState('Pix');
    const [receiptUrl, setReceiptUrl] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchEntries();
    }, []);

    const fetchEntries = async () => {
        setLoading(true);
        try {
            const list = await apiRequest<CashFlowEntry[]>('/cash-flow');
            setEntries(list);
        } catch (err) {
            console.error('Erro ao carregar fluxo de caixa:', err);
        }
        setLoading(false);
    };

    const handleTypeChange = (nextType: 'entrada' | 'saida') => {
        setType(nextType);
        setCategory(nextType === 'entrada' ? CATEGORIES_ENTRADA[0] : CATEGORIES_SAIDA[0]);
    };

    const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        try {
            const url = await uploadImage(file);
            setReceiptUrl(url);
        } catch (err: any) {
            alert('Erro ao enviar comprovante: ' + (err?.message || 'Erro desconhecido'));
        } finally {
            setIsUploading(false);
        }
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!description.trim() || !amount) return;
        setIsSaving(true);
        try {
            await apiRequest('/cash-flow', {
                method: 'POST',
                body: JSON.stringify({
                    type,
                    category,
                    description: description.trim(),
                    amount: parseFloat(amount.replace(',', '.')),
                    entry_date: entryDate,
                    payment_method: paymentMethod,
                    receipt_url: receiptUrl || null,
                }),
            });
            setDescription('');
            setAmount('');
            setReceiptUrl('');
            await fetchEntries();
        } catch (err: any) {
            alert('Erro ao salvar lançamento: ' + (err?.message || 'Erro desconhecido'));
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Remover este lançamento do fluxo de caixa?')) return;
        try {
            await apiRequest(`/cash-flow/${id}`, { method: 'DELETE' });
            await fetchEntries();
        } catch (err: any) {
            alert('Erro ao excluir: ' + (err?.message || 'Erro desconhecido'));
        }
    };

    const filteredEntries = useMemo(() => {
        if (!monthFilter) return entries;
        return entries.filter((e) => (e.entry_date || '').startsWith(monthFilter));
    }, [entries, monthFilter]);

    const totals = useMemo(() => {
        const entradas = filteredEntries
            .filter((e) => e.type === 'entrada')
            .reduce((sum, e) => sum + e.amount, 0);
        const saidas = filteredEntries
            .filter((e) => e.type === 'saida')
            .reduce((sum, e) => sum + e.amount, 0);
        return { entradas, saidas, saldo: entradas - saidas };
    }, [filteredEntries]);

    const categories = type === 'entrada' ? CATEGORIES_ENTRADA : CATEGORIES_SAIDA;

    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link to="/admin" className="p-2 bg-wood-200 text-wood-800 rounded-full hover:bg-wood-300 transition-colors">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-wood-900">Fluxo de Caixa</h1>
                        <p className="text-sm text-wood-600">Controle simples de entradas, saídas e comprovantes do ateliê</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <label className="text-sm font-medium text-wood-700">Mês:</label>
                    <input
                        type="month"
                        value={monthFilter}
                        onChange={(e) => setMonthFilter(e.target.value)}
                        className="border border-wood-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                    {monthFilter && (
                        <button
                            onClick={() => setMonthFilter('')}
                            className="text-xs px-3 py-2 rounded-lg bg-wood-100 text-wood-700 hover:bg-wood-200 font-medium"
                        >
                            Ver Todos
                        </button>
                    )}
                </div>
            </div>

            {/* Cards de Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-green-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs uppercase font-bold text-green-700">Entradas</p>
                        <p className="text-2xl font-bold text-green-700 mt-1">R$ {totals.entradas.toFixed(2)}</p>
                    </div>
                    <ArrowUpCircle className="text-green-600" size={32} />
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-red-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs uppercase font-bold text-red-700">Saídas</p>
                        <p className="text-2xl font-bold text-red-700 mt-1">R$ {totals.saidas.toFixed(2)}</p>
                    </div>
                    <ArrowDownCircle className="text-red-600" size={32} />
                </div>
                <div className={`bg-white p-5 rounded-xl shadow-sm border flex items-center justify-between ${totals.saldo >= 0 ? 'border-gold-300' : 'border-red-300'}`}>
                    <div>
                        <p className="text-xs uppercase font-bold text-wood-700">Saldo do Período</p>
                        <p className={`text-2xl font-bold mt-1 ${totals.saldo >= 0 ? 'text-wood-900' : 'text-red-700'}`}>
                            R$ {totals.saldo.toFixed(2)}
                        </p>
                    </div>
                    <Wallet className="text-gold-500" size={32} />
                </div>
            </div>

            {/* Formulário de Novo Lançamento */}
            <form onSubmit={handleAdd} className="bg-white p-5 rounded-xl shadow-sm border border-wood-200 space-y-4">
                <h2 className="text-lg font-bold text-wood-800 flex items-center gap-2">
                    <DollarSign size={20} className="text-gold-500" />
                    Novo Lançamento
                </h2>

                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={() => handleTypeChange('entrada')}
                        className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-sm border transition ${
                            type === 'entrada'
                                ? 'bg-green-600 text-white border-green-600 shadow'
                                : 'bg-white text-wood-700 border-wood-200 hover:bg-green-50'
                        }`}
                    >
                        + Entrada (Recebimento)
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTypeChange('saida')}
                        className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-sm border transition ${
                            type === 'saida'
                                ? 'bg-red-600 text-white border-red-600 shadow'
                                : 'bg-white text-wood-700 border-wood-200 hover:bg-red-50'
                        }`}
                    >
                        - Saída (Gasto / Compra)
                    </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-wood-700 mb-1">Descrição *</label>
                        <input
                            type="text"
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={type === 'entrada' ? 'Ex: Encomenda Caixa Padrinhos - Maria' : 'Ex: Compra Papelão Cinza e Cola'}
                            className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-wood-700 mb-1">Valor (R$) *</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0,00"
                            className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-wood-700 mb-1">Categoria</label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full border border-wood-300 rounded-lg p-2.5 text-sm bg-white"
                        >
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-wood-700 mb-1">Data</label>
                        <input
                            type="date"
                            value={entryDate}
                            onChange={(e) => setEntryDate(e.target.value)}
                            className="w-full border border-wood-300 rounded-lg p-2.5 text-sm"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="border border-wood-300 rounded-lg px-3 py-2 text-sm bg-white"
                        >
                            <option value="Pix">Pix</option>
                            <option value="Dinheiro">Dinheiro</option>
                            <option value="Cartão">Cartão</option>
                            <option value="Transferência">Transferência</option>
                        </select>

                        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-wood-300 bg-wood-50 hover:bg-wood-100 cursor-pointer text-xs font-semibold text-wood-700">
                            {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                            <span>{receiptUrl ? 'Comprovante anexado ✓' : 'Anexar Nota / Comprovante'}</span>
                            <input type="file" accept="image/*,.pdf" onChange={handleUploadReceipt} className="hidden" />
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isSaving || isUploading}
                        className="px-6 py-2.5 bg-wood-800 text-gold-400 font-bold rounded-lg hover:bg-wood-700 disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                        <Plus size={18} />
                        <span>{isSaving ? 'Salvando...' : 'Registrar Lançamento'}</span>
                    </button>
                </div>
            </form>

            {/* Lista de Lançamentos */}
            <div className="bg-white rounded-xl shadow-sm border border-wood-200 overflow-hidden">
                <div className="p-4 border-b border-wood-100 flex justify-between items-center">
                    <h3 className="font-bold text-wood-800">Histórico de Movimentações</h3>
                    <span className="text-xs text-wood-500">{filteredEntries.length} registro(s)</span>
                </div>
                {loading ? (
                    <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-gold-500" /></div>
                ) : filteredEntries.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 text-sm">Nenhum lançamento encontrado neste período.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-wood-50 border-b border-wood-200 text-wood-700">
                                <tr>
                                    <th className="p-3">Data</th>
                                    <th className="p-3">Descrição</th>
                                    <th className="p-3">Categoria</th>
                                    <th className="p-3">Pagamento</th>
                                    <th className="p-3">Valor</th>
                                    <th className="p-3 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-wood-100">
                                {filteredEntries.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="p-3 whitespace-nowrap text-gray-600">
                                            {item.entry_date ? new Date(item.entry_date + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}
                                        </td>
                                        <td className="p-3 font-medium text-wood-900">{item.description}</td>
                                        <td className="p-3 text-xs text-gray-600">{item.category}</td>
                                        <td className="p-3 text-xs text-gray-600">{item.payment_method}</td>
                                        <td className={`p-3 font-bold whitespace-nowrap ${item.type === 'entrada' ? 'text-green-700' : 'text-red-700'}`}>
                                            {item.type === 'entrada' ? '+' : '-'} R$ {item.amount.toFixed(2)}
                                        </td>
                                        <td className="p-3 text-right whitespace-nowrap space-x-2">
                                            {item.receipt_url && (
                                                <a
                                                    href={item.receipt_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-medium"
                                                >
                                                    <FileText size={14} /> Nota
                                                </a>
                                            )}
                                            <button
                                                onClick={() => handleDelete(item.id)}
                                                className="text-red-500 hover:text-red-700 p-1"
                                                title="Excluir"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};
