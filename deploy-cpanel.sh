#!/bin/bash

# =============================================================================
# cPanel Backend Deployment Script
# =============================================================================
# This script automates the deployment of your Node.js backend on cPanel
# Run this script on your cPanel server via SSH
#
# Usage: bash deploy-cpanel.sh
# =============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# =============================================================================
# Helper Functions
# =============================================================================

print_header() {
    echo -e "\n${BLUE}================================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}================================================${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

ask_yes_no() {
    while true; do
        read -p "$1 (y/n): " yn
        case $yn in
            [Yy]* ) return 0;;
            [Nn]* ) return 1;;
            * ) echo "Please answer yes or no.";;
        esac
    done
}

# =============================================================================
# Configuration
# =============================================================================

print_header "cPanel Backend Deployment Script"

echo -e "This script will help you deploy your Node.js backend.\n"

# Get current directory
CURRENT_DIR=$(pwd)
print_info "Current directory: $CURRENT_DIR"

# Check if .env exists
if [ -f ".env" ]; then
    print_success ".env file found"
else
    print_warning ".env file not found"
fi

# Check if package.json exists
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Are you in the correct directory?"
    exit 1
fi

print_success "package.json found"

# =============================================================================
# Step 1: Check Node.js
# =============================================================================

print_header "Step 1: Checking Node.js Installation"

if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    print_success "Node.js installed: $NODE_VERSION"
    
    # Check if version is 18 or higher
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
    if [ "$NODE_MAJOR" -lt 18 ]; then
        print_warning "Node.js version is less than 18. Recommended: 18.x or higher"
        if ask_yes_no "Would you like to install Node.js 18 using NVM?"; then
            print_info "Installing NVM..."
            curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
            export NVM_DIR="$HOME/.nvm"
            [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
            
            print_info "Installing Node.js 18..."
            nvm install 18
            nvm use 18
            print_success "Node.js 18 installed"
        fi
    fi
else
    print_error "Node.js is not installed"
    if ask_yes_no "Would you like to install Node.js using NVM?"; then
        print_info "Installing NVM..."
        curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
        export NVM_DIR="$HOME/.nvm"
        [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
        
        print_info "Installing Node.js LTS..."
        nvm install --lts
        nvm use --lts
        print_success "Node.js installed"
    else
        print_error "Node.js is required. Exiting."
        exit 1
    fi
fi

# =============================================================================
# Step 2: Environment Variables
# =============================================================================

print_header "Step 2: Environment Configuration"

if [ -f ".env" ]; then
    print_success ".env file exists"
    if ask_yes_no "Would you like to edit the .env file?"; then
        ${EDITOR:-nano} .env
    fi
else
    print_warning ".env file not found"
    if ask_yes_no "Would you like to create a .env file now?"; then
        print_info "Creating .env file..."
        
        # Prompt for database credentials
        read -p "Enter database host (default: localhost): " DB_HOST
        DB_HOST=${DB_HOST:-localhost}
        
        read -p "Enter database name: " DB_NAME
        read -p "Enter database user: " DB_USER
        read -sp "Enter database password: " DB_PASSWORD
        echo ""
        
        read -p "Enter API port (default: 3001): " API_PORT
        API_PORT=${API_PORT:-3001}
        
        # Generate random JWT secret
        JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
        
        # Create .env file
        cat > .env << EOF
# Database Configuration
DB_HOST=$DB_HOST
DB_PORT=3306
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_NAME=$DB_NAME

# Server Configuration
NODE_ENV=production
API_PORT=$API_PORT
PORT=$API_PORT

# JWT Secret
VITE_JWT_SECRET=$JWT_SECRET

# Application Settings
APP_NAME=LOLC API
EOF
        
        print_success ".env file created"
    else
        print_error ".env file is required. Exiting."
        exit 1
    fi
fi

# Secure .env file
chmod 600 .env
print_success ".env file secured (permissions: 600)"

# =============================================================================
# Step 3: Install Dependencies
# =============================================================================

print_header "Step 3: Installing Dependencies"

if [ -d "node_modules" ]; then
    if ask_yes_no "node_modules exists. Would you like to reinstall dependencies?"; then
        print_info "Removing old node_modules..."
        rm -rf node_modules package-lock.json
        print_info "Installing dependencies (this may take several minutes)..."
        npm install --production
    else
        print_info "Skipping dependency installation"
    fi
else
    print_info "Installing dependencies (this may take several minutes)..."
    npm install --production
fi

print_success "Dependencies installed"

# =============================================================================
# Step 4: Database Setup
# =============================================================================

print_header "Step 4: Database Setup"

if ask_yes_no "Have you already imported the database schema?"; then
    print_success "Database schema already imported"
else
    print_info "You need to import the database schema manually"
    print_info "Option 1: Use phpMyAdmin in cPanel"
    print_info "Option 2: Run the following commands:"
    echo ""
    
    # Load DB credentials from .env
    source .env
    
    echo "cd $CURRENT_DIR/database"
    echo "mysql -u $DB_USER -p $DB_NAME < migrations/001_initial_schema.sql"
    echo "mysql -u $DB_USER -p $DB_NAME < migrations/002_initial_data.sql"
    echo "mysql -u $DB_USER -p $DB_NAME < migrations/003_add_file_storage.sql"
    echo "mysql -u $DB_USER -p $DB_NAME < migrations/004_add_zones_system.sql"
    echo "mysql -u $DB_USER -p $DB_NAME < migrations/005_add_content_zones.sql"
    echo ""
    
    if ask_yes_no "Would you like to run these commands now?"; then
        if [ -d "database/migrations" ]; then
            cd database
            for migration in migrations/*.sql; do
                print_info "Importing $(basename $migration)..."
                mysql -u "$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" < "$migration"
                print_success "$(basename $migration) imported"
            done
            cd ..
        else
            print_error "database/migrations directory not found"
        fi
    fi
fi

# =============================================================================
# Step 5: Test Database Connection
# =============================================================================

print_header "Step 5: Testing Database Connection"

print_info "Testing database connection..."

TEST_RESULT=$(node -e "
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME
        });
        await pool.execute('SELECT 1');
        console.log('SUCCESS');
        await pool.end();
    } catch (error) {
        console.log('FAILED:', error.message);
        process.exit(1);
    }
})();
" 2>&1)

if [[ $TEST_RESULT == *"SUCCESS"* ]]; then
    print_success "Database connection successful"
else
    print_error "Database connection failed: $TEST_RESULT"
    print_warning "Please check your database credentials in .env"
    if ! ask_yes_no "Continue anyway?"; then
        exit 1
    fi
fi

# =============================================================================
# Step 6: PM2 Setup
# =============================================================================

print_header "Step 6: PM2 Process Manager Setup"

if command -v pm2 &> /dev/null; then
    print_success "PM2 is installed"
else
    print_warning "PM2 is not installed"
    if ask_yes_no "Would you like to install PM2?"; then
        print_info "Installing PM2 globally..."
        npm install -g pm2
        print_success "PM2 installed"
    fi
fi

if command -v pm2 &> /dev/null; then
    APP_NAME="lolc-api"
    
    # Check if app is already running
    if pm2 list | grep -q "$APP_NAME"; then
        print_info "Application is already running in PM2"
        if ask_yes_no "Would you like to restart it?"; then
            print_info "Restarting application..."
            pm2 restart $APP_NAME
            print_success "Application restarted"
        fi
    else
        print_info "Starting application with PM2..."
        pm2 start server.cjs --name "$APP_NAME" --node-args="--max-old-space-size=4096"
        print_success "Application started"
    fi
    
    # Save PM2 configuration
    pm2 save
    print_success "PM2 configuration saved"
    
    # Setup PM2 startup
    if ! pm2 startup | grep -q "already"; then
        print_info "Setting up PM2 to start on system boot..."
        STARTUP_CMD=$(pm2 startup | grep "sudo" | tail -1)
        print_info "Please run this command manually with sudo:"
        echo "$STARTUP_CMD"
    fi
fi

# =============================================================================
# Step 7: Test Application
# =============================================================================

print_header "Step 7: Testing Application"

# Load port from .env
source .env
API_PORT=${API_PORT:-3001}

print_info "Waiting for application to start..."
sleep 3

# Test health endpoint
print_info "Testing health endpoint..."
HEALTH_RESPONSE=$(curl -s http://localhost:$API_PORT/api/health || echo "FAILED")

if [[ $HEALTH_RESPONSE == *"healthy"* ]]; then
    print_success "Health check passed"
    echo "$HEALTH_RESPONSE" | python -m json.tool 2>/dev/null || echo "$HEALTH_RESPONSE"
else
    print_error "Health check failed"
    print_info "Response: $HEALTH_RESPONSE"
    print_warning "Check application logs: pm2 logs $APP_NAME"
fi

# Test test endpoint
print_info "Testing test endpoint..."
TEST_RESPONSE=$(curl -s http://localhost:$API_PORT/api/test || echo "FAILED")

if [[ $TEST_RESPONSE == *"API server is running"* ]]; then
    print_success "Test endpoint passed"
else
    print_warning "Test endpoint check inconclusive"
fi

# =============================================================================
# Step 8: Display Status
# =============================================================================

print_header "Step 8: Deployment Status"

if command -v pm2 &> /dev/null; then
    print_info "PM2 Process Status:"
    pm2 list
    
    echo ""
    print_info "Recent Logs:"
    pm2 logs $APP_NAME --lines 15 --nostream
fi

# =============================================================================
# Summary
# =============================================================================

print_header "Deployment Summary"

echo -e "${GREEN}✓ Node.js installation verified${NC}"
echo -e "${GREEN}✓ Environment variables configured${NC}"
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo -e "${GREEN}✓ Database connection tested${NC}"

if command -v pm2 &> /dev/null && pm2 list | grep -q "$APP_NAME"; then
    echo -e "${GREEN}✓ Application running with PM2${NC}"
else
    echo -e "${YELLOW}⚠ Application may not be running${NC}"
fi

echo ""
print_info "Next Steps:"
echo "1. Test your API endpoints:"
echo "   curl http://localhost:$API_PORT/api/health"
echo "   curl http://localhost:$API_PORT/api/test"
echo ""
echo "2. Setup SSL certificate in cPanel (if not done)"
echo "   - Go to SSL/TLS Status"
echo "   - Run AutoSSL for your domain"
echo ""
echo "3. Update your frontend to use the production API URL"
echo ""
echo "4. Monitor logs:"
echo "   pm2 logs $APP_NAME"
echo ""
echo "5. Useful PM2 commands:"
echo "   pm2 restart $APP_NAME  # Restart application"
echo "   pm2 stop $APP_NAME     # Stop application"
echo "   pm2 logs $APP_NAME     # View logs"
echo "   pm2 monit              # Monitor resources"
echo ""

print_success "Deployment script completed!"
print_info "Your API should be accessible at: http://localhost:$API_PORT/api"

# =============================================================================
# End of Script
# =============================================================================





