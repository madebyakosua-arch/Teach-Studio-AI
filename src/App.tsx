/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { getDocFromServer, doc } from 'firebase/firestore';
import { auth, db, StorageService } from './firebase';
import { EducationalResource, ResourceType, UserProfile, UploadedFile } from './types';

// Page imports
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import CreateResource from './components/CreateResource';
import ResourcePreview from './components/ResourcePreview';
import MyResources from './components/MyResources';
import MyFiles from './components/MyFiles';
import Account from './components/Account';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isInitializingAuth, setIsInitializingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Resources library state
  const [resources, setResources] = useState<EducationalResource[]>([]);
  const [selectedResource, setSelectedResource] = useState<EducationalResource | null>(null);
  const [initialCreateType, setInitialCreateType] = useState<ResourceType>('Lesson Plan');

  // Secure user files storage state
  const [files, setFiles] = useState<UploadedFile[]>([]);

  // Validate Firestore Connection on mount (As per Firebase integration guidelines)
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error: any) {
        if (error instanceof Error && error.message.includes('offline')) {
          console.warn("Firebase client appears to be offline. Local-storage fallback active.");
        }
      }
    }
    testConnection();
  }, []);

  // Sync authentication state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Look up registered profile
        const profile = await StorageService.getUserProfile(firebaseUser.uid);
        if (profile) {
          // Keep plan preserved, but refresh their updatedAt timestamp for last active tracking
          const updatedProfile = await StorageService.saveUserProfile(firebaseUser.uid, {
            ...profile,
            updatedAt: new Date().toISOString()
          });
          setCurrentUser(updatedProfile);
          StorageService.setOfflineMode(false);
        } else {
          // If profile fails, build a placeholder
          const tempProfile = await StorageService.saveUserProfile(firebaseUser.uid, {
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Teacher',
            email: firebaseUser.email || '',
            plan: (firebaseUser.uid === "0eyERvtQz1NprjorwEodgY47RPI2" || firebaseUser.email === "madebyakosua@gmail.com") ? 'System Master' : 'Pro Plan'
          });
          setCurrentUser(tempProfile);
        }
      } else {
        setCurrentUser(null);
      }
      setIsInitializingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  // Refetch user resources when active user profile changes
  useEffect(() => {
    async function loadResources() {
      if (currentUser?.id) {
        try {
          const list = await StorageService.getResources(currentUser.id);
          setResources(list);
        } catch (err) {
          console.error("Failed to load user resources list:", err);
        }
      } else {
        setResources([]);
      }
    }
    loadResources();
  }, [currentUser?.id]);

  // Refetch user files when active user profile changes
  useEffect(() => {
    async function loadFiles() {
      if (currentUser?.id) {
        try {
          const list = await StorageService.getFiles(currentUser.id);
          setFiles(list);
        } catch (err) {
          console.error("Failed to load user files list:", err);
        }
      } else {
        setFiles([]);
      }
    }
    loadFiles();
  }, [currentUser?.id]);

  const handleAuthSuccess = (uid: string, email: string, name: string) => {
    setCurrentUser({
      id: uid,
      name,
      email,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Firebase signout error:", err);
    }
    // Clean storage simulation flags
    StorageService.setOfflineMode(false);
    const localKeys = Object.keys(localStorage);
    localKeys.forEach(k => {
      if (k.startsWith('user_offline_')) localStorage.removeItem(k);
    });
    
    setCurrentUser(null);
    setSelectedResource(null);
    setActiveTab('dashboard');
  };

  const handleProfileNameUpdate = async (newName: string, newEmail: string) => {
    if (!currentUser) return;
    const updated = await StorageService.saveUserProfile(currentUser.id, {
      ...currentUser,
      name: newName,
      email: newEmail
    });
    setCurrentUser(updated);
  };

  const handleCreateLaunchType = (type: ResourceType) => {
    setInitialCreateType(type);
    setSelectedResource(null);
    setActiveTab('create');
  };

  const handleResourceClick = (res: EducationalResource) => {
    setSelectedResource(res);
    setActiveTab('preview');
  };

  const handleGenerationComplete = async (resource: EducationalResource) => {
    if (currentUser) {
      resource.userId = currentUser.id;
    }
    
    // Add to active local stack and switch view immediately (highly responsive UX)
    setResources(prev => [resource, ...prev]);
    setSelectedResource(resource);
    setActiveTab('preview');

    try {
      await StorageService.saveResource(resource);
    } catch (err) {
      console.error("Delayed background save failed:", err);
    }
  };

  const handleSaveResourceChanges = async (id: string, updatedTitle: string, updatedContent: string) => {
    const target = resources.find(r => r.id === id);
    if (!target) return;

    const updatedResource: EducationalResource = {
      ...target,
      title: updatedTitle,
      content: updatedContent,
      updatedAt: new Date().toISOString()
    };

    await StorageService.saveResource(updatedResource);
    
    // Update active list
    setResources(prev => prev.map(r => r.id === id ? updatedResource : r));
    
    if (selectedResource?.id === id) {
      setSelectedResource(updatedResource);
    }
  };

  const handleDeleteResource = async (id: string) => {
    if (currentUser) {
      await StorageService.deleteResource(id, currentUser.id);
      setResources(prev => prev.filter(r => r.id !== id));
      if (selectedResource?.id === id) {
        setSelectedResource(null);
        setActiveTab('my-resources');
      }
    }
  };

  // Clones template, assigns fresh id/timestamps, saves to db, opens immediately in preview
  const handleDuplicateResource = async (baseResource: EducationalResource) => {
    if (!currentUser) return;

    const duplicatedItem: EducationalResource = {
      ...baseResource,
      id: 'resource_copy_' + Math.random().toString(36).substring(2, 11),
      userId: currentUser.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await StorageService.saveResource(duplicatedItem);
    setResources(prev => [duplicatedItem, ...prev]);
    setSelectedResource(duplicatedItem);
    setActiveTab('preview');
  };

  const handleDeleteFile = async (id: string) => {
    if (currentUser) {
      await StorageService.deleteFile(id, currentUser.id);
      setFiles(prev => prev.filter(f => f.id !== id));
    }
  };

  const handleUploadComplete = async () => {
    if (currentUser) {
      const list = await StorageService.getFiles(currentUser.id);
      setFiles(list);
    }
  };

  // Auth Loading splash screen
  if (isInitializingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center" id="auth-loading-splash">
        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-xs mb-4 animate-bounce">
          <GraduationCapSpin className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest animate-pulse">Initializing Teach Studio credentials...</p>
      </div>
    );
  }

  // Not signed in -> Show Sign In / Sign Up gateway
  if (!currentUser) {
    return (
      <Login 
        onAuthSuccess={handleAuthSuccess} 
      />
    );
  }

  // Admin bypass route
  if (currentUser.id === "0eyERvtQz1NprjorwEodgY47RPI2" || currentUser.email === "madebyakosua@gmail.com" || currentUser.plan === "System Master") {
    return (
      <AdminDashboard 
        currentUserProfile={currentUser}
        onLogout={handleLogout}
      />
    );
  }

  // Router layout
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row" id="application-layout-enclosure">
      {/* Sidebar navigation */}
      <Sidebar 
        activeTab={activeTab === 'preview' ? 'my-resources' : activeTab} 
        setActiveTab={setActiveTab} 
        userName={currentUser.name}
        userEmail={currentUser.email}
        onLogout={handleLogout}
      />

      {/* Main Workspace Sheet panels */}
      <main className="flex-1 min-w-0 overflow-y-auto max-h-screen">
        {activeTab === 'dashboard' && (
          <Dashboard 
            userName={currentUser.name}
            resources={resources}
            onCreateType={handleCreateLaunchType}
            onViewResource={handleResourceClick}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'create' && (
          <CreateResource 
            initialType={initialCreateType}
            userEmail={currentUser.email}
            onGenerationComplete={handleGenerationComplete}
          />
        )}

        {activeTab === 'my-resources' && (
          <MyResources 
            resources={resources}
            onViewResource={handleResourceClick}
            onDeleteResource={handleDeleteResource}
            onDuplicateResource={handleDuplicateResource}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'account' && (
          <Account 
            userProfile={currentUser}
            onUpdateProfile={handleProfileNameUpdate}
          />
        )}

        {activeTab === 'my-files' && (
          <MyFiles 
            userId={currentUser.id}
            files={files}
            onUploadComplete={handleUploadComplete}
            onDeleteFile={handleDeleteFile}
          />
        )}

        {activeTab === 'preview' && selectedResource && (
          <ResourcePreview 
            resource={selectedResource}
            onBack={() => {
              setSelectedResource(null);
              setActiveTab('my-resources');
            }}
            onSave={handleSaveResourceChanges}
            onDuplicate={handleDuplicateResource}
          />
        )}
      </main>
    </div>
  );
}

// Inline decorative spinner to avoid extra file calls
function GraduationCapSpin(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
    </svg>
  );
}
