import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, addDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAC7hNs9UMJ5HPqt7Vv4mpm14CCgxHfzs0",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "atelie-leandra-ribeiro.firebaseapp.com",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "atelie-leandra-ribeiro",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "atelie-leandra-ribeiro.firebasestorage.app",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "636983745965",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:636983745965:web:eaeeff213860f4f7cbd524",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export const logVisit = async (product: { id: string; name: string }) => {
    try {
        await addDoc(collection(db, 'access_logs'), {
            product_id: product.id,
            product_name: product.name,
            user_email: auth.currentUser?.email || null,
            visited_at: new Date().toISOString(),
        });
    } catch (error) {
        console.error('Error logging visit:', error);
    }
};

const compressImage = (file: File, maxDimension = 1200, quality = 0.82): Promise<File> => {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        return Promise.resolve(file);
    }

    return new Promise((resolve) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
            const width = Math.round(img.width * scale);
            const height = Math.round(img.height * scale);

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(file);
                return;
            }

            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob(
                (blob) => {
                    if (!blob || blob.size >= file.size) {
                        resolve(file);
                        return;
                    }
                    const baseName = file.name.replace(/\.[^.]+$/, '');
                    resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
                },
                'image/webp',
                quality
            );
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(file);
        };

        img.src = objectUrl;
    });
};

export const uploadImage = async (file: File, folder: string = 'products') => {
    const optimizedFile = await compressImage(file);
    const fileExt = optimizedFile.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const storageRef = ref(storage, `${folder}/${fileName}`);

    await uploadBytes(storageRef, optimizedFile, { contentType: optimizedFile.type });
    return await getDownloadURL(storageRef);
};
