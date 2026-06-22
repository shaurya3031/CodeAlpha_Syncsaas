import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Users, FolderKanban, Mail, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Team() {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTeamData() {
      try {
        // 1. Fetch Projects
        const qProjects = query(collection(db, 'projects'), where('members', 'array-contains', currentUser.uid));
        const projectSnap = await getDocs(qProjects);
        const projectsData = projectSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setProjects(projectsData);

        if (projectsData.length === 0) {
          setLoading(false);
          return;
        }

        // 2. Extract all unique member UIDs
        const allMemberIds = [...new Set(projectsData.flatMap(p => p.members))];

        // 3. Fetch Team Members (chunking to 10 for 'in' query limit)
        const userIdsToFetch = allMemberIds.slice(0, 10);
        if (userIdsToFetch.length > 0) {
          const qUsers = query(collection(db, 'users'), where('uid', 'in', userIdsToFetch));
          const userSnap = await getDocs(qUsers);
          
          const map = {};
          userSnap.docs.forEach(doc => {
            const data = doc.data();
            map[data.uid] = data;
          });
          setUserMap(map);
        }

      } catch (error) {
        console.error("Error fetching team data: ", error);
      } finally {
        setLoading(false);
      }
    }

    if (currentUser) {
      fetchTeamData();
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col">
      <header className="flex justify-between items-end border-b border-white/5 pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center">
            <Users className="w-8 h-8 mr-3 text-primary" />
            Team Management
          </h1>
          <p className="text-muted-foreground mt-2">View and manage the people you collaborate with across your projects.</p>
        </div>
      </header>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center">
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <FolderKanban className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">No Projects Yet</h2>
          <p className="text-muted-foreground max-w-md">Create a project from the dashboard to start collaborating with your team.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {projects.map(project => (
            <div key={project.id} className="glass-card overflow-hidden">
              {/* Project Header */}
              <div className="px-6 py-4 border-b border-white/5 bg-black/20 flex justify-between items-center">
                <div className="flex items-center">
                  <FolderKanban className="w-5 h-5 text-secondary mr-3" />
                  <h2 className="text-lg font-semibold text-foreground">{project.name}</h2>
                  <span className="ml-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/20 text-primary border border-primary/20">
                    {project.members?.length || 1} {project.members?.length === 1 ? 'Member' : 'Members'}
                  </span>
                </div>
                <Link 
                  to={`/project/${project.id}`}
                  className="text-sm font-medium text-muted-foreground hover:text-white transition flex items-center"
                >
                  Go to Project <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
              
              {/* Members List */}
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {project.members?.map(uid => {
                    const user = userMap[uid] || { uid, displayName: 'Unknown User', email: 'Loading or hidden' };
                    const isOwner = project.ownerId === uid;
                    
                    return (
                      <div key={uid} className="flex items-center p-4 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 transition group">
                        <div className="w-12 h-12 rounded-full bg-gradient-brand flex items-center justify-center text-lg font-bold text-white shadow-sm shrink-0">
                          {user.displayName ? user.displayName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-4 flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-foreground truncate flex items-center">
                            {user.displayName || user.email.split('@')[0]}
                            {uid === currentUser.uid && <span className="ml-2 text-[10px] text-muted-foreground">(You)</span>}
                          </h3>
                          <p className="text-xs text-muted-foreground truncate flex items-center mt-0.5">
                            <Mail className="w-3 h-3 mr-1" /> {user.email}
                          </p>
                        </div>
                        {isOwner && (
                          <div className="ml-2 px-2 py-1 rounded bg-secondary/20 text-secondary text-[10px] font-bold tracking-wider uppercase border border-secondary/20">
                            Owner
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
