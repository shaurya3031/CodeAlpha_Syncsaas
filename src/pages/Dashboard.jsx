import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, Clock, MoreVertical, Activity, Users } from 'lucide-react';
import { logActivity } from '../utils/activityService';
import { formatDistanceToNow } from 'date-fns';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [newProjectName, setNewProjectName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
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

        const projectIds = projectsData.map(p => p.id);
        const allMemberIds = [...new Set(projectsData.flatMap(p => p.members))];

        // 2. Fetch Team Members (chunking to 10 for 'in' query limit)
        const userIdsToFetch = allMemberIds.slice(0, 10);
        if (userIdsToFetch.length > 0) {
          const qUsers = query(collection(db, 'users'), where('uid', 'in', userIdsToFetch));
          const userSnap = await getDocs(qUsers);
          setTeamMembers(userSnap.docs.map(d => d.data()));
        }

        // 3. Fetch Activities (for these projects)
        // Note: Firestore requires a composite index for 'in' + 'orderBy' if ordering by non-equality field. 
        // We might just fetch recent global activities for simplicity if index fails, but let's try.
        // Actually, let's just fetch all recent activities globally for MVP, filter in memory if needed, 
        // OR better yet, let's just query where projectId in projectIds.
        const projectIdsToFetch = projectIds.slice(0, 10);
        const qActivities = query(
          collection(db, 'activities'), 
          where('projectId', 'in', projectIdsToFetch),
          orderBy('createdAt', 'desc'),
          limit(10)
        );
        
        try {
          const activitySnap = await getDocs(qActivities);
          setActivities(activitySnap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (idxErr) {
          console.warn("Index missing for activities, fetching without ordering", idxErr);
          const qActFallback = query(collection(db, 'activities'), where('projectId', 'in', projectIdsToFetch), limit(10));
          const actSnap = await getDocs(qActFallback);
          // sort in memory
          const acts = actSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          acts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
          setActivities(acts);
        }

      } catch (error) {
        console.error("Error fetching dashboard data: ", error);
      } finally {
        setLoading(false);
      }
    }

    if (currentUser) {
      fetchDashboardData();
    }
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
      
      // Log activity
      await logActivity(docRef.id, currentUser.uid, currentUser.displayName || 'User', 'created project', newProjectName);
      
      // Optimistically add activity
      setActivities([{
        id: Date.now().toString(),
        userName: currentUser.displayName || 'User',
        action: 'created project',
        target: newProjectName,
        createdAt: { toDate: () => new Date() }
      }, ...activities]);

      setNewProjectName('');
    } catch (error) {
      console.error("Error creating project: ", error);
    }
  }

  function formatTime(timestamp) {
    if (!timestamp) return 'just now';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return formatDistanceToNow(date, { addSuffix: true });
  }

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Main Content Area */}
      <div className="flex-1 space-y-8">
        
        {/* Header */}
        <header className="flex justify-between items-end border-b border-white/5 pb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight mb-2">
              Good morning, {currentUser?.displayName?.split(' ')[0] || 'User'} 👋
            </h1>
            <p className="text-muted-foreground">Here's what's happening with your projects today.</p>
          </div>
          <Link to="/projects" className="hidden sm:flex items-center px-4 py-2 bg-gradient-brand text-white font-medium rounded-lg hover:shadow-lg hover:shadow-primary/20 transition-all">
            <FolderKanban className="w-5 h-5 mr-2" /> View Projects
          </Link>
        </header>

        {/* Projects Grid */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold flex items-center">
              <FolderKanban className="w-5 h-5 mr-2 text-primary" /> Active Projects
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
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
        </section>
      </div>

      {/* Right Sidebar (Activity & Team) */}
      <div className="w-full lg:w-80 flex flex-col space-y-8">
        
        {/* Team Section */}
        <section className="glass rounded-2xl p-6 border border-white/5">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4 flex items-center">
            <Users className="w-4 h-4 mr-2" /> Your Team
          </h3>
          <div className="flex -space-x-3">
            {teamMembers.length > 0 ? teamMembers.map((member, i) => (
              <div key={member.uid} title={member.displayName || member.email} className="w-10 h-10 rounded-full bg-gradient-to-tr from-secondary to-primary border-2 border-background flex items-center justify-center text-white text-xs font-bold shadow-md transform transition hover:-translate-y-1 hover:z-10 cursor-pointer">
                {member.displayName ? member.displayName.charAt(0).toUpperCase() : member.email.charAt(0).toUpperCase()}
              </div>
            )) : (
              <span className="text-sm text-muted-foreground">No members found</span>
            )}
            {teamMembers.length >= 10 && (
              <div className="w-10 h-10 rounded-full bg-black/40 border-2 border-background flex items-center justify-center text-muted-foreground text-xs font-medium shadow-md hover:bg-black/60 transition cursor-pointer">
                +
              </div>
            )}
          </div>
        </section>

        {/* Activity Feed */}
        <section className="glass rounded-2xl p-6 border border-white/5 flex-1">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-6 flex items-center">
            <Activity className="w-4 h-4 mr-2" /> Recent Activity
          </h3>
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
            {activities.length > 0 ? activities.map((activity) => (
              <div key={activity.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white/10 bg-black/40 text-primary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                  <span className="text-xs font-bold">{activity.userName ? activity.userName.charAt(0).toUpperCase() : '?'}</span>
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-white/5 bg-black/20 shadow-sm ml-4 md:ml-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-foreground truncate max-w-[100px]">{activity.userName || 'Unknown'}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{formatTime(activity.createdAt)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground line-clamp-2">
                    {activity.action} <span className="text-foreground font-medium">{activity.target}</span>
                  </div>
                </div>
              </div>
            )) : (
              <span className="text-sm text-muted-foreground text-center block">No recent activity</span>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
