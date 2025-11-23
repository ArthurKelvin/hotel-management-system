# Supabase Setup Guide

This guide will help you set up Supabase as your database for the Hotel Management System.

## Step 1: Create Supabase Account

1. Go to [supabase.com](https://supabase.com)
2. Sign up for a free account (or sign in if you already have one)
3. Click "New Project"

## Step 2: Create a New Project

1. **Project Name**: `hotel-management-system` (or your preferred name)
2. **Database Password**: Create a strong password (save this!)
3. **Region**: Choose the closest region to your users
4. Click "Create new project"
5. Wait 2-3 minutes for the project to be provisioned

## Step 3: Get Connection String

1. Go to your project dashboard
2. Click on **Settings** (gear icon) → **Database**
3. Scroll down to **Connection string**
4. Select **URI** tab
5. Copy the connection string (it looks like):
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
   ```
6. Replace `[YOUR-PASSWORD]` with the password you set when creating the project

## Step 4: Configure Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Paste your connection string:
   ```env
   DATABASE_URL=postgresql://postgres:your_password@db.xxxxx.supabase.co:5432/postgres
   ```
3. Add other required environment variables (see `.env.example`)

## Step 5: Initialize Database Schema

The database schema will be automatically created when you start the backend server for the first time.

Alternatively, you can run it manually:

1. Go to Supabase Dashboard → **SQL Editor**
2. Open `backend/database/schema.sql`
3. Copy the entire contents
4. Paste into SQL Editor
5. Click "Run"

## Step 6: Verify Setup

1. Start your backend server:
   ```bash
   cd backend
   npm run dev
   ```

2. Check the logs - you should see:
   - "Database connection successful"
   - "Database schema created/verified"
   - "Default super admin created"

3. Test the connection:
   - Go to Supabase Dashboard → **Table Editor**
   - You should see all the tables (users, rooms, bookings, etc.)

## Step 7: Access Your Database

### Via Supabase Dashboard
- **Table Editor**: View and edit data
- **SQL Editor**: Run SQL queries
- **Database**: View connection info, backups, etc.

### Via Connection String
Use the connection string in any PostgreSQL client:
- pgAdmin
- DBeaver
- psql command line
- Any PostgreSQL-compatible tool

## Security Best Practices

1. **Never commit `.env` file** - It's already in `.gitignore`
2. **Use environment-specific passwords** - Different passwords for dev/prod
3. **Enable Row Level Security (RLS)** - Supabase provides RLS features
4. **Use connection pooling** - Supabase handles this automatically
5. **Enable SSL** - Already configured in the connection

## Supabase Features You Can Use

### 1. Automatic Backups
- Free tier: Point-in-time recovery
- Paid tiers: Daily automated backups

### 2. Real-time Subscriptions
- Can be added for live updates (room status, bookings, etc.)

### 3. Authentication
- Can integrate Supabase Auth if needed (currently using JWT)

### 4. Storage
- Can use Supabase Storage for file uploads (ID documents, signatures)

### 5. Edge Functions
- Can deploy serverless functions for additional features

## Troubleshooting

### Connection Issues

**Error: "Connection timeout"**
- Check your internet connection
- Verify the connection string is correct
- Check if your IP is allowed (Supabase allows all by default)

**Error: "Password authentication failed"**
- Verify the password in your connection string
- Reset password in Supabase Dashboard → Settings → Database

**Error: "Database does not exist"**
- The database name should be `postgres` (default)
- Don't change the database name in the connection string

### Schema Issues

**Error: "relation already exists"**
- This is normal if you've run the schema before
- The system will continue with existing tables

**Error: "permission denied"**
- Make sure you're using the `postgres` user
- Check that your connection string uses the correct credentials

## Migration from Local PostgreSQL

If you're migrating from a local PostgreSQL database:

1. Export your local database:
   ```bash
   pg_dump -U postgres hotel_management > backup.sql
   ```

2. Import to Supabase:
   - Go to Supabase SQL Editor
   - Paste the contents of `backup.sql`
   - Run it

3. Update your `.env` file with the Supabase connection string

## Free Tier Limits

Supabase free tier includes:
- 500 MB database space
- 2 GB bandwidth
- Unlimited API requests
- Automatic backups

For production use, consider upgrading to a paid plan.

## Support

- Supabase Docs: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com
- Project Issues: Check GitHub issues

