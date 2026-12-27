import React, { useEffect, useState } from 'react';
import { ExternalLink, FolderOpen, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface DriveFile {
    id: string;
    name: string;
    url: string;
    thumbnail: string;
}

interface DrivePickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (url: string) => void;
}

export const DrivePickerModal: React.FC<DrivePickerModalProps> = ({ isOpen, onClose, onSelect }) => {
    const [files, setFiles] = useState<DriveFile[]>([]);
    const [folderId, setFolderId] = useState('1jHiyBUpXEFPclJkXGX3B58-9v0kuQaN9');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');

    const loadFiles = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await apiRequest<{ files: DriveFile[]; folder_id: string }>('/drive-catalog');
            setFiles(res.files || []);
            if (res.folder_id) setFolderId(res.folder_id);
        } catch (err: any) {
            setError(err?.message || 'Não foi possível carregar as fotos do Google Drive.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            loadFiles();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60]">
            <div className="bg-white rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl">
                <div className="p-4 sm:p-5 border-b border-wood-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <FolderOpen className="text-gold-500" size={22} />
                        <div>
                            <h3 className="font-bold text-wood-900 text-lg">Catálogo no Google Drive</h3>
                            <p className="text-xs text-wood-600">Pasta: Ateliê Leandra - Catálogo de Fotos</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <a
                            href={`https://drive.google.com/drive/folders/${folderId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs px-3 py-1.5 rounded-lg bg-wood-100 text-wood-800 hover:bg-wood-200 font-semibold flex items-center gap-1"
                        >
                            <ExternalLink size={14} /> Abrir Pasta
                        </a>
                        <button
                            type="button"
                            onClick={loadFiles}
                            className="p-2 rounded-lg text-wood-700 hover:bg-wood-100"
                            title="Atualizar lista"
                        >
                            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                        </button>
                        <button type="button" onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
                            <X size={22} />
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
                    {!loading && !error && files.length > 0 && (
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={`Buscar entre ${files.length} fotos por nome (ex: caixa, mdf, porta joia)...`}
                                className="w-full pl-9 pr-3 py-2 border border-wood-300 rounded-lg text-sm"
                            />
                        </div>
                    )}
                    {loading ? (
                        <div className="py-12 flex flex-col items-center justify-center text-wood-600 gap-2">
                            <Loader2 className="animate-spin text-gold-500" size={32} />
                            <span className="text-sm">Buscando fotos no Google Drive...</span>
                        </div>
                    ) : error ? (
                        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg text-sm">
                            {error}
                        </div>
                    ) : files.length === 0 ? (
                        <div className="text-center py-12 text-gray-500 space-y-3">
                            <p className="font-medium">Ainda não há fotos na pasta do catálogo no Drive.</p>
                            <p className="text-xs">Clique em "Abrir Pasta" acima para enviar fotos direto pelo Drive, ou me diga a pasta do seu computador para eu subir tudo para você!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {files.filter((f) => f.name.toLowerCase().includes(search.toLowerCase())).map((file) => (
                                <button
                                    key={file.id}
                                    type="button"
                                    onClick={() => {
                                        onSelect(file.url);
                                        onClose();
                                    }}
                                    className="group border border-wood-200 rounded-lg overflow-hidden hover:border-gold-500 hover:shadow-md transition text-left bg-wood-50"
                                >
                                    <div className="aspect-square bg-gray-100 overflow-hidden">
                                        <img
                                            src={file.thumbnail || file.url}
                                            alt={file.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                            loading="lazy"
                                        />
                                    </div>
                                    <p className="p-2 text-xs font-medium text-wood-800 truncate">{file.name}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
