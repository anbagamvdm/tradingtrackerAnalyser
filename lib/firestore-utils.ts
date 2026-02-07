import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  getDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  serverTimestamp,
  addDoc,
  limit,
  where,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';

// Helper to filter out initialization documents
const filterInitDocs = (docs: any[]) => docs.filter(doc => doc.id !== '_init_');

// Helper to format Firestore dates
const formatFirestoreData = (data: any) => {
  if (!data) return data;
  const formatted = { ...data };
  if (data.date?.toDate) formatted.date = data.date.toDate();
  if (data.createdAt?.toDate) formatted.createdAt = data.createdAt.toDate();
  return formatted;
};

// Initialize collections if they don't exist
export const initializeDatabase = async () => {
  const collections = ['trades', 'capital', 'taxes'];
  try {
    for (const colName of collections) {
      const colRef = collection(db, colName);
      const q = query(colRef, limit(1));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        await setDoc(doc(db, colName, '_init_'), {
          initialized: true,
          createdAt: new Date(),
          description: 'Initial document to establish collection structure'
        });
      }
    }
    return { success: true };
  } catch (error: any) {
    console.error('Database initialization failed:', error);
    throw error;
  }
};

// Generic GET all from collection (filtered by userId if available)
export const getAllDocuments = async (
  collectionName: string, 
  userId?: string,
  orderByField: string = 'date'
) => {
  await initializeDatabase();
  
  // If userId is provided, try to filter by it
  // But this will only work if documents have userId field
  let q;
  if (userId) {
    q = query(
      collection(db, collectionName), 
      where('userId', '==', userId)
    );
  } else {
    q = query(
      collection(db, collectionName)
    );
  }
  
  const snapshot = await getDocs(q);
  
  const docs = filterInitDocs(snapshot.docs).map(doc => ({
    id: doc.id,
    ...formatFirestoreData(doc.data())
  }));

  // Sort in-memory to avoid composite index requirements
  return docs.sort((a, b) => {
    const dateA = a[orderByField] instanceof Date ? a[orderByField] : new Date(a[orderByField]);
    const dateB = b[orderByField] instanceof Date ? b[orderByField] : new Date(b[orderByField]);
    return dateB.getTime() - dateA.getTime();
  });
};

// Generic ADD to collection (with userId)
export const addDocument = async (collectionName: string, data: any, userId: string) => {
  await initializeDatabase();
  const docData = {
    ...data,
    userId,
    date: data.date ? new Date(data.date) : new Date(),
    createdAt: serverTimestamp(),
  };
  const docRef = await addDoc(collection(db, collectionName), docData);
  return { id: docRef.id, ...docData };
};

// Real-time subscription to collection (filtered by userId if available)
export const subscribeToDocuments = (
  collectionName: string,
  userId: string | undefined,
  callback: (data: any[]) => void,
  orderByField: string = 'date'
) => {
  // Setup query similarly to getAllDocuments
  let q;
  if (userId) {
    q = query(
      collection(db, collectionName), 
      where('userId', '==', userId)
    );
  } else {
    q = query(
      collection(db, collectionName)
    );
  }

  // Subscribe to real-time updates
  return onSnapshot(q, (snapshot) => {
    const docs = filterInitDocs(snapshot.docs).map(doc => ({
      id: doc.id,
      ...formatFirestoreData(doc.data())
    }));
    
    // Sort in-memory
    const sortedDocs = docs.sort((a, b) => {
      const dateA = a[orderByField] instanceof Date ? a[orderByField] : new Date(a[orderByField]);
      const dateB = b[orderByField] instanceof Date ? b[orderByField] : new Date(b[orderByField]);
      return dateB.getTime() - dateA.getTime();
    });
    
    callback(sortedDocs);
  });
};

// Generic UPDATE document
export const updateDocument = async (collectionName: string, id: string, data: any) => {
  await initializeDatabase();
  const docRef = doc(db, collectionName, id);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error(`${collectionName} entry not found`);
  }

  const updateData = {
    ...data,
    ...(data.date && { date: new Date(data.date) }),
  };

  await updateDoc(docRef, updateData);
  return { id, ...updateData };
};

// Generic DELETE document
export const deleteDocument = async (collectionName: string, id: string) => {
  await initializeDatabase();
  const docRef = doc(db, collectionName, id);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error(`${collectionName} entry not found`);
  }

  await deleteDoc(docRef);
  return true;
};
