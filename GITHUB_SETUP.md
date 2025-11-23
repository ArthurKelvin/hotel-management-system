# Push to GitHub - Quick Guide

Your repository is initialized and ready! Follow these steps to push to GitHub:

## Step 1: Create a GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the "+" icon in the top right → "New repository"
3. Repository name: `hotel-management-system` (or your preferred name)
4. Description: "Self-hosted Hotel Management System - Complete solution with backend, frontend, and deployment configs"
5. Choose **Public** or **Private**
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click "Create repository"

## Step 2: Add GitHub Remote

After creating the repository, GitHub will show you commands. Use this one (replace `YOUR_USERNAME` with your GitHub username):

```bash
git remote add origin https://github.com/YOUR_USERNAME/hotel-management-system.git
```

Or if you prefer SSH:

```bash
git remote add origin git@github.com:YOUR_USERNAME/hotel-management-system.git
```

## Step 3: Push to GitHub

```bash
git branch -M main
git push -u origin main
```

If you get authentication errors, you may need to:
- Use a Personal Access Token instead of password
- Set up SSH keys
- Use GitHub CLI: `gh auth login`

## Quick Commands Summary

```bash
# Check current status
git status

# Add all changes
git add .

# Commit changes
git commit -m "Your commit message"

# Push to GitHub
git push origin main

# Pull latest changes
git pull origin main
```

## Configure Git User (Optional but Recommended)

If you haven't set your git user info globally:

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Troubleshooting

### Authentication Issues
- Use GitHub Personal Access Token: Settings → Developer settings → Personal access tokens
- Or use GitHub CLI: `gh auth login`

### Branch Name
If your default branch is `master` instead of `main`:
```bash
git branch -M main
```

### Remote Already Exists
If you need to change the remote URL:
```bash
git remote set-url origin https://github.com/YOUR_USERNAME/hotel-management-system.git
```

## Next Steps After Pushing

1. Add a repository description on GitHub
2. Add topics/tags: `hotel-management`, `nodejs`, `react`, `postgresql`, `self-hosted`
3. Enable GitHub Actions (if you want CI/CD)
4. Add collaborators if needed
5. Create releases for version tags

