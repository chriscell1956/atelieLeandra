import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { Trash2, MessageCircle, Truck, Loader2 } from 'lucide-react';
import { getImageUrl } from '../lib/imageHelper';

const ORIGIN_CEP = '19025630';

interface ShippingQuote {
    price: number;
    days: number;
    service: string;
    cityState?: string;
    isEstimated?: boolean;
}

function estimateRegionalShipping(uf: string, weightKg: number): { price: number; days: number } {
    const billableKg = Math.max(0.3, weightKg);
    const baseByRegion: Record<string, { base: number; perKg: number; days: number }> = {
        SP: { base: 18, perKg: 6, days: 3 },
        PR: { base: 24, perKg: 8, days: 5 },
        MG: { base: 25, perKg: 8, days: 5 },
        RJ: { base: 25, perKg: 8, days: 5 },
        MS: { base: 26, perKg: 9, days: 5 },
        SC: { base: 27, perKg: 9, days: 6 },
        RS: { base: 30, perKg: 10, days: 7 },
        DF: { base: 28, perKg: 10, days: 6 },
        GO: { base: 28, perKg: 10, days: 6 },
        ES: { base: 29, perKg: 10, days: 7 },
    };
    const rule = baseByRegion[uf] || { base: 38, perKg: 14, days: 10 };
    const price = Number((rule.base + Math.max(0, billableKg - 0.5) * rule.perKg).toFixed(2));
    return { price, days: rule.days };
}

export const CartPage: React.FC = () => {
    const { items, removeFromCart, total, clearCart } = useCart();
    const [cep, setCep] = useState('');
    const [isCalculating, setIsCalculating] = useState(false);
    const [cepError, setCepError] = useState('');
    const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(null);

    const packageMetrics = items.reduce(
        (acc, item) => {
            const d = item.product.details || {};
            const w = Number(d.weightKg) > 0 ? Number(d.weightKg) : 0.4;
            const h = Number(d.heightCm) > 0 ? Number(d.heightCm) : 15;
            const wi = Number(d.widthCm) > 0 ? Number(d.widthCm) : 20;
            const l = Number(d.lengthCm) > 0 ? Number(d.lengthCm) : 25;
            const cubicWeight = (h * wi * l) / 6000;
            return {
                weightKg: acc.weightKg + Math.max(w, cubicWeight) * item.quantity,
                hasMissingDimensions: acc.hasMissingDimensions || !d.weightKg || !d.heightCm || !d.widthCm || !d.lengthCm,
            };
        },
        { weightKg: 0, hasMissingDimensions: false }
    );

    const handleCalculateShipping = async (e: React.FormEvent) => {
        e.preventDefault();
        setCepError('');
        if (cep.length !== 8) {
            setCepError('Digite os 8 dígitos do CEP.');
            return;
        }

        setIsCalculating(true);
        try {
            const viaCepRes = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const viaCep = await viaCepRes.json();
            if (viaCep.erro) {
                setCepError('CEP não encontrado.');
                setShippingQuote(null);
                setIsCalculating(false);
                return;
            }

            const cityState = `${viaCep.localidade}/${viaCep.uf}`;
            const shippingApiUrl = import.meta.env.VITE_SHIPPING_API_URL;

            if (shippingApiUrl) {
                const apiRes = await fetch(shippingApiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        originCep: ORIGIN_CEP,
                        destinationCep: cep,
                        items: items.map((item) => ({
                            id: item.product.id,
                            quantity: item.quantity,
                            price: item.product.price,
                            weightKg: item.product.details?.weightKg || 0.4,
                            heightCm: item.product.details?.heightCm || 15,
                            widthCm: item.product.details?.widthCm || 20,
                            lengthCm: item.product.details?.lengthCm || 25,
                        })),
                    }),
                });
                if (apiRes.ok) {
                    const quote = await apiRes.json();
                    setShippingQuote({
                        price: Number(quote.price),
                        days: Number(quote.days),
                        service: quote.service || 'Correios / Transportadora',
                        cityState,
                        isEstimated: false,
                    });
                    setIsCalculating(false);
                    return;
                }
            }

            const est = estimateRegionalShipping(viaCep.uf, packageMetrics.weightKg);
            setShippingQuote({
                price: est.price,
                days: est.days,
                service: 'Estimativa por peso/cubagem e UF',
                cityState,
                isEstimated: true,
            });
        } catch {
            setCepError('Não foi possível consultar o CEP agora. Tente novamente.');
        } finally {
            setIsCalculating(false);
        }
    };

    const finalTotal = total + (shippingQuote?.price || 0);

    const handleSendOrderWhatsApp = () => {
        const lines = items.map(
            (i) => `- ${i.quantity}x ${i.product.name} (R$ ${(i.product.price * i.quantity).toFixed(2).replace('.', ',')})`
        );
        const shippingLine = shippingQuote
            ? `\nCEP de entrega: ${cep} (${shippingQuote.cityState})\nFrete (${shippingQuote.isEstimated ? 'estimado' : shippingQuote.service}): R$ ${shippingQuote.price.toFixed(2).replace('.', ',')}`
            : cep.length === 8
            ? `\nCEP de entrega: ${cep}`
            : '';

        const message = `Olá! Gostaria de finalizar meu pedido no Ateliê Leandra:\n\n${lines.join('\n')}\n\nSubtotal: R$ ${total.toFixed(2).replace('.', ',')}${shippingLine}\nTotal previsto: R$ ${finalTotal.toFixed(2).replace('.', ',')}`;
        window.open(`https://wa.me/5518997075761?text=${encodeURIComponent(message)}`, '_blank');
    };

    if (items.length === 0) {
        return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center px-4 text-center">
                <h2 className="text-2xl font-bold text-wood-800 mb-4">Seu carrinho está vazio</h2>
                <Link to="/produtos" className="bg-wood-600 text-white px-6 py-2.5 rounded-lg hover:bg-wood-700 transition-colors duration-150 font-semibold">
                    Ver Produtos
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-wood-900 mb-8 border-b border-wood-200 pb-4 font-serif">Seu Carrinho</h1>

            <div className="bg-white rounded-lg shadow overflow-hidden mb-6 border border-wood-100">
                <div className="p-4 sm:p-6 space-y-4">
                    {items.map(item => (
                        <div key={item.product.id} className="flex items-center justify-between gap-3 border-b border-wood-100 last:border-0 pb-4 last:pb-0">
                            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
                                <img src={getImageUrl(item.product.image_url)} alt={item.product.name} className="w-16 h-16 object-cover rounded bg-wood-100 shrink-0" />
                                <div className="min-w-0">
                                    <h3 className="font-bold text-wood-800 truncate">{item.product.name}</h3>
                                    <p className="text-sm text-wood-500">Quantidade: {item.quantity}</p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-3 sm:space-x-6 shrink-0">
                                <span className="font-bold text-base sm:text-lg text-wood-700">R$ {(item.product.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                                <button onClick={() => removeFromCart(item.product.id)} aria-label="Remover item" className="text-red-500 hover:bg-red-50 p-2 rounded transition-colors">
                                    <Trash2 size={20} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Shipping Calculator */}
                <div className="bg-wood-50 p-4 sm:p-6 border-t border-wood-200">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <form onSubmit={handleCalculateShipping} className="flex items-end gap-2 text-sm w-full sm:w-auto">
                            <div>
                                <label className="block text-wood-700 mb-1 font-semibold flex items-center gap-1.5">
                                    <Truck size={16} />
                                    <span>Calcular Frete (origem 19025-630)</span>
                                </label>
                                <input
                                    type="text"
                                    value={cep}
                                    onChange={(e) => setCep(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Digite seu CEP"
                                    maxLength={8}
                                    className="border border-wood-300 rounded p-2 w-36 bg-white focus:outline-none focus:border-gold-500"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isCalculating}
                                className="bg-wood-700 text-white px-4 py-2 rounded font-bold hover:bg-wood-800 transition-colors disabled:opacity-50 flex items-center gap-1.5"
                            >
                                {isCalculating ? <Loader2 size={16} className="animate-spin" /> : null}
                                <span>Calcular</span>
                            </button>
                        </form>

                        {shippingQuote && (
                            <div className="text-left sm:text-right">
                                <p className="text-wood-800 font-bold">
                                    Frete ({shippingQuote.cityState}): R$ {shippingQuote.price.toFixed(2).replace('.', ',')}
                                </p>
                                <p className="text-xs text-wood-600">
                                    {shippingQuote.service} · Prazo estimado: {shippingQuote.days} dias úteis
                                </p>
                                {shippingQuote.isEstimated && (
                                    <p className="text-[11px] text-amber-700 mt-0.5">
                                        Peso cubado considerado: {packageMetrics.weightKg.toFixed(2)} kg (valor exato confirmado no WhatsApp)
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    {cepError && <p className="text-xs text-red-600 mt-2 font-medium">{cepError}</p>}
                </div>

                <div className="bg-wood-100 p-4 sm:p-6 flex justify-between items-center border-t border-wood-200">
                    <span className="text-xl font-bold text-wood-800">Total</span>
                    <span className="text-2xl font-bold text-wood-900">R$ {finalTotal.toFixed(2).replace('.', ',')}</span>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <button
                    onClick={clearCart}
                    className="text-sm text-wood-600 hover:text-red-600 underline"
                >
                    Limpar carrinho
                </button>
                <div className="flex flex-col items-end space-y-2 w-full sm:w-auto">
                    <p className="text-xs text-wood-500">
                        Prazo de devolução: <strong>7 dias</strong> após o recebimento.
                    </p>
                    <button
                        onClick={handleSendOrderWhatsApp}
                        className="w-full sm:w-auto bg-green-600 text-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-green-700 transition-colors shadow-lg flex items-center justify-center space-x-2 active:scale-95"
                    >
                        <MessageCircle size={22} />
                        <span>Finalizar pelo WhatsApp</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
