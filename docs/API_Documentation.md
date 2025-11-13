# Multi-Vendor Marketplace API Documentation

## Table of Contents
1. [Introduction](#introduction)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Rate Limiting](#rate-limiting)
5. [API Endpoints](#api-endpoints)
   - [Authentication Endpoints](#authentication-endpoints)
   - [User Endpoints](#user-endpoints)
   - [Product Endpoints](#product-endpoints)
   - [Category Endpoints](#category-endpoints)
   - [Vendor Endpoints](#vendor-endpoints)
   - [Order Endpoints](#order-endpoints)
   - [Cart Endpoints](#cart-endpoints)
   - [Review Endpoints](#review-endpoints)
   - [Payment Endpoints](#payment-endpoints)
   - [Notification Endpoints](#notification-endpoints)
   - [Analytics Endpoints](#analytics-endpoints)
   - [Admin Endpoints](#admin-endpoints)

---

## Introduction

Welcome to the Multi-Vendor Marketplace API documentation. This RESTful API provides comprehensive endpoints for managing a multi-vendor e-commerce platform.

**Base URL:** `http://localhost:5000/api`

**API Version:** v1

**Response Format:** JSON

---

## Authentication

The API uses JWT (JSON Web Token) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer {your_jwt_token}
```

### Token Expiration
- Access Token: 15 minutes
- Refresh Token: 7 days

---

## Error Handling

All errors follow this structure:

```json
{
  "success": false,
  "message": "Error message",
  "error": "Detailed error description",
  "statusCode": 400
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

---

## Rate Limiting

- General API endpoints: 100 requests per 15 minutes per IP
- Authentication endpoints: 5 requests per 15 minutes per IP

---

## API Endpoints

### Authentication Endpoints

#### Register User
```
POST /api/auth/register
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "customer"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "customer"
    },
    "token": "jwt_token"
  }
}
```

#### Login
```
POST /api/auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "customer"
    },
    "token": "jwt_token"
  }
}
```

#### Logout
```
POST /api/auth/logout
```

**Headers:** `Authorization: Bearer {token}`

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

#### Refresh Token
```
POST /api/auth/refresh-token
```

**Request Body:**
```json
{
  "refreshToken": "refresh_token"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token"
  }
}
```

#### Forgot Password
```
POST /api/auth/forgot-password
```

**Request Body:**
```json
{
  "email": "john@example.com"
}
```

#### Reset Password
```
POST /api/auth/reset-password/:token
```

**Request Body:**
```json
{
  "password": "NewSecurePass123!"
}
```

---

### User Endpoints

#### Get Current User Profile
```
GET /api/users/me
```

**Headers:** `Authorization: Bearer {token}`

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "customer",
      "avatar": "avatar_url",
      "phone": "+1234567890",
      "address": {
        "street": "123 Main St",
        "city": "New York",
        "state": "NY",
        "zipCode": "10001",
        "country": "USA"
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

#### Update User Profile
```
PUT /api/users/me
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "name": "John Updated",
  "phone": "+1234567890",
  "address": {
    "street": "456 Oak Ave",
    "city": "Boston",
    "state": "MA",
    "zipCode": "02101",
    "country": "USA"
  }
}
```

#### Update Password
```
PUT /api/users/me/password
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "currentPassword": "OldPass123!",
  "newPassword": "NewSecurePass123!"
}
```

#### Upload Avatar
```
POST /api/users/me/avatar
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:** `multipart/form-data` with `avatar` field

---

### Product Endpoints

#### Get All Products
```
GET /api/products
```

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `category` - Filter by category ID
- `vendor` - Filter by vendor ID
- `minPrice` - Minimum price
- `maxPrice` - Maximum price
- `sort` - Sort by (price, rating, createdAt)
- `order` - Sort order (asc, desc)
- `search` - Search term

**Response:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "product_id",
        "name": "Product Name",
        "description": "Product description",
        "price": 99.99,
        "discountPrice": 79.99,
        "images": ["image_url_1", "image_url_2"],
        "category": {
          "id": "category_id",
          "name": "Category Name"
        },
        "vendor": {
          "id": "vendor_id",
          "name": "Vendor Name"
        },
        "stock": 50,
        "rating": 4.5,
        "reviewCount": 23,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 100,
      "itemsPerPage": 20
    }
  }
}
```

#### Get Single Product
```
GET /api/products/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "product": {
      "id": "product_id",
      "name": "Product Name",
      "description": "Detailed product description",
      "price": 99.99,
      "discountPrice": 79.99,
      "images": ["image_url_1", "image_url_2"],
      "category": {
        "id": "category_id",
        "name": "Category Name"
      },
      "vendor": {
        "id": "vendor_id",
        "name": "Vendor Name",
        "rating": 4.7
      },
      "stock": 50,
      "rating": 4.5,
      "reviewCount": 23,
      "specifications": {
        "weight": "1kg",
        "dimensions": "10x10x10cm"
      },
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-15T00:00:00.000Z"
    }
  }
}
```

#### Create Product (Vendor Only)
```
POST /api/products
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "name": "New Product",
  "description": "Product description",
  "price": 99.99,
  "discountPrice": 79.99,
  "categoryId": "category_id",
  "stock": 100,
  "specifications": {
    "weight": "1kg",
    "dimensions": "10x10x10cm"
  }
}
```

#### Update Product (Vendor Only)
```
PUT /api/products/:id
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:** Same as Create Product

#### Delete Product (Vendor Only)
```
DELETE /api/products/:id
```

**Headers:** `Authorization: Bearer {token}`

#### Upload Product Images
```
POST /api/products/:id/images
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:** `multipart/form-data` with `images` field (multiple files)

---

### Category Endpoints

#### Get All Categories
```
GET /api/categories
```

**Response:**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "category_id",
        "name": "Electronics",
        "slug": "electronics",
        "description": "Electronic products",
        "icon": "icon_url",
        "productCount": 234,
        "subcategories": [
          {
            "id": "subcategory_id",
            "name": "Smartphones",
            "productCount": 45
          }
        ]
      }
    ]
  }
}
```

#### Get Single Category
```
GET /api/categories/:id
```

#### Create Category (Admin Only)
```
POST /api/categories
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "name": "New Category",
  "description": "Category description",
  "parentId": "parent_category_id"
}
```

---

### Vendor Endpoints

#### Get All Vendors
```
GET /api/vendors
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `rating` - Minimum rating
- `sort` - Sort by (rating, products)

**Response:**
```json
{
  "success": true,
  "data": {
    "vendors": [
      {
        "id": "vendor_id",
        "name": "Vendor Name",
        "description": "Vendor description",
        "logo": "logo_url",
        "rating": 4.7,
        "reviewCount": 156,
        "productCount": 45,
        "totalSales": 1234,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

#### Get Single Vendor
```
GET /api/vendors/:id
```

#### Register as Vendor
```
POST /api/vendors/register
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "businessName": "My Business",
  "description": "Business description",
  "address": {
    "street": "123 Business St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  },
  "taxId": "123456789",
  "bankAccount": {
    "accountNumber": "1234567890",
    "routingNumber": "123456789",
    "accountName": "My Business"
  }
}
```

#### Update Vendor Profile
```
PUT /api/vendors/me
```

**Headers:** `Authorization: Bearer {token}`

---

### Order Endpoints

#### Get All Orders (User's Orders)
```
GET /api/orders
```

**Headers:** `Authorization: Bearer {token}`

**Query Parameters:**
- `status` - Filter by status (pending, processing, shipped, delivered, cancelled)
- `page` - Page number
- `limit` - Items per page

**Response:**
```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": "order_id",
        "orderNumber": "ORD-2024-001",
        "status": "processing",
        "items": [
          {
            "product": {
              "id": "product_id",
              "name": "Product Name",
              "image": "image_url"
            },
            "quantity": 2,
            "price": 99.99,
            "subtotal": 199.98
          }
        ],
        "subtotal": 199.98,
        "tax": 19.99,
        "shipping": 10.00,
        "total": 229.97,
        "shippingAddress": {
          "street": "123 Main St",
          "city": "New York",
          "state": "NY",
          "zipCode": "10001",
          "country": "USA"
        },
        "paymentMethod": "credit_card",
        "trackingNumber": "TRACK123456",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

#### Get Single Order
```
GET /api/orders/:id
```

**Headers:** `Authorization: Bearer {token}`

#### Create Order
```
POST /api/orders
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "items": [
    {
      "productId": "product_id",
      "quantity": 2
    }
  ],
  "shippingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  },
  "paymentMethod": "credit_card"
}
```

#### Cancel Order
```
POST /api/orders/:id/cancel
```

**Headers:** `Authorization: Bearer {token}`

#### Update Order Status (Vendor/Admin Only)
```
PUT /api/orders/:id/status
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "status": "shipped",
  "trackingNumber": "TRACK123456"
}
```

---

### Cart Endpoints

#### Get Cart
```
GET /api/cart
```

**Headers:** `Authorization: Bearer {token}`

**Response:**
```json
{
  "success": true,
  "data": {
    "cart": {
      "items": [
        {
          "product": {
            "id": "product_id",
            "name": "Product Name",
            "price": 99.99,
            "image": "image_url",
            "stock": 50
          },
          "quantity": 2,
          "subtotal": 199.98
        }
      ],
      "subtotal": 199.98,
      "tax": 19.99,
      "total": 219.97,
      "itemCount": 2
    }
  }
}
```

#### Add to Cart
```
POST /api/cart/items
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "productId": "product_id",
  "quantity": 2
}
```

#### Update Cart Item
```
PUT /api/cart/items/:productId
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "quantity": 3
}
```

#### Remove from Cart
```
DELETE /api/cart/items/:productId
```

**Headers:** `Authorization: Bearer {token}`

#### Clear Cart
```
DELETE /api/cart
```

**Headers:** `Authorization: Bearer {token}`

---

### Review Endpoints

#### Get Product Reviews
```
GET /api/reviews/product/:productId
```

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `rating` - Filter by rating

**Response:**
```json
{
  "success": true,
  "data": {
    "reviews": [
      {
        "id": "review_id",
        "user": {
          "id": "user_id",
          "name": "John Doe",
          "avatar": "avatar_url"
        },
        "rating": 5,
        "comment": "Excellent product!",
        "images": ["image_url_1"],
        "verified": true,
        "helpful": 12,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "averageRating": 4.5,
    "totalReviews": 23
  }
}
```

#### Create Review
```
POST /api/reviews
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "productId": "product_id",
  "orderId": "order_id",
  "rating": 5,
  "comment": "Excellent product!",
  "images": ["image_url"]
}
```

#### Update Review
```
PUT /api/reviews/:id
```

**Headers:** `Authorization: Bearer {token}`

#### Delete Review
```
DELETE /api/reviews/:id
```

**Headers:** `Authorization: Bearer {token}`

#### Mark Review as Helpful
```
POST /api/reviews/:id/helpful
```

**Headers:** `Authorization: Bearer {token}`

---

### Payment Endpoints

#### Create Payment Intent
```
POST /api/payments/create-intent
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "orderId": "order_id",
  "amount": 229.97
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "clientSecret": "stripe_client_secret",
    "paymentIntentId": "payment_intent_id"
  }
}
```

#### Confirm Payment
```
POST /api/payments/confirm
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "paymentIntentId": "payment_intent_id",
  "orderId": "order_id"
}
```

#### Get Payment History
```
GET /api/payments/history
```

**Headers:** `Authorization: Bearer {token}`

---

### Notification Endpoints

#### Get Notifications
```
GET /api/notifications
```

**Headers:** `Authorization: Bearer {token}`

**Query Parameters:**
- `unread` - Filter unread notifications (true/false)
- `page` - Page number
- `limit` - Items per page

**Response:**
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "id": "notification_id",
        "type": "order_update",
        "title": "Order Shipped",
        "message": "Your order #ORD-2024-001 has been shipped",
        "read": false,
        "data": {
          "orderId": "order_id",
          "trackingNumber": "TRACK123456"
        },
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "unreadCount": 5
  }
}
```

#### Mark Notification as Read
```
PUT /api/notifications/:id/read
```

**Headers:** `Authorization: Bearer {token}`

#### Mark All as Read
```
PUT /api/notifications/read-all
```

**Headers:** `Authorization: Bearer {token}`

#### Delete Notification
```
DELETE /api/notifications/:id
```

**Headers:** `Authorization: Bearer {token}`

---

### Analytics Endpoints

#### Get Vendor Analytics (Vendor Only)
```
GET /api/analytics/vendor
```

**Headers:** `Authorization: Bearer {token}`

**Query Parameters:**
- `startDate` - Start date (YYYY-MM-DD)
- `endDate` - End date (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSales": 12345.67,
    "totalOrders": 234,
    "averageOrderValue": 52.76,
    "topProducts": [
      {
        "id": "product_id",
        "name": "Product Name",
        "sales": 1234.56,
        "units": 45
      }
    ],
    "salesByDate": [
      {
        "date": "2024-01-01",
        "sales": 456.78,
        "orders": 12
      }
    ],
    "revenueGrowth": 15.5
  }
}
```

#### Get Platform Analytics (Admin Only)
```
GET /api/analytics/platform
```

**Headers:** `Authorization: Bearer {token}`

---

### Admin Endpoints

#### Get All Users (Admin Only)
```
GET /api/admin/users
```

**Headers:** `Authorization: Bearer {token}`

**Query Parameters:**
- `role` - Filter by role
- `status` - Filter by status
- `page` - Page number
- `limit` - Items per page

#### Update User Status (Admin Only)
```
PUT /api/admin/users/:id/status
```

**Headers:** `Authorization: Bearer {token}`

**Request Body:**
```json
{
  "status": "active",
  "reason": "Reason for status change"
}
```

#### Get Platform Statistics (Admin Only)
```
GET /api/admin/statistics
```

**Headers:** `Authorization: Bearer {token}`

**Response:**
```json
{
  "success": true,
  "data": {
    "totalUsers": 1234,
    "totalVendors": 56,
    "totalProducts": 789,
    "totalOrders": 2345,
    "totalRevenue": 123456.78,
    "activeUsers": 987,
    "newUsersThisMonth": 45
  }
}
```

#### Manage Vendor Applications (Admin Only)
```
GET /api/admin/vendor-applications
PUT /api/admin/vendor-applications/:id/approve
PUT /api/admin/vendor-applications/:id/reject
```

---

## WebSocket Events

The API supports real-time updates via Socket.IO:

### Client Events
- `join` - Join user room
- `leave` - Leave user room

### Server Events
- `notification` - New notification received
- `order_update` - Order status updated
- `message` - New message received

### Connection
```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: 'your_jwt_token'
  }
});

socket.on('notification', (data) => {
  console.log('New notification:', data);
});
```

---

## File Upload Specifications

### Product Images
- Formats: JPG, PNG, WebP
- Max size: 5MB per image
- Max images: 10 per product
- Recommended dimensions: 1200x1200px

### Avatar
- Formats: JPG, PNG
- Max size: 2MB
- Recommended dimensions: 500x500px

---

## Pagination

All list endpoints support pagination with the following query parameters:

- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

Response includes pagination metadata:
```json
{
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 100,
    "itemsPerPage": 20,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## Sorting and Filtering

Most list endpoints support:

### Sorting
- `sort` - Field to sort by
- `order` - Sort order (asc/desc)

Example: `?sort=price&amp;order=asc`

### Filtering
Varies by endpoint, common filters:
- `category` - Category ID
- `vendor` - Vendor ID
- `status` - Status filter
- `minPrice` / `maxPrice` - Price range
- `rating` - Minimum rating
- `search` - Search term

---

## Contact

For API support or questions, contact: support@marketplace.com

**API Status:** [status.marketplace.com](https://status.marketplace.com)

---

## Changelog

### Version 1.0.0 (2024-01-01)
- Initial API release
- Basic authentication and authorization
- Product, order, and payment endpoints
- WebSocket support for real-time updates