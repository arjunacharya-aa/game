# Backend Setup Guide

This guide will help you set up the backend server so your data syncs across all devices (phone, desktop, etc.).

## 🚀 Quick Start

### Step 1: Install Dependencies

Open a terminal in the project folder and run:

```bash
npm install
```

This will install:
- Express (web server)
- SQLite3 (database)
- CORS (for cross-origin requests)
- Body-parser (for handling requests)

### Step 2: Start the Server

Run the server:

```bash
npm start
```

Or for development with auto-restart:

```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Step 3: Access Your Website

Open your browser and go to:
- `http://localhost:3000` (when running locally)

## 📦 Deployment Options

### Option 1: Deploy to Heroku (Recommended - Free)

1. **Install Heroku CLI**: Download from https://devcenter.heroku.com/articles/heroku-cli

2. **Login to Heroku**:
   ```bash
   heroku login
   ```

3. **Create a Heroku app**:
   ```bash
   heroku create your-app-name
   ```

4. **Deploy**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git push heroku main
   ```

5. **Your website will be live at**: `https://your-app-name.herokuapp.com`

### Option 2: Deploy to Railway (Free Tier Available)

1. Go to https://railway.app
2. Sign up/login
3. Click "New Project"
4. Select "Deploy from GitHub repo" or "Deploy from local directory"
5. Railway will automatically detect Node.js and install dependencies
6. Your site will be live automatically!

### Option 3: Deploy to Render (Free Tier Available)

1. Go to https://render.com
2. Sign up/login
3. Click "New +" → "Web Service"
4. Connect your GitHub repo or upload files
5. Set:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Click "Create Web Service"
7. Your site will be live!

### Option 4: Deploy to Vercel/Netlify (Static + Serverless)

For these platforms, you'll need to use their serverless functions. Contact me if you need help with this setup.

## 🔧 Configuration

### Database

The database file (`database.sqlite`) will be created automatically when you first run the server. This file stores all your data.

**Important**: Make sure to backup this file regularly! It contains all user data.

### Port Configuration

By default, the server runs on port 3000. You can change this by setting the `PORT` environment variable:

```bash
PORT=8080 npm start
```

## 📱 How It Works

1. **User Registration/Login**: Data is stored in the SQLite database
2. **Coins/Balance**: Synced to backend whenever it changes
3. **Withdrawals**: Saved to backend, visible across all devices
4. **Payments**: Saved to backend, admin can approve from any device
5. **Tournaments**: Registrations saved to backend
6. **QR Codes**: Uploaded QR codes sync across devices

## 🔒 Security Notes

- Passwords are stored in plain text (for simplicity). In production, you should hash them.
- The admin password is stored in the database and can be changed.
- Consider adding authentication tokens for better security.

## 🐛 Troubleshooting

### Server won't start
- Make sure port 3000 is not already in use
- Check that all dependencies are installed: `npm install`

### Database errors
- Delete `database.sqlite` and restart the server (this will reset all data)
- Make sure the folder has write permissions

### Data not syncing
- Check browser console for errors
- Make sure the server is running
- Verify the API service is loaded: Check browser console for "✅ Backend API Service ready"

## 📞 Support

If you encounter any issues:
1. Check the server console for error messages
2. Check the browser console (F12) for JavaScript errors
3. Make sure the server is running and accessible

## 🎉 Success!

Once deployed, your data will sync across all devices:
- ✅ Register on desktop → Login on phone (same account)
- ✅ Earn coins on phone → See balance on desktop
- ✅ Submit withdrawal on phone → Admin sees it on desktop
- ✅ All data is centralized and synced!
