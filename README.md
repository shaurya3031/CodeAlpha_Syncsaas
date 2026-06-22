# Project Management Tool

A modern, responsive project management application built with React, Vite, TailwindCSS, and Firebase. It provides a collaborative workspace for teams to manage tasks, track progress, and communicate effectively.

## Features

- **User Authentication**: Secure sign-up, login, and session management using Firebase Authentication.
- **Dashboard**: A central hub to view an overview of projects and tasks.
- **Project Boards**: Kanban-style project boards to track task progress and manage workflows.
- **Team Collaboration**: Features for team members to collaborate and assign tasks.
- **Modern UI**: A sleek, glassmorphic user interface built with TailwindCSS.

## Tech Stack

- **Frontend Framework**: React 19 + Vite
- **Styling**: TailwindCSS, Lucide React (icons)
- **Backend / BaaS**: Firebase (Authentication, Database)
- **Routing**: React Router DOM

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- A Firebase account and project

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repository-url>
   cd project-management-tool
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up Firebase:
   - Create a Firebase project in the Firebase Console.
   - Add a web app to your Firebase project.
   - Update the Firebase configuration in `src/firebase.js` with your project's credentials.

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to `http://localhost:5173/`.
