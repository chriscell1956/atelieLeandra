import React, { useState, useEffect } from 'react';
import { ArrowLeft, Search, Plus, Trash2, Send, Loader2, BellRing, Check } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { Link } from 'react-router-dom';

interface RawMaterial {
  id: string;
  name: string;
  unit: string | null;
  unit_size: number | null;
  last_cost: number;
  last_supplier: string | null;
}

interface ShoppingListItem extends RawMaterial {
  buy_quantity: number;
}

interface Reminder {
  id: string;
  item_name: string;
  quantity_note: string;
  supplier_note: string;
  priority: 'urgente' | 'normal';
  is_done: boolean;
}

export const ShoppingList: React.FC = () => {
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>([]);

  // Lembrete rápido
  const [itemName, setItemName] = useState('');
  const [quantityNote, setQuantityNote] = useState('');
  const [priority, setPriority] = useState<'normal' | 'urgente'>('normal');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mats, rems] = await Promise.all([
        apiRequest<RawMaterial[]>('/materials'),
        apiRequest<Reminder[]>('/reminders'),
      ]);
      setMaterials(mats);
      setReminders(rems);
    } catch (err) {
      console.error('Error fetching shopping data:', err);
    }
    setLoading(false);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    try {
      await apiRequest('/reminders', {
        method: 'POST',
        body: JSON.stringify({
          item_name: itemName.trim(),
          quantity_note: quantityNote.trim(),
          priority,
        }),
      });
      setItemName('');
      setQuantityNote('');
      setPriority('normal');
      const rems = await apiRequest<Reminder[]>('/reminders');
      setReminders(rems);
    } catch (err: any) {
      alert('Erro ao salvar lembrete: ' + (err?.message || 'Erro desconhecido'));
    }
  };

  const toggleReminder = async (rem: Reminder) => {
    try {
      await apiRequest(`/reminders/${rem.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...rem, is_done: !rem.is_done }),
      });
      const rems = await apiRequest<Reminder[]>('/reminders');
      setReminders(rems);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await apiRequest(`/reminders/${id}`, { method: 'DELETE' });
      setReminders(reminders.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const addToList = (material: RawMaterial) => {
    if (shoppingList.find(item => item.id === material.id)) return;
    setShoppingList([...shoppingList, { ...material, buy_quantity: 1 }]);
  };

  const removeFromList = (id: string) => {
    setShoppingList(shoppingList.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, qty: number) => {
    setShoppingList(shoppingList.map(item =>
      item.id === id ? { ...item, buy_quantity: Math.max(1, qty) } : item
    ));
  };

  const sendToWhatsApp = () => {
    const pendingReminders = reminders.filter(r => !r.is_done);
    if (shoppingList.length === 0 && pendingReminders.length === 0) return;

    let message = `*🛍️ LISTA E LEMBRETES DE COMPRAS - ATELIÊ*\n\n`;
    let estimatedTotal = 0;

    if (pendingReminders.length > 0) {
      message += `*📌 Lembretes anotados:*\n`;
      pendingReminders.forEach((r, i) => {
        message += `${i + 1}. ${r.priority === 'urgente' ? '🔴 [URGENTE] ' : ''}${r.item_name}${r.quantity_note ? ` (${r.quantity_note})` : ''}\n`;
      });
      message += `\n`;
    }

    if (shoppingList.length > 0) {
      message += `*📦 Insumos selecionados:*\n`;
      shoppingList.forEach((item, index) => {
        const estimatedItemCost = item.last_cost * item.buy_quantity;
        estimatedTotal += estimatedItemCost;
        message += `${index + 1}. *${item.name}* (${item.unit_size || ''} ${item.unit || ''})\n`;
        message += `   Quantidade: ${item.buy_quantity}\n`;
        if (item.last_cost > 0) message += `   Último Preço (unid): R$ ${item.last_cost.toFixed(2)}\n`;
        if (item.last_supplier) message += `   Último Local: ${item.last_supplier}\n`;
        message += `\n`;
      });
      message += `*Estimativa Total (insumos):* R$ ${estimatedTotal.toFixed(2)}\n`;
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const filteredMaterials = materials.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/admin" className="p-2 bg-wood-200 text-wood-800 rounded-full hover:bg-wood-300">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-wood-900">Lembretes e Lista de Compras</h1>
          <p className="text-sm text-wood-600">Anote rápido o que estiver acabando no ateliê (cola, papelão, fita...)</p>
        </div>
      </div>

      {/* Bloco de Lembretes Rápidos */}
      <div className="bg-white rounded-xl shadow-sm p-5 border border-wood-200 space-y-4">
        <h2 className="text-lg font-bold text-wood-900 flex items-center gap-2">
          <BellRing className="text-gold-500" size={20} />
          Anotar Lembrete Rápido
        </h2>

        <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="O que está faltando? Ex: Cola branca extra"
            className="sm:col-span-2 border border-wood-300 rounded-lg p-2.5 text-sm"
          />
          <input
            type="text"
            value={quantityNote}
            onChange={(e) => setQuantityNote(e.target.value)}
            placeholder="Qtd (ex: 2 galões)"
            className="border border-wood-300 rounded-lg p-2.5 text-sm"
          />
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'normal' | 'urgente')}
              className="border border-wood-300 rounded-lg px-2 text-sm bg-white"
            >
              <option value="normal">Normal</option>
              <option value="urgente">Urgente</option>
            </select>
            <button
              type="submit"
              className="flex-1 bg-gold-500 text-wood-900 font-bold rounded-lg px-4 py-2 hover:bg-gold-600 text-sm"
            >
              Anotar
            </button>
          </div>
        </form>

        {reminders.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className={`flex items-center justify-between p-3 rounded-lg border text-sm ${
                  rem.is_done
                    ? 'bg-gray-50 border-gray-200 text-gray-400 line-through'
                    : rem.priority === 'urgente'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : 'bg-wood-50 border-wood-200 text-wood-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleReminder(rem)}
                  className="flex items-center gap-2 text-left flex-1"
                >
                  <span className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${rem.is_done ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-wood-400'}`}>
                    {rem.is_done && <Check size={14} />}
                  </span>
                  <span>
                    <strong>{rem.item_name}</strong>
                    {rem.quantity_note ? ` • ${rem.quantity_note}` : ''}
                    {rem.priority === 'urgente' && !rem.is_done ? ' (Urgente)' : ''}
                  </span>
                </button>
                <button onClick={() => deleteReminder(rem.id)} className="text-red-400 hover:text-red-600 p-1">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Montar Lista com Insumos Cadastrados */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="w-full md:w-1/2 bg-white rounded-xl shadow-sm p-5 border border-wood-200 h-[420px] flex flex-col">
          <h3 className="font-bold text-wood-800 mb-3">Puxar de Insumos Cadastrados</h3>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar insumos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-md text-sm"
            />
          </div>
          <div className="flex-1 overflow-y-auto pr-1 space-y-2">
            {loading ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gold-500" /></div>
            ) : (
              filteredMaterials.map(material => (
                <div key={material.id} className="flex items-center justify-between p-3 bg-wood-50 rounded-md">
                  <div>
                    <p className="font-semibold text-wood-900 text-sm">{material.name}</p>
                    <p className="text-xs text-gray-500">{material.unit_size} {material.unit} • Último: R$ {material.last_cost?.toFixed(2)}</p>
                  </div>
                  <button
                    onClick={() => addToList(material)}
                    disabled={shoppingList.some(item => item.id === material.id)}
                    className="p-2 bg-gold-100 text-gold-700 rounded-md hover:bg-gold-200 disabled:opacity-50"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="w-full md:w-1/2 bg-white rounded-xl shadow-sm border border-wood-200 h-[420px] flex flex-col">
          <div className="p-4 border-b border-wood-100 bg-wood-50 rounded-t-xl">
            <h2 className="text-lg font-bold text-wood-900">Lista para Enviar no WhatsApp</h2>
            <p className="text-xs text-wood-600">{reminders.filter(r => !r.is_done).length} lembretes pendentes + {shoppingList.length} insumos</p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {shoppingList.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">Adicione insumos ao lado ou use os lembretes acima.</p>
            ) : (
              shoppingList.map(item => (
                <div key={item.id} className="border border-wood-200 rounded-md p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-wood-900 text-sm">{item.name}</p>
                    <p className="text-xs text-gray-500">Último: R$ {item.last_cost?.toFixed(2)} • {item.last_supplier || 'Sem local'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      value={item.buy_quantity}
                      onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                      className="w-16 border border-gray-300 rounded py-1 px-2 text-sm"
                    />
                    <button onClick={() => removeFromList(item.id)} className="text-red-400 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-wood-100 bg-wood-50 rounded-b-xl">
            <button
              onClick={sendToWhatsApp}
              disabled={shoppingList.length === 0 && reminders.filter(r => !r.is_done).length === 0}
              className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-bold disabled:opacity-50"
            >
              <Send size={18} />
              Enviar Lista e Lembretes no WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
