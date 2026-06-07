/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import { EducationalResource, UserProfile, UploadedFile } from './types';

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Must pass the firestoreDatabaseId when initializing getFirestore
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// Error Handling Code (Crucial for Firebase Skill)
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error details: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Recursively cleans any object by removing key-value pairs where value is undefined.
 * This is crucial for Firestore because it crashes if any field contains 'undefined'.
 */
function sanitizeFirestoreData<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as any;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeFirestoreData(item)) as any;
  }
  if (typeof obj === 'object') {
    const proto = Object.getPrototypeOf(obj);
    if (proto === null || proto === Object.prototype) {
      const res: any = {};
      for (const key of Object.keys(obj as any)) {
        const val = (obj as any)[key];
        if (val !== undefined) {
          res[key] = sanitizeFirestoreData(val);
        }
      }
      return res as T;
    }
  }
  return obj;
}

/**
 * Unified data storage service. Coordinates online Firestore saves & offline local storage.
 */
export const StorageService = {
  isOfflineMode: false,

  setOfflineMode(offline: boolean) {
    this.isOfflineMode = false;
    localStorage.setItem('teachstudio_offline_mode', 'false');
  },

  getOfflineMode(): boolean {
    return false;
  },

  async saveUserProfile(userId: string, profile: Partial<UserProfile>): Promise<UserProfile> {
    const path = `users/${userId}`;
    const timestamp = new Date().toISOString();
    
    // Create base profile object
    const finalProfile: UserProfile = {
      id: userId,
      name: profile.name || 'Educator',
      email: profile.email || '',
      createdAt: profile.createdAt || timestamp,
      updatedAt: timestamp,
      plan: profile.plan || 'Pro Plan'
    };

    if (this.getOfflineMode()) {
      localStorage.setItem(`user_${userId}`, JSON.stringify(finalProfile));
      return finalProfile;
    }

    try {
      // Set in Firestore
      await setDoc(doc(db, 'users', userId), finalProfile);
      return finalProfile;
    } catch (error) {
      console.warn('Firestore User Save Failed, falling back to local storage:', error);
      localStorage.setItem(`user_${userId}`, JSON.stringify(finalProfile));
      // Try to report Firestore error diagnostic
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch (e) {
        // Suppress and use backup
      }
      return finalProfile;
    }
  },

  async getAllUsers(): Promise<UserProfile[]> {
    const path = `users`;
    try {
      const q = collection(db, 'users');
      const querySnap = await getDocs(q);
      const list: UserProfile[] = [];
      querySnap.forEach((doc) => {
        list.push(doc.data() as UserProfile);
      });
      return list;
    } catch (error) {
      console.error("Admin: Failed to load user profiles from database", error);
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getAllFilesAdmin(): Promise<UploadedFile[]> {
    const path = `files`;
    try {
      const q = collection(db, 'files');
      const querySnap = await getDocs(q);
      const list: UploadedFile[] = [];
      querySnap.forEach((doc) => {
        list.push(doc.data() as UploadedFile);
      });
      return list;
    } catch (error) {
      console.error("Admin: Failed to load all files from database", error);
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getUserFilesAdmin(userId: string): Promise<UploadedFile[]> {
    const path = `files`;
    try {
      const q = query(
        collection(db, 'files'),
        where('userId', '==', userId)
      );
      const querySnap = await getDocs(q);
      const list: UploadedFile[] = [];
      querySnap.forEach((doc) => {
        list.push(doc.data() as UploadedFile);
      });
      return list;
    } catch (error) {
      console.error(`Admin: Failed to fetch files for user ID ${userId}`, error);
      handleFirestoreError(error, OperationType.GET, path);
      return [];
    }
  },

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const path = `users/${userId}`;
    if (this.getOfflineMode()) {
      const offlineProfile = localStorage.getItem(`user_${userId}`);
      return offlineProfile ? JSON.parse(offlineProfile) : null;
    }

    try {
      const docRef = doc(db, 'users', userId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as UserProfile;
      }
      
      // Fallback checkout offline
      const offlineProfile = localStorage.getItem(`user_${userId}`);
      return offlineProfile ? JSON.parse(offlineProfile) : null;
    } catch (error) {
      console.warn('Firestore Get Profile Failed, loading local instead:', error);
      const offlineProfile = localStorage.getItem(`user_${userId}`);
      return offlineProfile ? JSON.parse(offlineProfile) : null;
    }
  },

  async saveResource(resource: EducationalResource): Promise<void> {
    const path = `resources/${resource.id}`;
    if (this.getOfflineMode()) {
      const localResources = this.getOfflineResources();
      const filtered = localResources.filter(r => r.id !== resource.id);
      filtered.push(resource);
      localStorage.setItem('teachstudio_resources', JSON.stringify(filtered));
      return;
    }

    try {
      const docRef = doc(db, 'resources', resource.id);
      const cleanResource = sanitizeFirestoreData(resource);
      await setDoc(docRef, cleanResource);
      
      // In parallel preserve in local storage for quick offline sync
      const localResources = this.getOfflineResources();
      const filtered = localResources.filter(r => r.id !== resource.id);
      filtered.push(resource);
      localStorage.setItem('teachstudio_resources', JSON.stringify(filtered));
    } catch (error) {
      console.error('Firestore Save Resource Failed, saving to local storage fallback instead:', error);
      const localResources = this.getOfflineResources();
      const filtered = localResources.filter(r => r.id !== resource.id);
      filtered.push(resource);
      localStorage.setItem('teachstudio_resources', JSON.stringify(filtered));
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  getOfflineResources(): EducationalResource[] {
    const data = localStorage.getItem('teachstudio_resources');
    return data ? JSON.parse(data) : [];
  },

  async getResources(userId: string): Promise<EducationalResource[]> {
    const path = `resources`;
    if (this.getOfflineMode() || !userId) {
      return this.getOfflineResources().filter(r => r.userId === userId);
    }

    try {
      const q = query(
        collection(db, 'resources'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      const querySnap = await getDocs(q);
      const list: EducationalResource[] = [];
      querySnap.forEach((doc) => {
        list.push(doc.data() as EducationalResource);
      });
      
      // Also cache values in local storage
      localStorage.setItem('teachstudio_resources', JSON.stringify(list));
      return list;
    } catch (error) {
      console.warn('Firestore list resources failed. Returning cached local resources:', error);
      // Fallback gracefully
      return this.getOfflineResources().filter(r => r.userId === userId);
    }
  },

  async deleteResource(resourceId: string, userId: string): Promise<void> {
    const path = `resources/${resourceId}`;
    
    // Always delete from localstorage
    const localResources = this.getOfflineResources();
    const filtered = localResources.filter(r => r.id !== resourceId);
    localStorage.setItem('teachstudio_resources', JSON.stringify(filtered));

    if (this.getOfflineMode()) {
      return;
    }

    try {
      const docRef = doc(db, 'resources', resourceId);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Firestore Delete Resource failed:', error);
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async saveFile(file: UploadedFile, rawFile?: File | Blob): Promise<void> {
    const path = `files/${file.id}`;
    if (this.getOfflineMode()) {
      const localFiles = this.getOfflineFiles();
      const filtered = localFiles.filter(f => f.id !== file.id);
      filtered.push(file);
      localStorage.setItem('teachstudio_uploaded_files', JSON.stringify(filtered));
      return;
    }

    try {
      const finalFile = { ...file };
      // If we have the raw file, upload it to Firebase Storage!
      if (rawFile) {
        const docStoragePath = `users/${file.userId}/files/${file.id}_${file.name}`;
        const fileRef = storageRef(storage, docStoragePath);
        
        // Upload bytes
        await uploadBytes(fileRef, rawFile);
        const downloadUrl = await getDownloadURL(fileRef);
        
        finalFile.downloadUrl = downloadUrl;
        finalFile.storagePath = docStoragePath;
        // Truncate original base64 from Firestore payload to stay way under 1MB
        finalFile.base64 = "STORAGE_URL";
      }

      const docRef = doc(db, 'files', finalFile.id);
      const cleanFile = sanitizeFirestoreData(finalFile);
      await setDoc(docRef, cleanFile);
      
      const localFiles = this.getOfflineFiles();
      const filtered = localFiles.filter(f => f.id !== finalFile.id);
      filtered.push(finalFile);
      localStorage.setItem('teachstudio_uploaded_files', JSON.stringify(filtered));
    } catch (error) {
      console.error('Firestore/Storage Save File Failed, saving to local storage fallback instead:', error);
      const localFiles = this.getOfflineFiles();
      const filtered = localFiles.filter(f => f.id !== file.id);
      filtered.push(file);
      localStorage.setItem('teachstudio_uploaded_files', JSON.stringify(filtered));
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  getOfflineFiles(): UploadedFile[] {
    const data = localStorage.getItem('teachstudio_uploaded_files');
    return data ? JSON.parse(data) : [];
  },

  async getFiles(userId: string): Promise<UploadedFile[]> {
    const path = `files`;
    if (this.getOfflineMode() || !userId) {
      return this.getOfflineFiles().filter(f => f.userId === userId);
    }

    try {
      const q = query(
        collection(db, 'files'),
        where('userId', '==', userId),
        orderBy('uploadDate', 'desc')
      );
      const querySnap = await getDocs(q);
      const list: UploadedFile[] = [];
      querySnap.forEach((doc) => {
        list.push(doc.data() as UploadedFile);
      });
      
      localStorage.setItem('teachstudio_uploaded_files', JSON.stringify(list));
      return list;
    } catch (error) {
      console.warn('Firestore list files failed. Returning cached local files:', error);
      return this.getOfflineFiles().filter(f => f.userId === userId);
    }
  },

  async deleteFile(fileId: string, userId: string): Promise<void> {
    const path = `files/${fileId}`;
    
    const localFiles = this.getOfflineFiles();
    const filtered = localFiles.filter(f => f.id !== fileId);
    localStorage.setItem('teachstudio_uploaded_files', JSON.stringify(filtered));

    if (this.getOfflineMode()) {
      return;
    }

    try {
      const docRef = doc(db, 'files', fileId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const fileData = snap.data() as UploadedFile;
        if (fileData.storagePath) {
          try {
            const fileRef = storageRef(storage, fileData.storagePath);
            await deleteObject(fileRef);
          } catch (storageErr) {
            console.warn("Could not delete from storage, might not exist:", storageErr);
          }
        }
      }
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Firestore/Storage Delete File failed:', error);
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async getFileContentAsBase64(file: UploadedFile): Promise<string> {
    if (file.downloadUrl) {
      try {
        const response = await fetch(file.downloadUrl);
        const blob = await response.blob();
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const res = reader.result as string;
            resolve(res.split(',')[1] || '');
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (e) {
        console.error("Failed to fetch file content from secure bucket, using base64 fallback:", e);
      }
    }
    return file.base64 || '';
  }
};
