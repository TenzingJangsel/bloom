import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, addDoc, collection, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDsqX_TtN161hS2--egv4JDtduNc3LFbxY',
  authDomain: 'cjpl-4e142.firebaseapp.com',
  projectId: 'cjpl-4e142',
  storageBucket: 'cjpl-4e142.firebasestorage.app',
  messagingSenderId: '677475680068',
  appId: '1:677475680068:web:e5611efcadb2580e6c2111',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const sellerEmail = `lovable.seller.${Date.now()}@example.com`;
const password = 'Test123!';

let seller;
try {
  seller = (await createUserWithEmailAndPassword(auth, sellerEmail, password)).user;
} catch (e) {
  seller = (await signInWithEmailAndPassword(auth, sellerEmail, password)).user;
}

await addDoc(collection(db, 'notifications'), {
  userId: seller.uid,
  title: 'New Order Received! 🌸',
  message: '123 ordered "123" for $123.00.',
  type: 'order',
  read: false,
  createdAt: serverTimestamp(),
});

console.log(JSON.stringify({ sellerEmail, password }));
