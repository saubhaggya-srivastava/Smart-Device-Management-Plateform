# Smart Device Management Platform - API Documentation

## Overview

This document provides comprehensive API documentation for the Smart Device Management Platform. All endpoints return JSON responses and use standard HTTP status codes.

**Base URL:** `http://localhost:3000` (development) or your production domain

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Response Format

All API responses follow this standard format:

```json
{
  "success": true/false,
  "message": "Human readable message",
  "data": {}, // Optional response data
  "pagination": {} // Optional pagination info
}
```

## Error Responses

Error responses include:

```json
{
  "success": false,
  "message": "Error description",
  "details": ["Validation error details"] // Optional
}
```

## HTTP Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (Validation errors)
- `401` - Unauthorized (Missing or invalid token)
- `403` - Forbidden (Insufficient permissions)
- `404` - Not Found
- `409` - Conflict (Resource already exists)
- `429` - Too Many Requests (Rate limit exceeded)
- `500` - Internal Server Error

---

## Authentication Endpoints

### 1. User Registration

**POST** `/auth/signup`

Creates a new user account.

**Request Body:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123",
  "role": "user"
}
```

**Response (201):**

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

**Validation Rules:**

- `name`: Required, 2-255 characters
- `email`: Required, valid email format, unique
- `password`: Required, minimum 8 characters, must contain uppercase, lowercase, and number
- `role`: Optional, defaults to "user", valid values: "user", "admin"

**Error Responses:**

- `400` - Validation errors
- `409` - Email already exists

### 2. User Login

**POST** `/auth/login`

Authenticates user and returns JWT token.

**Request Body:**

```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**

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

**Error Responses:**

- `400` - Validation errors
- `401` - Invalid credentials

---

## Device Management Endpoints

### 1. Register New Device

**POST** `/devices`

Registers a new smart device for the authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "name": "Living Room Light",
  "type": "light",
  "status": "active"
}
```

**Response (201):**

```json
{
  "success": true,
  "device": {
    "id": 1,
    "name": "Living Room Light",
    "type": "light",
    "status": "active",
    "last_active_at": null,
    "owner_id": 1
  }
}
```

**Validation Rules:**

- `name`: Required, 2-255 characters
- `type`: Required, 2-100 characters
- `status`: Optional, defaults to "active", valid values: "active", "inactive", "maintenance"

### 2. List Devices

**GET** `/devices`

Retrieves a list of devices owned by the authenticated user.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**

- `type` (optional): Filter by device type
- `status` (optional): Filter by device status
- `limit` (optional): Number of results per page (default: 10, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Example Request:**

```
GET /devices?type=light&status=active&limit=5&offset=0
```

**Response (200):**

```json
{
  "success": true,
  "devices": [
    {
      "id": 1,
      "name": "Living Room Light",
      "type": "light",
      "status": "active",
      "last_active_at": "2025-01-17T10:30:00Z",
      "owner_id": 1,
      "created_at": "2025-01-17T09:00:00Z"
    }
  ],
  "pagination": {
    "limit": 5,
    "offset": 0,
    "total": 1
  }
}
```

### 3. Update Device

**PATCH** `/devices/:id`

Updates an existing device. Only the owner can update their devices.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "name": "Updated Light Name",
  "status": "maintenance"
}
```

**Response (200):**

```json
{
  "success": true,
  "device": {
    "id": 1,
    "name": "Updated Light Name",
    "type": "light",
    "status": "maintenance",
    "last_active_at": "2025-01-17T10:30:00Z",
    "owner_id": 1,
    "updated_at": "2025-01-17T11:00:00Z"
  }
}
```

**Error Responses:**

- `404` - Device not found
- `400` - No fields to update

### 4. Delete Device

**DELETE** `/devices/:id`

Removes a device and all associated logs.

**Headers:** `Authorization: Bearer <token>`

**Response (200):**

```json
{
  "success": true,
  "message": "Device deleted successfully"
}
```

**Error Responses:**

- `404` - Device not found

### 5. Device Heartbeat

**POST** `/devices/:id/heartbeat`

Updates device heartbeat and status. Used for device monitoring.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "status": "active"
}
```

**Response (200):**

```json
{
  "success": true,
  "message": "Device heartbeat recorded",
  "last_active_at": "2025-01-17T11:00:00Z"
}
```

---

## Analytics Endpoints

### 1. Create Log Entry

**POST** `/devices/:id/logs`

Creates a log entry for a device (e.g., usage data, events).

**Headers:** `Authorization: Bearer <token>`

**Request Body:**

```json
{
  "event": "units_consumed",
  "value": 2.5,
  "metadata": {
    "source": "smart_meter",
    "unit": "kWh"
  }
}
```

**Response (201):**

```json
{
  "success": true,
  "log": {
    "id": 1,
    "event": "units_consumed",
    "value": 2.5,
    "metadata": {
      "source": "smart_meter",
      "unit": "kWh"
    },
    "timestamp": "2025-01-17T11:00:00Z"
  }
}
```

**Validation Rules:**

- `event`: Required, 2-255 characters
- `value`: Optional, numeric value
- `metadata`: Optional, JSON object

### 2. Get Device Logs

**GET** `/devices/:id/logs`

Retrieves log entries for a specific device.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**

- `limit` (optional): Number of results per page (default: 10, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Response (200):**

```json
{
  "success": true,
  "logs": [
    {
      "id": 1,
      "event": "units_consumed",
      "value": 2.5,
      "metadata": {
        "source": "smart_meter",
        "unit": "kWh"
      },
      "timestamp": "2025-01-17T11:00:00Z"
    }
  ],
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 1
  }
}
```

### 3. Get Usage Statistics

**GET** `/devices/:id/usage`

Retrieves aggregated usage statistics for a device.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**

- `range` (optional): Time range for aggregation (default: "24h")
  - Valid values: "1h", "6h", "12h", "24h", "7d", "30d"

**Example Request:**

```
GET /devices/1/usage?range=7d
```

**Response for Smart Meter (200):**

```json
{
  "success": true,
  "device_id": 1,
  "device_type": "meter",
  "time_range": "7d",
  "total_units_last_24h": 45.2,
  "log_count": 168
}
```

**Response for Other Devices (200):**

```json
{
  "success": true,
  "device_id": 2,
  "device_type": "light",
  "time_range": "7d",
  "total_events": 156,
  "unique_events": 3
}
```

---

## System Endpoints

### 1. Health Check

**GET** `/health`

Returns the health status of the application.

**Response (200):**

```json
{
  "success": true,
  "message": "Smart Device Management Platform is running",
  "timestamp": "2025-01-17T11:00:00Z"
}
```

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Limit:** 100 requests per minute per IP address
- **Headers:** Rate limit information is included in response headers
- **Response (429):**

```json
{
  "success": false,
  "message": "Too many requests from this IP, please try again later."
}
```

---

## Background Jobs

The platform runs automated background jobs:

1. **Device Auto-deactivation** (Hourly)

   - Automatically marks devices as inactive if no heartbeat received in 24 hours

2. **Log Cleanup** (Daily at 2 AM)

   - Removes logs older than 90 days

3. **Usage Reports** (Daily at 2 AM)
   - Generates daily usage statistics

---

## Testing

Use the provided Postman collection (`Smart_Device_Management_Platform.postman_collection.json`) to test all endpoints.

**Testing Flow:**

1. Create user account (`POST /auth/signup`)
2. Login to get JWT token (`POST /auth/login`)
3. Use token in Authorization header for protected endpoints
4. Test device management and analytics endpoints

---

## Support

For technical support or questions:

1. Check the README.md file
2. Review the test files for usage examples
3. Check application logs for detailed error information
