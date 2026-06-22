import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { FolderKanban, Clock, MoreVertical, Plus } from 'lucide-react';
import { logActivity } from '../utils/activityService';

export default function Projects() {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState('');

  useEffect(() => {
    async function fetchProjects() {
      try {
        const q = query(collection(db, 'projects'), where('members', 'array-contains', currentUser.uid));
        const querySnapshot = await getDocs(q);
        const projectsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setProjects(projectsData);
      } catch (error) {
        console.error("Error fetching projects: ", error);
      } finally {
        setLoading(false);
      }
    }

    if (currentUser) fetchProjects();
  }, [currentUser]);

  async function handleCreateProject(e) {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    try {
      const docRef = await addDoc(collection(db, 'projects'), {
        name: newProjectName,
        createdAt: serverTimestamp(),
        ownerId: currentUser.uid,
        members: [currentUser.uid],
      });
      
      const newProj = { id: docRef.id, name: newProjectName, members: [currentUser.uid] };
      setProjects([...projects, newProj]);
      
      await logActivity(docRef.id, currentUser.uid, currentUser.displayName || 'User', 'created project', newProjectName);
      setNewProjectName('');
    } catch (error) {
      console.error("Error creating project: ", error);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col">
      <header className="flex justify-between items-end border-b border-white/5 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center">
            <FolderKanban className="w-8 h-8 mr-3 text-primary" />
            All Projects
          </h1>
          <p className="text-muted-foreground mt-2">Manage and view all your active projects.</p>
        </div>
      </header>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Create Project Card */}
        <div className="glass-card border-dashed border-white/20 p-6 flex flex-col justify-center items-center min-h-[160px]">
          <form onSubmit={handleCreateProject} className="w-full flex flex-col items-center">
            <input
              type="text"
              placeholder="New Project Name"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="w-full mb-4 px-4 py-2 border border-white/10 rounded-lg bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground placeholder:text-muted-foreground/50 transition-all"
            />
            <button
              type="submit"
              disabled={!newProjectName.trim()}
              className="flex items-center font-medium text-gradient hover:opacity-80 transition-opacity disabled:opacity-50"
            >
              <Plus className="w-5 h-5 mr-1" /> Create Project
            </button>
          </form>
        </div>

        {/* List Projects */}
        {loading ? (
          <div className="col-span-full py-10 flex justify-center">
            <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          projects.map(project => (
            <Link 
              key={project.id} 
              to={`/project/${project.id}`}
              className="glass-card p-6 flex flex-col relative overflow-hidden group"
            >
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              
              <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="w-10 h-10 rounded-lg bg-black/20 border border-white/5 flex items-center justify-center">
                  <FolderKanban className="w-5 h-5 text-secondary" />
                </div>
                <button className="text-muted-foreground hover:text-white transition-colors p-1" onClick={(e) => e.preventDefault()}>
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              
              <h3 className="text-lg font-semibold text-foreground mb-1 relative z-10">{project.name}</h3>
              <p className="text-xs text-muted-foreground flex items-center relative z-10">
                <Clock className="w-3 h-3 mr-1" /> Updated recently
              </p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
