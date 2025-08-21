#!/bin/bash

# Smart Device Management Platform Deployment Script
# This script helps deploy the application to production

set -e

echo "🚀 Smart Device Management Platform Deployment Script"
echo "=================================================="

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   echo "❌ This script should not be run as root"
   exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Please create one from env.example"
    exit 1
fi

echo "✅ Prerequisites check passed"

# Function to deploy
deploy() {
    echo "🔄 Starting deployment..."
    
    # Pull latest changes
    echo "📥 Pulling latest changes..."
    git pull origin main
    
    # Build and start services
    echo "🔨 Building and starting services..."
    docker-compose down
    docker-compose build --no-cache
    docker-compose up -d
    
    # Wait for services to be healthy
    echo "⏳ Waiting for services to be healthy..."
    sleep 30
    
    # Check if services are running
    if docker-compose ps | grep -q "Up"; then
        echo "✅ Services are running successfully"
    else
        echo "❌ Services failed to start"
        docker-compose logs
        exit 1
    fi
    
    # Run database migrations
    echo "🗄️ Running database migrations..."
    docker-compose exec -T app npm run db:migrate
    
    echo "🎉 Deployment completed successfully!"
    echo "🌐 Application is available at: http://localhost:3000"
    echo "📊 Health check: http://localhost:3000/health"
}

# Function to rollback
rollback() {
    echo "🔄 Rolling back to previous version..."
    
    # Get the previous commit
    PREVIOUS_COMMIT=$(git log --oneline -2 | tail -1 | awk '{print $1}')
    
    echo "📋 Rolling back to commit: $PREVIOUS_COMMIT"
    
    # Checkout previous commit
    git checkout $PREVIOUS_COMMIT
    
    # Rebuild and restart
    docker-compose down
    docker-compose build --no-cache
    docker-compose up -d
    
    echo "✅ Rollback completed"
}

# Function to show status
status() {
    echo "📊 Service Status:"
    docker-compose ps
    
    echo ""
    echo "📋 Recent logs:"
    docker-compose logs --tail=20
}

# Function to show help
show_help() {
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  deploy    Deploy the application (default)"
    echo "  rollback  Rollback to previous version"
    echo "  status    Show service status and logs"
    echo "  help      Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0              # Deploy application"
    echo "  $0 deploy       # Deploy application"
    echo "  $0 rollback     # Rollback to previous version"
    echo "  $0 status       # Show status"
}

# Main script logic
case "${1:-deploy}" in
    "deploy")
        deploy
        ;;
    "rollback")
        rollback
        ;;
    "status")
        status
        ;;
    "help"|"-h"|"--help")
        show_help
        ;;
    *)
        echo "❌ Unknown command: $1"
        show_help
        exit 1
        ;;
esac

echo ""
echo "📚 For more information, see README.md"
echo "🆘 For issues, check the logs: docker-compose logs -f"
echo "🔄 Restart services: docker-compose restart"
echo "📤 Update application: git pull && ./deploy.sh"

