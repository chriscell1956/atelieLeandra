import React from 'react';
import { Eye, MessageCircle } from 'lucide-react';
import { getImageUrl } from '../lib/imageHelper';

interface Product {
    id: string;
    name: string;
    price: number;
    image_url: string;
    images?: string[];
    is_highlight?: boolean;
    is_promotion?: boolean;
    stock?: number;
    code?: number;
}

interface ProductCardProps {
    product: Product;
    onViewDetails: (product: Product) => void;
    onAddToCart: (product: Product) => void; // Keeping interface for now to specific minimal changes but removing from destructing below if unused, or just remove from interface too if I update usage in Home.tsx
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onViewDetails }) => {
    return (
        <div className="bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-wood-100 group">
            <div className="relative h-64 overflow-hidden bg-wood-50">
                {product.is_promotion && (
                    <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded z-10">
                        OFERTA
                    </div>
                )}
                {product.is_highlight && (
                    <div className="absolute top-2 right-2 bg-gold-500 text-wood-900 text-xs font-bold px-2 py-1 rounded z-10">
                        DESTAQUE
                    </div>
                )}
                {product.stock !== undefined && product.stock <= 0 && (
                    <div className="absolute top-2 right-2 bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded z-10 shadow-md">
                        SOB ENCOMENDA
                    </div>
                )}
                {product.code && (
                    <div className="absolute bottom-2 left-2 bg-black/20 backdrop-blur-sm text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm z-10 border border-white/10">
                        #{product.code}
                    </div>
                )}
                <img
                    src={getImageUrl(product.image_url)}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)] cursor-pointer"
                    onClick={() => onViewDetails(product)}
                    onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (!img.src.includes('placeholder')) {
                            img.src = 'https://via.placeholder.com/300x300?text=Sem+Imagem';
                        }
                    }}
                />

                {/* Overlay Buttons - Desktop hover + Mobile always accessible */}
                <div className="absolute inset-0 bg-black/40 opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 transition-opacity duration-200 hidden md:flex items-center justify-center space-x-4 pointer-events-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:pointer-events-auto">
                    <button onClick={() => onViewDetails(product)} className="bg-white text-wood-800 p-3 rounded-full hover:bg-wood-100 transform [@media(hover:hover)_and_(pointer:fine)]:hover:scale-105 active:scale-95 transition-transform duration-150 shadow-lg" title="Ver Detalhes">
                        <Eye size={20} />
                    </button>
                    <button onClick={() => {
                        const isOutOfStock = product.stock !== undefined && product.stock <= 0;
                        const codePrefix = product.code ? `[Ref: #${product.code}] ` : '';
                        const message = isOutOfStock
                            ? `Olá! Vi o produto *${product.name}* ${codePrefix}(R$ ${product.price.toFixed(2)}) que está sob encomenda. Gostaria de saber o prazo de produção.`
                            : `Olá! Gostaria de saber mais sobre o produto: *${product.name}* ${codePrefix}(R$ ${product.price.toFixed(2)})`;

                        const url = `https://wa.me/5518997075761?text=${encodeURIComponent(message)}`;
                        window.open(url, '_blank');
                    }} className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-full transform [@media(hover:hover)_and_(pointer:fine)]:hover:scale-105 active:scale-95 transition-transform duration-150 shadow-lg" title={product.stock !== undefined && product.stock <= 0 ? "Encomendar no WhatsApp" : "Comprar pelo WhatsApp"}>
                        <MessageCircle size={20} />
                    </button>
                </div>
            </div>

            <div className="p-4">
                <p className="text-sm text-wood-500 uppercase font-semibold text-xs mb-1">Artesanato</p>
                <h3 className="text-lg font-bold text-wood-900 mb-2 truncate" title={product.name}>{product.name}</h3>
                <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-wood-700">R$ {product.price.toFixed(2).replace('.', ',')}</span>
                    {product.stock !== undefined && product.stock <= 0 ? (
                        <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded-full">
                            Sob Encomenda
                        </span>
                    ) : product.stock !== undefined && product.stock > 0 && product.stock <= 5 ? (
                        <span className="text-xs text-red-600 font-bold bg-red-50 px-2 py-1 rounded-full">
                            Restam {product.stock}
                        </span>
                    ) : null}
                </div>
                <div className="mt-3 flex gap-2 md:hidden">
                    <button
                        onClick={() => onViewDetails(product)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-wood-200 text-wood-800 text-sm font-semibold active:scale-95 transition-transform duration-150"
                    >
                        <Eye size={16} />
                        <span>Detalhes</span>
                    </button>
                    <button
                        onClick={() => {
                            const isOutOfStock = product.stock !== undefined && product.stock <= 0;
                            const codePrefix = product.code ? `[Ref: #${product.code}] ` : '';
                            const message = isOutOfStock
                                ? `Olá! Vi o produto *${product.name}* ${codePrefix}(R$ ${product.price.toFixed(2)}) que está sob encomenda. Gostaria de saber o prazo de produção.`
                                : `Olá! Gostaria de saber mais sobre o produto: *${product.name}* ${codePrefix}(R$ ${product.price.toFixed(2)})`;

                            const url = `https://wa.me/5518997075761?text=${encodeURIComponent(message)}`;
                            window.open(url, '_blank');
                        }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-green-600 text-white text-sm font-semibold active:scale-95 transition-transform duration-150"
                    >
                        <MessageCircle size={16} />
                        <span>WhatsApp</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
