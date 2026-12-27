import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { useCart } from '../context/CartContext';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const ProductsPage: React.FC = () => {
    const [products, setProducts] = useState<any[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState('Todos');
    const [searchTerm, setSearchTerm] = useState('');
    const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'in_stock' | 'on_order'>('all');
    const [searchParams, setSearchParams] = useSearchParams();
    const { addToCart } = useCart();

    useEffect(() => {
        fetchProducts();
    }, []);

    useEffect(() => {
        let result = products;

        if (categoryFilter !== 'Todos') {
            result = result.filter(p => p.category === categoryFilter);
        }

        if (availabilityFilter === 'in_stock') {
            result = result.filter(p => (p.stock ?? 0) > 0);
        } else if (availabilityFilter === 'on_order') {
            result = result.filter(p => (p.stock ?? 0) <= 0);
        }

        const q = searchTerm.trim().toLowerCase().replace(/^#/, '');
        if (q) {
            result = result.filter(p =>
                p.name?.toLowerCase().includes(q) ||
                String(p.code || '').includes(q)
            );
        }

        setFilteredProducts(result);
    }, [categoryFilter, availabilityFilter, searchTerm, products]);

    const fetchProducts = async () => {
        setIsLoading(true);
        try {
            const snap = await getDocs(collection(db, 'products'));
            const data = snap.docs
                .map((d) => ({ id: d.id, ...d.data() } as any))
                .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
            setProducts(data);
            setFilteredProducts(data);
        } catch (err) {
            console.error('Error fetching products:', err);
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
        // Basic stock check simulation (since we are adding the field now)
        if (product.stock !== undefined && product.stock <= 0) {
            alert('Produto esgotado!');
            return;
        }
        addToCart(product);
        alert(`Adicionado: ${product.name}`);
    };

    const categories = ['Todos', 'Linha Baby', 'Decoração', 'Religioso', 'Casamento', 'Presentes', 'Caixas'];

    return (
        <div className="px-4 py-8 max-w-7xl mx-auto">
            <h1 className="text-4xl font-bold text-wood-800 mb-8 border-l-8 border-gold-500 pl-6 font-serif">Nossos Produtos</h1>

            {/* Search + Availability */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="relative flex-1">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-wood-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar por nome ou código (#101)..."
                        className="w-full pl-10 pr-4 py-2.5 border border-wood-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-wood-500 bg-white"
                    />
                </div>
                <select
                    value={availabilityFilter}
                    onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'in_stock' | 'on_order')}
                    className="px-4 py-2.5 border border-wood-200 rounded-lg bg-white text-wood-800 font-medium focus:outline-none focus:ring-2 focus:ring-wood-500"
                >
                    <option value="all">Todas disponibilidades</option>
                    <option value="in_stock">Pronta Entrega</option>
                    <option value="on_order">Sob Encomenda</option>
                </select>
            </div>

            {/* Filter Bar */}
            <div className="flex gap-2.5 overflow-x-auto pb-2 mb-8 sm:flex-wrap">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-4 py-2 rounded-full font-bold whitespace-nowrap transition-colors duration-150 ${categoryFilter === cat
                            ? 'bg-wood-800 text-gold-400 shadow-md'
                            : 'bg-wood-100 text-wood-600 hover:bg-wood-200'
                            }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {isLoading ? (
                    Array(8).fill(0).map((_, i) => (
                        <div key={i} className="bg-wood-100 animate-pulse h-64 rounded-lg"></div>
                    ))
                ) : filteredProducts.length > 0 ? (
                    filteredProducts.map(product => (
                        <ProductCard
                            key={product.id}
                            product={product}
                            onViewDetails={setSelectedProduct}
                            onAddToCart={handleAddToCart}
                        />
                    ))
                ) : (
                    <div className="col-span-full text-center py-12 text-wood-600 bg-wood-50 rounded-lg">
                        <p className="text-xl">Nenhum produto encontrado nesta categoria.</p>
                    </div>
                )}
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
