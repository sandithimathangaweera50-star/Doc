#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Create a ZIP file with all backend files needed for cPanel deployment
"""

import zipfile
import os
import sys
from pathlib import Path

# Set UTF-8 encoding for Windows console
if sys.platform == 'win32':
    import codecs
    sys.stdout = codecs.getwriter('utf-8')(sys.stdout.buffer, 'strict')
    sys.stderr = codecs.getwriter('utf-8')(sys.stderr.buffer, 'strict')

print('Creating backend deployment ZIP file...\n')

# Files and folders to include
files_to_include = [
    'server.cjs',
    'package.json',
    'package-lock.json',
    'CPANEL_DEPLOYMENT_GUIDE.md',
    'QUICK_DEPLOYMENT_CHECKLIST.md',
    'DEPLOYMENT_README.md',
    'TROUBLESHOOTING.md',
    'FRONTEND_CONFIGURATION.md',
    'deploy-cpanel.sh'
]

folders_to_include = [
    'database'
]

zip_filename = 'backend-cpanel-deployment.zip'

# Create .env.example content
env_example = """# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_cpanel_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_cpanel_database_name

# Server Configuration
NODE_ENV=production
API_PORT=3001
PORT=3001

# JWT Secret (Generate a random string)
VITE_JWT_SECRET=your-very-secret-random-string-change-this

# Application Settings
APP_NAME=LOLC API
"""

readme_content = """# Backend Deployment Files

This ZIP contains all the files needed to deploy your Node.js backend to cPanel.

## What's Included:

1. server.cjs - Main backend server file
2. package.json - Dependencies list
3. package-lock.json - Locked dependency versions
4. database/ - All database migration files
5. .env.example - Environment variables template
6. Deployment Guides (5 comprehensive documents)
7. deploy-cpanel.sh - Automated deployment script

## Quick Start:

1. Extract this ZIP to your cPanel server
2. Create .env file (copy from .env.example and add your credentials)
3. Run: npm install
4. Import database schema using phpMyAdmin
5. Start: pm2 start server.cjs --name lolc-api
6. Test: curl http://localhost:3001/api/health

## Documentation:

- Read DEPLOYMENT_README.md for overview
- Follow CPANEL_DEPLOYMENT_GUIDE.md for step-by-step instructions
- Use QUICK_DEPLOYMENT_CHECKLIST.md for quick reference
- Refer to TROUBLESHOOTING.md if you encounter issues

## Important Notes:

- node_modules is NOT included (install with npm install on server)
- DO NOT upload .env file to version control
- Create .env file on server with your actual credentials

Time Estimate: ~60 minutes for first deployment

Good luck with your deployment!
"""

# Remove old ZIP if exists
if os.path.exists(zip_filename):
    os.remove(zip_filename)
    print(f'Removed old {zip_filename}\n')

# Create ZIP file
file_count = 0
with zipfile.ZipFile(zip_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
    # Add individual files
    for file in files_to_include:
        if os.path.exists(file):
            zipf.write(file, file)
            print(f'  + Added: {file}')
            file_count += 1
        else:
            print(f'  - Not found: {file}')
    
    # Add folders recursively
    for folder in folders_to_include:
        if os.path.exists(folder):
            folder_file_count = 0
            for root, dirs, files in os.walk(folder):
                for file in files:
                    file_path = os.path.join(root, file)
                    arcname = file_path
                    zipf.write(file_path, arcname)
                    folder_file_count += 1
            print(f'  + Added folder: {folder}/ ({folder_file_count} files)')
            file_count += folder_file_count
        else:
            print(f'  - Not found: {folder}/')
    
    # Add .env.example
    zipf.writestr('.env.example', env_example)
    print('  + Added: .env.example')
    file_count += 1
    
    # Add README
    zipf.writestr('README_DEPLOYMENT.txt', readme_content)
    print('  + Added: README_DEPLOYMENT.txt')
    file_count += 1

# Get file size
file_size = os.path.getsize(zip_filename) / (1024 * 1024)
full_path = os.path.abspath(zip_filename)

print(f'\n{"="*60}')
print(f'SUCCESS: ZIP file created successfully!')
print(f'{"="*60}')
print(f'\nFile Details:')
print(f'   Name: {zip_filename}')
print(f'   Size: {file_size:.2f} MB')
print(f'   Files: {file_count}')
print(f'   Location: {full_path}')

print(f'\nPackage Contents:')
print('   + server.cjs (main backend server)')
print('   + package.json & package-lock.json (dependencies)')
print('   + database/ folder (all SQL migration files)')
print('   + .env.example (environment variables template)')
print('   + 5 comprehensive deployment guides')
print('   + deploy-cpanel.sh (automated deployment script)')
print('   + README_DEPLOYMENT.txt (quick start guide)')

print(f'\nNext Steps:')
print('   1. Upload this ZIP file to your cPanel server')
print('   2. Extract it in your desired directory (e.g., ~/public_html/api)')
print('   3. Read README_DEPLOYMENT.txt inside the ZIP')
print('   4. Follow CPANEL_DEPLOYMENT_GUIDE.md for detailed instructions')

print(f'\nHappy deploying!')
print(f'{"="*60}\n')

