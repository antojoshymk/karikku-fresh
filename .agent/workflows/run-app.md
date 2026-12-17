---
description: How to run the Karikku Fresh Fullstack Project
---

To run this project perfectly with all components (Frontend, Backend, and Database), follow these steps:

### 1. Start the Database (MongoDB)
The project is configured to use a local MongoDB instance. You need to have MongoDB installed on your system.
Open a terminal and run:
```powershell
mongod --dbpath ./db
```
*(Note: If the `./db` folder doesn't exist, create it first with `mkdir db`)*

### 2. Start the Backend and Frontend
Open a **new terminal** in the project root directory and run:
// turbo
```powershell
npm run dev
```
This command uses `concurrently` to start both:
- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:5173

### 3. Access the Application
- Open your browser and go to: **http://localhost:5173**
- If you haven't registered, click **"Sign up"** to create an account.
- Once logged in, you can search for products or use the **"Scan Ingredients"** feature.

### Troubleshooting
- **Port Conflict**: If port 5000 is busy, check if another node process is running.
- **DB Connection**: Ensure MongoDB is running on port 27017.
