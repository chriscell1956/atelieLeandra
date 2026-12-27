import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HeroCarousel } from '../components/HeroCarousel';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { useCart } from '../context/CartContext';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const Home: React.FC = () => {
    const [products, setProducts] = useState<any[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchParams, setSearchParams] = useSearchParams();
    const { addToCart } = useCart();

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        setIsLoading(true);
        try {
            const q = query(collection(db, 'products'), where('is_highlight', '==', true));
            const snap = await getDocs(q);
            const data = snap.docs
                .map((d) => ({ id: d.id, ...d.data() } as any))
                .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
            setProducts(data);
        } catch (err) {
            console.error('Error fetching highlight products:', err);
        }
        setIsLoading(false);
    };

    // Deep linking: Open product modal if ID is in URL
    useEffect(() => {
        const productId = searchParams.get('product');
        if (productId) {
            const fetchProductById = async () => {
                try {
                    const snap = await getDoc(doc(db, 'products', productId));
                    if (snap.exists()) {
                        setSelectedProduct({ id: snap.id, ...snap.data() });
                    }
                } catch (err) {
                    console.error('Error fetching product:', err);
                }
            };
            fetchProductById();
        }
    }, [searchParams]);

    const handleCloseModal = () => {
        setSelectedProduct(null);
        setSearchParams({}); // Clear query param
    };

    const handleAddToCart = (product: any) => {
        if (product.stock !== undefined && product.stock <= 0) {
            alert('Produto esgotado!');
            return;
        }
        addToCart(product);
        alert(`Adicionado: ${product.name}`);
    };

    return (
        <div className="px-4 py-8 sm:px-0">
            <HeroCarousel />

            <div className="mb-12">
                <div className="flex items-center justify-between gap-4 mb-8">
                    <h2 className="text-2xl sm:text-3xl font-bold text-wood-800 border-l-4 border-gold-500 pl-4">Destaques da Semana</h2>
                    <Link to="/produtos" className="text-wood-600 font-semibold hover:text-wood-800 hover:underline whitespace-nowrap shrink-0">Ver todos</Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {isLoading ? (
                        Array(4).fill(0).map((_, i) => (
                            <div key={i} className="bg-wood-100 animate-pulse h-64 rounded-lg"></div>
                        ))
                    ) : products.length > 0 ? (
                        products.map(product => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onViewDetails={setSelectedProduct}
                                onAddToCart={handleAddToCart}
                            />
                        ))
                    ) : (
                        <div className="col-span-full text-center py-12 text-wood-600">
                            Nenhum produto em destaque no momento.
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-wood-200 rounded-xl p-8 mb-12 text-center">
                <h3 className="text-2xl font-bold text-wood-800 mb-4">Feito à Mão com Carinho</h3>
                <p className="text-wood-700 max-w-2xl mx-auto mb-6">Cada peça é feita com dedicação e carinho.</p>
                <Link to="/sobre" className="inline-block bg-wood-800 text-gold-400 px-6 py-2 rounded font-bold hover:bg-wood-900 transition-colors duration-150 active:scale-95">Conheça o Ateliê</Link>
            </div>

            {selectedProduct && (
                <ProductDetailsModal
                    product={selectedProduct}
                    onClose={handleCloseModal}
                    onAddToCart={(p) => { handleAddToCart(p); handleCloseModal(); }}
                />
            )}
        </div>
    );
};
