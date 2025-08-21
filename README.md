# Smart Device Management Platform

A comprehensive backend system for managing smart devices, built with Node.js, Express, and PostgreSQL. This platform provides APIs for user authentication, device management, analytics, and automated device monitoring.

## 🚀 Features

### Core Functionality
- **User Management**: Secure registration and authentication with JWT
- **Device Management**: Full CRUD operations for smart devices
- **Real-time Monitoring**: Device heartbeat and status tracking
- **Analytics**: Comprehensive logging and usage statistics
- **Background Jobs**: Automated device maintenance and cleanup

### Advanced Features
- **Rate Limiting**: 100 requests/minute per user
- **Auto-deactivation**: Devices automatically marked inactive after 24h of inactivity
- **Comprehensive Logging**: Structured logging with Winston
- **Data Cleanup**: Automatic cleanup of old logs (90+ days)
- **Health Monitoring**: Built-in health checks and monitoring

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Authentication**: JWT with bcrypt
- **Validation**: Joi schema validation
- **Testing**: Jest + Supertest
- **Containerization**: Docker + Docker Compose
- **Logging**: Winston
- **Background Jobs**: node-cron

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 15+
- Docker & Docker Compose (optional)

## 🚀 Quick Start

### Option 1: Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smart-device-management-platform
   ```

2. **Start the application**
   ```bash
   docker-compose up -d
   ```

3. **Run database migrations**
   ```bash
   docker-compose exec app npm run db:migrate
   ```

4. **Seed sample data (optional)**
   ```bash
   docker-compose exec app npm run db:seed
   ```

The API will be available at `http://localhost:3000`

### Option 2: Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your database credentials
   ```

3. **Set up PostgreSQL database**
   ```bash
   # Create database
   createdb smart_device_platform
   
   # Run migrations
   npm run db:migrate
   
   # Seed data (optional)
   npm run db:seed
   ```

4. **Start the application**
   ```bash
   npm run dev
   ```

## 📚 API Documentation

### Authentication

#### POST /auth/signup
Create a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "role": "user"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

#### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### Device Management

#### POST /devices
Register a new device.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "Living Room Light",
  "type": "light",
  "status": "active"
}
```

#### GET /devices
List user's devices with filtering.

**Query Parameters:**
- `type`: Filter by device type
- `status`: Filter by device status
- `limit`: Number of results (default: 10)
- `offset`: Pagination offset (default: 0)

#### PATCH /devices/:id
Update device details.

#### DELETE /devices/:id
Remove a device.

#### POST /devices/:id/heartbeat
Update device heartbeat and status.

### Analytics

#### POST /devices/:id/logs
Create a log entry for a device.

**Request Body:**
```json
{
  "event": "units_consumed",
  "value": 2.5,
  "metadata": { "source": "smart_meter" }
}
```

#### GET /devices/:id/logs
Fetch device logs with pagination.

#### GET /devices/:id/usage
Get aggregated usage statistics.

**Query Parameters:**
- `range`: Time range (1h, 6h, 12h, 24h, 7d, 30d)

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 5432 |
| `DB_NAME` | Database name | smart_device_platform |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | - |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | JWT expiration | 24h |
| `RATE_LIMIT_MAX_REQUESTS` | Rate limit per window | 100 |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | 60000 |

## 🏗️ Project Structure

```
src/
├── database/          # Database configuration and migrations
├── middleware/        # Express middleware
├── routes/           # API route handlers
├── services/         # Business logic and background jobs
├── tests/            # Test files
├── utils/            # Utility functions
├── validations/      # Joi validation schemas
└── server.js         # Main application file
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: Prevents abuse
- **SQL Injection Protection**: Parameterized queries
- **CORS Protection**: Configurable cross-origin policies
- **Helmet**: Security headers

## 📊 Background Jobs

The platform runs several automated background jobs:

- **Hourly**: Auto-deactivate inactive devices (>24h)
- **Daily (2 AM)**: Clean up old logs (>90 days), generate usage reports

## 🐳 Docker

### Build Image
```bash
docker build -t smart-device-platform .
```

### Run Container
```bash
docker run -p 3000:3000 --env-file .env smart-device-platform
```

### Development with Docker Compose
```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

## 📝 API Testing

Import the provided Postman collection (`Smart_Device_Management_Platform.postman_collection.json`) to test all endpoints.

**Testing Flow:**
1. Create user account (POST /auth/signup)
2. Login to get JWT token (POST /auth/login)
3. Use token in Authorization header for protected endpoints
4. Test device management and analytics endpoints

## 🚀 Deployment

### Production Considerations

1. **Environment Variables**: Set secure production values
2. **Database**: Use production PostgreSQL instance
3. **SSL/TLS**: Enable HTTPS in production
4. **Monitoring**: Implement application monitoring
5. **Backup**: Regular database backups
6. **Scaling**: Consider load balancing for high traffic

### Environment Setup
```bash
NODE_ENV=production
JWT_SECRET=<strong-secret-key>
DB_HOST=<production-db-host>
DB_PASSWORD=<production-db-password>
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the documentation
2. Review existing issues
3. Create a new issue with detailed information

## 🔮 Future Enhancements

- **Real-time Updates**: WebSocket support for live device status
- **Device Groups**: Organize devices into logical groups
- **Advanced Analytics**: Machine learning insights
- **Mobile App**: React Native mobile application
- **API Versioning**: Support for multiple API versions
- **Multi-tenancy**: Support for multiple organizations
- **Device Templates**: Predefined device configurations
- **Integration APIs**: Third-party service integrations

---

**Built with ❤️ for the Curvvtech Backend Developer Assignment**

