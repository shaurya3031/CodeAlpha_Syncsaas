import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, query, where, getDocs, orderBy, onSnapshot, addDoc, updateDoc, doc, getDoc, serverTimestamp, arrayUnion } from 'firebase/firestore';
import { ChevronLeft, Plus, MoreHorizontal, MessageSquare, Clock, Paperclip, CheckCircle2, UserPlus, X } from 'lucide-react';
import { logActivity } from '../utils/activityService';

const COLUMNS = ['To Do', 'In Progress', 'Done'];

export default function ProjectBoard() {
  const { projectId } = useParams();
  const { currentUser } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTaskText, setNewTaskText] = useState({ 'To Do': '', 'In Progress': '', 'Done': '' });
  
  // Invite Modal State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');

  const [teamMembers, setTeamMembers] = useState([]);

  useEffect(() => {
    async function fetchProject() {
      try {
        const docRef = doc(db, 'projects', projectId);
        // We'll listen to the project document to update member count dynamically
        const unsubscribe = onSnapshot(docRef, async (docSnap) => {
          if (docSnap.exists()) {
            const projData = { id: docSnap.id, ...docSnap.data() };
            setProject(projData);

            // Fetch team member profiles
            if (projData.members && projData.members.length > 0) {
              const uidsToFetch = projData.members.slice(0, 10);
              const qUsers = query(collection(db, 'users'), where('uid', 'in', uidsToFetch));
              const userSnap = await getDocs(qUsers);
              setTeamMembers(userSnap.docs.map(d => d.data()));
            }
          }
        });
        return unsubscribe;
      } catch (error) {
        console.error("Error fetching project:", error);
      }
    }
    const unsubProject = fetchProject();
    return () => {
      unsubProject.then(unsub => unsub && unsub());
    };
  }, [projectId]);

  useEffect(() => {
    const q = query(collection(db, 'projects', projectId, 'tasks'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTasks(tasksData);
      setLoading(false);
    });
    return unsubscribe;
  }, [projectId]);

  async function handleAddTask(column) {
    const title = newTaskText[column].trim();
    if (!title) return;
    try {
      await addDoc(collection(db, 'projects', projectId, 'tasks'), {
        title: title,
        status: column,
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid,
      });
      setNewTaskText(prev => ({ ...prev, [column]: '' }));
      await logActivity(projectId, currentUser.uid, currentUser.displayName || 'User', 'added task', title);
    } catch (error) {
      console.error("Error adding task:", error);
    }
  }

  async function handleMoveTask(task, newStatus) {
    try {
      const taskRef = doc(db, 'projects', projectId, 'tasks', task.id);
      await updateDoc(taskRef, { status: newStatus });
      await logActivity(projectId, currentUser.uid, currentUser.displayName || 'User', `moved task to ${newStatus}`, task.title);
    } catch (error) {
      console.error("Error updating task:", error);
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    setInviteError('');
    setInviteSuccess('');
    if (!inviteEmail.trim()) return;

    setInviteLoading(true);
    try {
      // 1. Search for user by email
      const q = query(collection(db, 'users'), where('email', '==', inviteEmail.trim().toLowerCase()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setInviteError('No user found with that email address.');
        setInviteLoading(false);
        return;
      }

      const invitedUser = querySnapshot.docs[0].data();

      // 2. Check if already a member
      if (project.members.includes(invitedUser.uid)) {
        setInviteError('User is already a member of this project.');
        setInviteLoading(false);
        return;
      }

      // 3. Add user to project
      const projectRef = doc(db, 'projects', projectId);
      await updateDoc(projectRef, {
        members: arrayUnion(invitedUser.uid)
      });

      // 4. Log activity
      await logActivity(
        projectId, 
        currentUser.uid, 
        currentUser.displayName || 'User', 
        'added team member', 
        invitedUser.displayName || invitedUser.email
      );

      setInviteSuccess(`${invitedUser.displayName || invitedUser.email} has been added!`);
      setInviteEmail('');
      
      // Auto close after success
      setTimeout(() => {
        setIsInviteModalOpen(false);
        setInviteSuccess('');
      }, 2000);

    } catch (err) {
      console.error("Error inviting user:", err);
      setInviteError('Failed to invite user. Please try again.');
    }
    setInviteLoading(false);
  }

  if (loading || !project) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background/50 relative">
      
      {/* Header */}
      <header className="px-8 py-6 border-b border-white/5 bg-background/80 backdrop-blur-md sticky top-0 z-10 flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <Link to="/" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-muted-foreground hover:text-white hover:bg-white/10 transition">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center">
              {project.name}
            </h1>
            <div className="flex items-center text-xs text-muted-foreground mt-1 space-x-3">
              <span className="flex items-center"><CheckCircle2 className="w-3.5 h-3.5 mr-1 text-primary" /> Active Project</span>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <span>{project.members?.length || 1} Members</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="flex -space-x-2 mr-2">
            {teamMembers.map(member => (
              <div 
                key={member.uid} 
                title={member.displayName || member.email}
                className="w-8 h-8 rounded-full border-2 border-background bg-gradient-brand flex items-center justify-center text-[10px] font-bold text-white shadow-sm hover:-translate-y-0.5 hover:z-10 transition-transform cursor-pointer"
              >
                {member.displayName ? member.displayName.charAt(0).toUpperCase() : member.email.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
          <button 
            onClick={() => setIsInviteModalOpen(true)}
            className="px-4 py-2 bg-white/5 border border-white/10 text-foreground font-medium text-sm rounded-lg hover:bg-white/10 transition-colors hidden sm:flex items-center"
          >
            <UserPlus className="w-4 h-4 mr-2 text-muted-foreground" /> Invite
          </button>
          <button 
            onClick={() => {
              const input = document.getElementById('task-input-To Do');
              if (input) input.focus();
            }}
            className="px-4 py-2 bg-gradient-brand text-white font-medium text-sm rounded-lg hover:shadow-lg hover:shadow-primary/20 transition-all flex items-center"
          >
            <Plus className="w-4 h-4 mr-1" /> Add Task
          </button>
        </div>
      </header>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setIsInviteModalOpen(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-white transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h2 className="text-xl font-bold text-foreground mb-2 flex items-center">
              <UserPlus className="w-5 h-5 mr-2 text-primary" /> Invite to Project
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Enter the exact email address of the registered user you'd like to collaborate with.
            </p>

            {inviteError && <div className="mb-4 p-3 bg-destructive/20 border border-destructive/50 text-destructive-foreground text-sm rounded-lg">{inviteError}</div>}
            {inviteSuccess && <div className="mb-4 p-3 bg-green-500/20 border border-green-500/50 text-green-200 text-sm rounded-lg">{inviteSuccess}</div>}

            <form onSubmit={handleInvite}>
              <input
                type="email"
                placeholder="colleague@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
                className="w-full mb-4 px-4 py-2.5 border border-white/10 rounded-lg bg-black/30 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground placeholder:text-muted-foreground/50 transition-all"
              />
              <button
                type="submit"
                disabled={inviteLoading || !inviteEmail.trim()}
                className="w-full py-2.5 bg-gradient-brand text-white font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center"
              >
                {inviteLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Send Invite'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Kanban Board */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden p-8 custom-scrollbar">
        <div className="flex gap-6 h-full min-w-max pb-4">
          {COLUMNS.map((column, colIndex) => {
            const columnTasks = tasks.filter(t => t.status === column);
            
            return (
              <div key={column} className="w-[340px] flex flex-col max-h-full">
                
                {/* Column Header */}
                <div className="flex justify-between items-center mb-4 px-1">
                  <div className="flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${
                      colIndex === 0 ? 'bg-secondary' : colIndex === 1 ? 'bg-primary' : 'bg-green-500'
                    }`} />
                    <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider">{column}</h3>
                    <span className="bg-white/5 text-muted-foreground text-xs font-medium px-2 py-0.5 rounded-full border border-white/10">
                      {columnTasks.length}
                    </span>
                  </div>
                  <button className="text-muted-foreground hover:text-white transition p-1">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                {/* Task List */}
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {columnTasks.map(task => (
                    <div 
                      key={task.id} 
                      className="glass-card p-4 group cursor-grab active:cursor-grabbing relative overflow-hidden"
                    >
                      {/* Decorative side border */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1 opacity-0 group-hover:opacity-100 transition-opacity ${
                        colIndex === 0 ? 'bg-secondary' : colIndex === 1 ? 'bg-primary' : 'bg-green-500'
                      }`} />
                      
                      {/* Tags Mockup */}
                      <div className="flex space-x-2 mb-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-primary/20 text-primary border border-primary/20">Task</span>
                      </div>
                      
                      <h4 className="text-sm text-foreground font-medium mb-4 leading-snug group-hover:text-primary transition-colors">
                        {task.title}
                      </h4>
                      
                      <div className="flex justify-between items-center text-xs mt-auto pt-4 border-t border-white/5">
                        <div className="flex items-center space-x-3 text-muted-foreground">
                          <span className="flex items-center hover:text-primary transition cursor-pointer">
                            <MessageSquare className="w-3.5 h-3.5 mr-1" /> 0
                          </span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <select 
                            value={task.status} 
                            onChange={(e) => handleMoveTask(task, e.target.value)}
                            className="bg-black/30 text-muted-foreground border border-white/5 rounded py-1 px-1.5 focus:ring-1 focus:ring-primary text-[10px] cursor-pointer hover:bg-black/50 transition"
                          >
                            {COLUMNS.map(col => <option key={col} value={col}>{col}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Add Task Input inside column */}
                  <div className="pt-2 sticky bottom-0 bg-gradient-to-t from-background via-background to-transparent pb-1">
                    <div className="flex bg-black/20 border border-white/10 rounded-xl overflow-hidden focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-all shadow-inner">
                      <input
                        id={`task-input-${column}`}
                        type="text"
                        placeholder="Add new task..."
                        value={newTaskText[column]}
                        onChange={(e) => setNewTaskText(prev => ({ ...prev, [column]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddTask(column)}
                        className="flex-1 px-3 py-2.5 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                      />
                      <button 
                        onClick={() => handleAddTask(column)}
                        disabled={!newTaskText[column].trim()}
                        className="px-3 text-muted-foreground hover:text-primary transition disabled:opacity-30 bg-white/5"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
