# BharatContent AI - API Documentation

## Overview

The BharatContent AI platform provides a comprehensive REST API for content intelligence operations. All API endpoints are accessible through a centralized API Gateway that handles authentication, rate limiting, and request routing.

**Base URL:** `http://localhost:3000/api/v1`

**API Version:** v1

## Authentication

### Overview

The API uses Bearer token authentication with multi-factor authentication (MFA) support. All protected endpoints require a valid session token in the Authorization header.

### Authentication Flow

1. **Register** → Create a new user account
2. **Login** → Authenticate with username/password
3. **MFA Setup** (Optional) → Enable two-factor authentication
4. **MFA Verify** → Complete MFA challenge if enabled
5. **Access Protected Endpoints** → Use session token

### Register User

**Endpoint:** `POST /api/v1/auth/register`

**Access:** Public

**Request Body:**
```json
{
  "username": "string (min 3 characters)",
  "email": "string (valid email)",
  "password": "string (min 8 characters)"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "username": "string",
    "email": "string",
    "createdAt": "ISO 8601 timestamp"
  }
}
```

### Login

**Endpoint:** `POST /api/v1/auth/login`

**Access:** Public

**Rate Limit:** 10 requests per minute

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response (No MFA):**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "sessionToken": "string",
    "requiresMFA": false
  }
}
```

**Response (MFA Required):**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "sessionToken": "pending_token",
    "requiresMFA": true
  }
}
```

### Setup MFA

**Endpoint:** `POST /api/v1/auth/mfa/setup`

**Access:** Private (requires authentication)

**Headers:**
```
Authorization: Bearer <session_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "secret": "base32_secret",
    "qrCodeUrl": "otpauth://...",
    "backupCodes": ["CODE1", "CODE2", ...]
  }
}
```

### Verify MFA

**Endpoint:** `POST /api/v1/auth/mfa/verify`

**Access:** Public

**Request Body:**
```json
{
  "pendingToken": "string",
  "code": "string (6 digits or backup code)"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sessionToken": "string"
  }
}
```

### Get Current User

**Endpoint:** `GET /api/v1/auth/me`

**Access:** Private

**Headers:**
```
Authorization: Bearer <session_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "username": "string",
    "email": "string",
    "mfaEnabled": boolean,
    "createdAt": "ISO 8601 timestamp",
    "lastLogin": "ISO 8601 timestamp"
  }
}
```

## Rate Limiting

The API implements rate limiting to ensure fair usage and system stability.

### Rate Limit Tiers

- **Default:** 100 requests per minute
- **Strict (Heavy Operations):** 10 requests per minute

### Rate Limit Headers

All responses include rate limit information:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1234567890000
```

### Rate Limit Response

When rate limit is exceeded:

```json
{
  "success": false,
  "error": "Too many requests",
  "retryAfter": 30
}
```

**Status Code:** 429 Too Many Requests

## Content Ingestion

### Upload Content

**Endpoint:** `POST /api/v1/content/upload`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Headers:**
```
Authorization: Bearer <session_token>
Content-Type: multipart/form-data
```

**Request Body:**
```
file: File (text, audio, or video)
metadata: JSON string with content details
```

**Response:**
```json
{
  "success": true,
  "data": {
    "contentId": "uuid",
    "status": "processing",
    "uploadedAt": "ISO 8601 timestamp"
  }
}
```

### Get Content

**Endpoint:** `GET /api/v1/content/:id`

**Access:** Private

**Response:**
```json
{
  "success": true,
  "data": {
    "contentId": "uuid",
    "status": "completed",
    "metadata": {},
    "createdAt": "ISO 8601 timestamp"
  }
}
```

## Language Detection

### Detect Language

**Endpoint:** `POST /api/v1/language/detect`

**Access:** Private

**Request Body:**
```json
{
  "text": "string"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "language": "en",
    "confidence": 0.95,
    "alternatives": [
      { "language": "es", "confidence": 0.03 }
    ]
  }
}
```

### Batch Language Detection

**Endpoint:** `POST /api/v1/language/batch`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Request Body:**
```json
{
  "texts": ["string1", "string2", ...]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      { "text": "string1", "language": "en", "confidence": 0.95 },
      { "text": "string2", "language": "es", "confidence": 0.92 }
    ]
  }
}
```

## Semantic Analysis

### Analyze Content

**Endpoint:** `POST /api/v1/semantic/analyze`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Request Body:**
```json
{
  "contentId": "uuid",
  "options": {
    "extractEntities": true,
    "analyzeSentiment": true,
    "generateEmbeddings": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "analysisId": "uuid",
    "semanticUnits": [...],
    "entities": [...],
    "sentiment": {...},
    "embeddings": [...]
  }
}
```

## Content Genome

### Build Genome

**Endpoint:** `POST /api/v1/genome/build`

**Access:** Private

**Request Body:**
```json
{
  "contentId": "uuid",
  "semanticAnalysisId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "genomeId": "uuid",
    "status": "completed",
    "createdAt": "ISO 8601 timestamp"
  }
}
```

### Get Genome

**Endpoint:** `GET /api/v1/genome/:id`

**Access:** Private

**Response:**
```json
{
  "success": true,
  "data": {
    "genomeId": "uuid",
    "semanticUnits": [...],
    "relationships": [...],
    "metadata": {}
  }
}
```

### Query Genome

**Endpoint:** `POST /api/v1/genome/query`

**Access:** Private

**Request Body:**
```json
{
  "query": {
    "type": "similarity",
    "genomeId": "uuid",
    "threshold": 0.8
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      { "genomeId": "uuid", "similarity": 0.92 }
    ]
  }
}
```

## Personalization

### Personalize Content

**Endpoint:** `POST /api/v1/personalization/personalize`

**Access:** Private

**Request Body:**
```json
{
  "genomeId": "uuid",
  "profile": {
    "demographics": "general",
    "educationLevel": "professional",
    "platform": "linkedin",
    "complexityLevel": "moderate"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "personalizedContentId": "uuid",
    "adaptedUnits": [...],
    "personalizationScore": 0.89
  }
}
```

## Format Transformation

### Transform Content

**Endpoint:** `POST /api/v1/transformation/transform`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Request Body:**
```json
{
  "contentId": "uuid",
  "targetFormat": "audio",
  "options": {
    "voice": "natural",
    "speed": 1.0
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "transformedContentId": "uuid",
    "format": "audio",
    "url": "string",
    "duration": 300
  }
}
```

## Accessibility

### Enhance Accessibility

**Endpoint:** `POST /api/v1/accessibility/enhance`

**Access:** Private

**Request Body:**
```json
{
  "contentId": "uuid",
  "options": {
    "generateAudioDescriptions": true,
    "addTextAlternatives": true,
    "optimizeForLowBandwidth": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessibleContentId": "uuid",
    "features": [...],
    "complianceReport": {...}
  }
}
```

## Preview & Validation

### Preview Content

**Endpoint:** `GET /api/v1/preview/:id`

**Access:** Private

**Query Parameters:**
- `format`: string (optional) - Specific format to preview

**Response:**
```json
{
  "success": true,
  "data": {
    "contentId": "uuid",
    "preview": "string or object",
    "semanticMetrics": {...},
    "personalizationScores": {...}
  }
}
```

### Validate Content

**Endpoint:** `POST /api/v1/validation/validate`

**Access:** Private

**Request Body:**
```json
{
  "contentId": "uuid",
  "validationType": "quality"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "score": 0.92,
    "issues": [],
    "recommendations": []
  }
}
```

## Distribution

### Distribute Content

**Endpoint:** `POST /api/v1/distribution/distribute`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Request Body:**
```json
{
  "contentId": "uuid",
  "platforms": ["linkedin", "twitter", "medium"],
  "schedule": {
    "publishAt": "ISO 8601 timestamp"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "distributionId": "uuid",
    "status": "scheduled",
    "platforms": [
      { "platform": "linkedin", "status": "pending" }
    ]
  }
}
```

## Request Orchestration

### Process Content Pipeline

**Endpoint:** `POST /api/v1/orchestrator/process`

**Access:** Private

**Rate Limit:** Strict (10/min)

**Request Body:**
```json
{
  "contentId": "uuid",
  "workflow": {
    "steps": ["language-detection", "semantic-analysis", "genome-build", "personalization"],
    "options": {}
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "processingId": "uuid",
    "status": "in-progress",
    "estimatedCompletion": "ISO 8601 timestamp"
  }
}
```

## Gateway Management

### Get Gateway Metrics

**Endpoint:** `GET /api/v1/gateway/metrics`

**Access:** Private

**Response:**
```json
{
  "success": true,
  "data": {
    "totalRequests": 1000,
    "successfulRequests": 950,
    "failedRequests": 30,
    "rateLimitedRequests": 20,
    "unauthorizedRequests": 10,
    "averageResponseTime": 150.5,
    "requestsByEndpoint": {},
    "requestsByUser": {}
  }
}
```

### Get Gateway Health

**Endpoint:** `GET /api/v1/gateway/health`

**Access:** Public

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "metrics": {
      "totalRequests": 1000,
      "successRate": "95.00%",
      "rateLimitRate": "2.00%",
      "unauthorizedRate": "1.00%",
      "averageResponseTime": "150.50ms"
    },
    "timestamp": "ISO 8601 timestamp"
  }
}
```

## Error Responses

### Standard Error Format

```json
{
  "success": false,
  "error": "Error message",
  "details": "Optional detailed error information"
}
```

### HTTP Status Codes

- **200 OK** - Request successful
- **201 Created** - Resource created successfully
- **400 Bad Request** - Invalid request parameters
- **401 Unauthorized** - Authentication required or failed
- **403 Forbidden** - Account locked or insufficient permissions
- **404 Not Found** - Resource not found
- **429 Too Many Requests** - Rate limit exceeded
- **500 Internal Server Error** - Server error

## Best Practices

### Authentication
- Store session tokens securely
- Implement token refresh mechanism
- Enable MFA for enhanced security
- Handle MFA flow gracefully

### Rate Limiting
- Monitor rate limit headers
- Implement exponential backoff for retries
- Cache responses when appropriate
- Use batch endpoints for multiple operations

### Error Handling
- Always check `success` field in responses
- Handle all HTTP status codes appropriately
- Log errors for debugging
- Provide user-friendly error messages

### Performance
- Use appropriate endpoints for operations
- Leverage caching mechanisms
- Monitor response times
- Optimize payload sizes

## Support

For API support and questions:
- Email: api-support@bharatcontent.ai
- Documentation: https://docs.bharatcontent.ai
- Status Page: https://status.bharatcontent.ai
