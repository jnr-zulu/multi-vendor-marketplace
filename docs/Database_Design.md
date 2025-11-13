# Database Design Documentation

## Overview

This document outlines the database schema design for the Multi-Vendor Marketplace platform. The application uses MongoDB as the primary database, leveraging its flexible document-based structure to handle complex relationships and nested data.

---

## Database Architecture

### Technology Stack
- **Database:** MongoDB 6.0+
- **ODM:** Mongoose 7.x
- **Indexing:** Compound indexes for optimized queries
- **Replication:** Replica set for high availability
- **Sharding:** Horizontal scaling for large datasets

### Design Principles
1. **Denormalization:** Strategic denormalization for read-heavy operations
2. **Embedding vs Referencing:** Embed one-to-few relationships, reference one-to-many
3. **Atomic Operations:** Utilize MongoDB's atomic operations for data consistency
4. **Indexing Strategy:** Indexes on frequently queried fields
5. **Schema Validation:** Mongoose schemas with built-in validation

---

## Collections

### 1. Users Collection

**Collection Name:** `users`

**Purpose:** Store user account information for all user types (customers, vendors, admins)

**Schema:**
```javascript
{
  _id: ObjectId,
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['customer', 'vendor', 'admin'],
    default: 'customer'
  },
  avatar: {
    type: String,
    default: null
  },
  phone: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'banned', 'pending'],
    default: 'active'
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  addresses: [{
    _id: ObjectId,
    type: {
      type: String,
      enum: ['shipping', 'billing', 'both'],
      default: 'shipping'
    },
    isDefault: {
      type: Boolean,
      default: false
    },
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  }],
  preferences: {
    notifications: {
      email: {
        orderUpdates: { type: Boolean, default: true },
        promotions: { type: Boolean, default: true },
        newProducts: { type: Boolean, default: false }
      },
      push: {
        orderUpdates: { type: Boolean, default: true },
        promotions: { type: Boolean, default: false }
      }
    },
    language: {
      type: String,
      default: 'en'
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ email: 1 } // unique
{ role: 1, status: 1 }
{ createdAt: -1 }
{ 'addresses.postalCode': 1 }
```

---

### 2. Vendors Collection

**Collection Name:** `vendors`

**Purpose:** Store vendor-specific business information

**Schema:**
```javascript
{
  _id: ObjectId,
  userId: {
    type: ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  businessName: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    maxlength: 2000
  },
  logo: String,
  banner: String,
  businessType: {
    type: String,
    enum: ['individual', 'company', 'partnership'],
    required: true
  },
  taxId: {
    type: String,
    required: true
  },
  businessAddress: {
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    postalCode: String,
    country: String
  },
  contactInfo: {
    email: String,
    phone: String,
    website: String
  },
  bankAccount: {
    accountHolderName: String,
    accountNumber: String,
    bankName: String,
    swiftCode: String,
    routingNumber: String
  },
  verification: {
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending'
    },
    documents: [{
      type: String,
      url: String,
      uploadedAt: Date
    }],
    verifiedAt: Date,
    verifiedBy: {
      type: ObjectId,
      ref: 'User'
    },
    rejectionReason: String
  },
  metrics: {
    totalSales: {
      type: Number,
      default: 0
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    responseRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    responseTime: {
      type: Number,
      default: 0
    }
  },
  settings: {
    shippingPolicies: String,
    returnPolicy: String,
    processingTime: {
      min: Number,
      max: Number,
      unit: {
        type: String,
        enum: ['hours', 'days'],
        default: 'days'
      }
    },
    vacationMode: {
      enabled: { type: Boolean, default: false },
      startDate: Date,
      endDate: Date,
      message: String
    }
  },
  commission: {
    rate: {
      type: Number,
      default: 10,
      min: 0,
      max: 100
    },
    type: {
      type: String,
      enum: ['percentage', 'fixed'],
      default: 'percentage'
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ userId: 1 } // unique
{ businessName: 1 } // unique
{ slug: 1 } // unique
{ 'verification.status': 1 }
{ status: 1 }
{ 'metrics.averageRating': -1 }
{ createdAt: -1 }
```

---

### 3. Categories Collection

**Collection Name:** `categories`

**Purpose:** Hierarchical product categorization

**Schema:**
```javascript
{
  _id: ObjectId,
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  description: String,
  image: String,
  icon: String,
  parent: {
    type: ObjectId,
    ref: 'Category',
    default: null
  },
  level: {
    type: Number,
    default: 0
  },
  path: [ObjectId],
  order: {
    type: Number,
    default: 0
  },
  featured: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  metadata: {
    productCount: {
      type: Number,
      default: 0
    }
  },
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String]
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ slug: 1 } // unique
{ parent: 1, order: 1 }
{ path: 1 }
{ featured: 1, status: 1 }
{ status: 1 }
```

---

### 4. Products Collection

**Collection Name:** `products`

**Purpose:** Store product information and inventory

**Schema:**
```javascript
{
  _id: ObjectId,
  vendor: {
    type: ObjectId,
    ref: 'Vendor',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 5000
  },
  shortDescription: {
    type: String,
    maxlength: 200
  },
  category: {
    type: ObjectId,
    ref: 'Category',
    required: true
  },
  subCategories: [{
    type: ObjectId,
    ref: 'Category'
  }],
  images: [{
    url: {
      type: String,
      required: true
    },
    alt: String,
    order: {
      type: Number,
      default: 0
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  pricing: {
    basePrice: {
      type: Number,
      required: true,
      min: 0
    },
    salePrice: {
      type: Number,
      min: 0
    },
    costPrice: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  inventory: {
    sku: {
      type: String,
      required: true,
      unique: true
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    lowStockThreshold: {
      type: Number,
      default: 5
    },
    trackInventory: {
      type: Boolean,
      default: true
    },
    allowBackorder: {
      type: Boolean,
      default: false
    }
  },
  variants: [{
    name: String,
    sku: String,
    price: Number,
    stock: Number,
    attributes: [{
      name: String,
      value: String
    }],
    image: String
  }],
  specifications: [{
    name: String,
    value: String,
    order: Number
  }],
  dimensions: {
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ['kg', 'g', 'lb', 'oz'],
        default: 'kg'
      }
    },
    length: Number,
    width: Number,
    height: Number,
    unit: {
      type: String,
      enum: ['cm', 'm', 'in', 'ft'],
      default: 'cm'
    }
  },
  shipping: {
    freeShipping: {
      type: Boolean,
      default: false
    },
    shippingClass: String,
    processingTime: {
      min: Number,
      max: Number,
      unit: {
        type: String,
        enum: ['hours', 'days'],
        default: 'days'
      }
    }
  },
  tags: [String],
  features: [String],
  ratings: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    },
    distribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 }
    }
  },
  sales: {
    totalSold: {
      type: Number,
      default: 0
    },
    revenue: {
      type: Number,
      default: 0
    }
  },
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String]
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'inactive', 'out_of_stock'],
    default: 'draft'
  },
  featured: {
    type: Boolean,
    default: false
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'hidden'],
    default: 'public'
  },
  publishedAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ slug: 1 } // unique
{ 'inventory.sku': 1 } // unique
{ vendor: 1, status: 1 }
{ category: 1, status: 1 }
{ status: 1, featured: 1 }
{ 'pricing.basePrice': 1 }
{ 'ratings.average': -1 }
{ tags: 1 }
{ name: 'text', description: 'text', tags: 'text' } // text index for search
{ createdAt: -1 }
{ 'sales.totalSold': -1 }
```

---

### 5. Orders Collection

**Collection Name:** `orders`

**Purpose:** Store customer orders and transaction details

**Schema:**
```javascript
{
  _id: ObjectId,
  orderNumber: {
    type: String,
    required: true,
    unique: true
  },
  customer: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  items: [{
    product: {
      type: ObjectId,
      ref: 'Product',
      required: true
    },
    vendor: {
      type: ObjectId,
      ref: 'Vendor',
      required: true
    },
    name: String,
    sku: String,
    image: String,
    price: {
      type: Number,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    variant: {
      name: String,
      attributes: [{
        name: String,
        value: String
      }]
    },
    subtotal: {
      type: Number,
      required: true
    },
    tax: {
      type: Number,
      default: 0
    },
    discount: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
      default: 'pending'
    },
    fulfillment: {
      shippedAt: Date,
      deliveredAt: Date,
      trackingNumber: String,
      carrier: String,
      estimatedDelivery: Date
    }
  }],
  pricing: {
    subtotal: {
      type: Number,
      required: true
    },
    shipping: {
      type: Number,
      default: 0
    },
    tax: {
      type: Number,
      default: 0
    },
    discount: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      required: true
    }
  },
  coupon: {
    code: String,
    discountAmount: Number,
    discountType: {
      type: String,
      enum: ['percentage', 'fixed']
    }
  },
  shippingAddress: {
    fullName: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true
    },
    addressLine1: {
      type: String,
      required: true
    },
    addressLine2: String,
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    postalCode: {
      type: String,
      required: true
    },
    country: {
      type: String,
      required: true
    }
  },
  billingAddress: {
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
    sameAsShipping: {
      type: Boolean,
      default: true
    }
  },
  payment: {
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'cash_on_delivery'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paidAt: Date,
    refundedAt: Date,
    refundAmount: Number,
    refundReason: String
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
    default: 'pending'
  },
  statusHistory: [{
    status: String,
    note: String,
    changedBy: {
      type: ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  notes: [{
    author: {
      type: ObjectId,
      ref: 'User'
    },
    content: String,
    isCustomerVisible: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  cancellation: {
    cancelledAt: Date,
    cancelledBy: {
      type: ObjectId,
      ref: 'User'
    },
    reason: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ orderNumber: 1 } // unique
{ customer: 1, createdAt: -1 }
{ 'items.vendor': 1, status: 1 }
{ status: 1, createdAt: -1 }
{ 'payment.status': 1 }
{ createdAt: -1 }
{ 'items.product': 1 }
```

---

### 6. Carts Collection

**Collection Name:** `carts`

**Purpose:** Store shopping cart data for users

**Schema:**
```javascript
{
  _id: ObjectId,
  user: {
    type: ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [{
    product: {
      type: ObjectId,
      ref: 'Product',
      required: true
    },
    variant: {
      id: String,
      name: String,
      attributes: [{
        name: String,
        value: String
      }]
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  totals: {
    subtotal: {
      type: Number,
      default: 0
    },
    tax: {
      type: Number,
      default: 0
    },
    shipping: {
      type: Number,
      default: 0
    },
    discount: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      default: 0
    }
  },
  coupon: {
    code: String,
    discountAmount: Number,
    appliedAt: Date
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ user: 1 } // unique
{ expiresAt: 1 }, { expireAfterSeconds: 0 } // TTL index
{ 'items.product': 1 }
```

---

### 7. Reviews Collection

**Collection Name:** `reviews`

**Purpose:** Store product reviews and ratings

**Schema:**
```javascript
{
  _id: ObjectId,
  product: {
    type: ObjectId,
    ref: 'Product',
    required: true
  },
  user: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  order: {
    type: ObjectId,
    ref: 'Order',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  title: {
    type: String,
    maxlength: 100
  },
  comment: {
    type: String,
    required: true,
    maxlength: 1000
  },
  images: [{
    url: String,
    alt: String
  }],
  verified: {
    type: Boolean,
    default: false
  },
  helpful: {
    count: {
      type: Number,
      default: 0
    },
    users: [{
      type: ObjectId,
      ref: 'User'
    }]
  },
  vendor: {
    type: ObjectId,
    ref: 'Vendor',
    required: true
  },
  vendorResponse: {
    comment: String,
    respondedAt: Date,
    respondedBy: {
      type: ObjectId,
      ref: 'User'
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'
  },
  flagged: {
    isFlagged: {
      type: Boolean,
      default: false
    },
    reason: String,
    flaggedBy: {
      type: ObjectId,
      ref: 'User'
    },
    flaggedAt: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ product: 1, user: 1 }, { unique: true }
{ product: 1, status: 1, createdAt: -1 }
{ user: 1 }
{ vendor: 1 }
{ rating: -1 }
{ verified: 1, status: 1 }
```

---

### 8. Notifications Collection

**Collection Name:** `notifications`

**Purpose:** Store user notifications

**Schema:**
```javascript
{
  _id: ObjectId,
  recipient: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      'order_placed',
      'order_confirmed',
      'order_shipped',
      'order_delivered',
      'order_cancelled',
      'payment_received',
      'payment_failed',
      'review_received',
      'product_low_stock',
      'vendor_message',
      'system_announcement'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  link: String,
  read: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  expiresAt: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ recipient: 1, read: 1, createdAt: -1 }
{ recipient: 1, type: 1 }
{ expiresAt: 1 }, { expireAfterSeconds: 0 } // TTL index
{ createdAt: -1 }
```

---

### 9. Messages Collection

**Collection Name:** `messages`

**Purpose:** Store messages between users and vendors

**Schema:**
```javascript
{
  _id: ObjectId,
  conversation: {
    type: ObjectId,
    ref: 'Conversation',
    required: true
  },
  sender: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  recipient: {
    type: ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  attachments: [{
    url: String,
    type: {
      type: String,
      enum: ['image', 'document', 'other']
    },
    name: String,
    size: Number
  }],
  read: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  deleted: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ conversation: 1, createdAt: -1 }
{ sender: 1, recipient: 1 }
{ read: 1 }
```

---

### 10. Conversations Collection

**Collection Name:** `conversations`

**Purpose:** Store conversation threads between users

**Schema:**
```javascript
{
  _id: ObjectId,
  participants: [{
    user: {
      type: ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['customer', 'vendor']
    }
  }],
  product: {
    type: ObjectId,
    ref: 'Product'
  },
  order: {
    type: ObjectId,
    ref: 'Order'
  },
  lastMessage: {
    content: String,
    sender: {
      type: ObjectId,
      ref: 'User'
    },
    sentAt: Date
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: {}
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'closed'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ 'participants.user': 1, status: 1, updatedAt: -1 }
{ status: 1, updatedAt: -1 }
```

---

### 11. Coupons Collection

**Collection Name:** `coupons`

**Purpose:** Store discount coupons and promotional codes

**Schema:**
```javascript
{
  _id: ObjectId,
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  description: String,
  type: {
    type: String,
    enum: ['percentage', 'fixed', 'free_shipping'],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  minimumPurchase: {
    type: Number,
    default: 0
  },
  maximumDiscount: Number,
  usageLimit: {
    total: Number,
    perUser: {
      type: Number,
      default: 1
    }
  },
  usageCount: {
    type: Number,
    default: 0
  },
  applicableTo: {
    type: {
      type: String,
      enum: ['all', 'categories', 'products', 'vendors'],
      default: 'all'
    },
    categories: [{
      type: ObjectId,
      ref: 'Category'
    }],
    products: [{
      type: ObjectId,
      ref: 'Product'
    }],
    vendors: [{
      type: ObjectId,
      ref: 'Vendor'
    }]
  },
  eligibleUsers: {
    type: {
      type: String,
      enum: ['all', 'new', 'existing', 'specific'],
      default: 'all'
    },
    users: [{
      type: ObjectId,
      ref: 'User'
    }]
  },
  validFrom: {
    type: Date,
    required: true
  },
  validUntil: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired'],
    default: 'active'
  },
  createdBy: {
    type: ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ code: 1 } // unique
{ status: 1, validFrom: 1, validUntil: 1 }
{ 'applicableTo.categories': 1 }
{ 'applicableTo.products': 1 }
{ validUntil: 1 }
```

---

### 12. Wishlists Collection

**Collection Name:** `wishlists`

**Purpose:** Store user wishlists

**Schema:**
```javascript
{
  _id: ObjectId,
  user: {
    type: ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [{
    product: {
      type: ObjectId,
      ref: 'Product',
      required: true
    },
    addedAt: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ user: 1 } // unique
{ 'items.product': 1 }
```

---

### 13. Activity Logs Collection

**Collection Name:** `activitylogs`

**Purpose:** Track user and system activities for audit purposes

**Schema:**
```javascript
{
  _id: ObjectId,
  user: {
    type: ObjectId,
    ref: 'User'
  },
  action: {
    type: String,
    required: true
  },
  resource: {
    type: String,
    enum: ['user', 'product', 'order', 'vendor', 'category', 'review', 'coupon'],
    required: true
  },
  resourceId: {
    type: ObjectId,
    required: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: String,
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}
```

**Indexes:**
```javascript
{ user: 1, timestamp: -1 }
{ resource: 1, resourceId: 1, timestamp: -1 }
{ timestamp: -1 }
{ timestamp: 1 }, { expireAfterSeconds: 7776000 } // 90 days TTL
```

---

## Relationships

### One-to-One
- User → Vendor
- User → Cart
- User → Wishlist

### One-to-Many
- Vendor → Products
- Category → Products
- Product → Reviews
- User → Orders
- User → Reviews
- User → Notifications
- Conversation → Messages

### Many-to-Many
- Users ↔ Conversations (via participants array)
- Products ↔ Categories (via category and subCategories)
- Coupons ↔ Products/Categories/Vendors (via applicableTo)

---

## Data Integrity and Validation

### Mongoose Schema Validation
- Required fields validation
- Data type validation
- Min/max value constraints
- String length constraints
- Enum value validation
- Custom validators for complex rules

### Business Logic Validation
- Email uniqueness and format
- Password strength requirements
- SKU uniqueness
- Order total calculations
- Stock availability checks
- Coupon validity and eligibility

### Referential Integrity
- Cascade deletions where appropriate
- Soft deletes for critical data
- Foreign key validations via Mongoose refs
- Pre/post hooks for maintaining data consistency

---

## Performance Optimization

### Indexing Strategy
1. **Single Field Indexes:** Frequently queried fields
2. **Compound Indexes:** Multi-field query optimization
3. **Text Indexes:** Full-text search on products
4. **Geospatial Indexes:** Location-based queries (future)
5. **TTL Indexes:** Automatic document expiration

### Query Optimization
- Use projection to limit returned fields
- Implement pagination for large result sets
- Use aggregation pipelines for complex queries
- Cache frequently accessed data (Redis)
- Use lean queries for read-only operations

### Denormalization Strategies
- Embed vendor info in products for faster reads
- Store aggregated ratings in products
- Cache calculated totals in orders
- Duplicate frequently accessed user data

---

## Backup and Recovery

### Backup Strategy
- **Frequency:** Daily automated backups
- **Retention:** 30 days for daily, 1 year for monthly
- **Method:** MongoDB dump with compression
- **Storage:** AWS S3 or similar cloud storage
- **Testing:** Monthly restore tests

### Point-in-Time Recovery
- Enable MongoDB oplog
- Replica set configuration
- Continuous backup with MongoDB Atlas (if used)

---

## Security Considerations

### Data Encryption
- Passwords hashed with bcrypt (salt rounds: 12)
- Sensitive data encrypted at rest
- TLS/SSL for data in transit
- Environment variables for sensitive config

### Access Control
- Role-based access control (RBAC)
- MongoDB authentication enabled
- Principle of least privilege
- Regular access audits

### Data Privacy
- GDPR compliance considerations
- User data anonymization options
- Right to deletion implementation
- Data export functionality

---

## Scaling Considerations

### Horizontal Scaling
- **Sharding:** Shard by vendor ID or customer ID
- **Shard Key Selection:** High cardinality, even distribution
- **Zones:** Geographic-based sharding for compliance

### Vertical Scaling
- Increase server resources as needed
- Monitor memory and CPU usage
- Optimize slow queries

### Read Scaling
- Replica sets for read distribution
- Read preference configuration
- Separate analytics database

---

## Migration Strategy

### Schema Versioning
- Version field in documents
- Backward compatibility support
- Gradual migration approach
- Rollback procedures

### Data Migration
- Scripts for schema updates
- Batch processing for large datasets
- Testing in staging environment
- Monitoring during migration

---

## Monitoring and Maintenance

### Database Monitoring
- Query performance tracking
- Slow query logging
- Index usage analysis
- Connection pool monitoring
- Disk space utilization

### Regular Maintenance
- Index optimization
- Collection statistics updates
- Orphaned document cleanup
- Archive old data

---

## Development Guidelines

### Naming Conventions
- Collections: lowercase, plural
- Fields: camelCase
- Constants: UPPER_SNAKE_CASE
- Boolean fields: is/has prefix

### Documentation
- Schema comments for complex fields
- Migration scripts documentation
- API endpoint documentation
- Data model diagrams

### Testing
- Unit tests for models
- Integration tests for queries
- Performance tests for critical paths
- Data validation tests

---

## Future Enhancements

### Planned Features
1. **Product Recommendations:** ML-based recommendation engine
2. **Advanced Analytics:** Time-series data for trends
3. **Multi-Currency Support:** Currency conversion and pricing
4. **Geolocation:** Location-based product filtering
5. **Subscription Products:** Recurring order support
6. **Advanced Search:** Elasticsearch integration
7. **Multi-Language:** i18n support in database

### Schema Evolution
- Plan for backward compatibility
- Version control for schemas
- Migration strategy for breaking changes

---

## Appendix

### Sample Queries

#### Get Products by Category with Vendor Info
```javascript
db.products.aggregate([
  {
    $match: {
      category: ObjectId("category_id"),
      status: "active"
    }
  },
  {
    $lookup: {
      from: "vendors",
      localField: "vendor",
      foreignField: "_id",
      as: "vendorInfo"
    }
  },
  {
    $unwind: "$vendorInfo"
  },
  {
    $project: {
      name: 1,
      "pricing.basePrice": 1,
      "ratings.average": 1,
      "vendorInfo.businessName": 1
    }
  },
  {
    $sort: { "ratings.average": -1 }
  }
])
```

#### Get User Orders with Items
```javascript
db.orders.aggregate([
  {
    $match: {
      customer: ObjectId("user_id")
    }
  },
  {
    $lookup: {
      from: "products",
      localField: "items.product",
      foreignField: "_id",
      as: "productDetails"
    }
  },
  {
    $sort: { createdAt: -1 }
  },
  {
    $limit: 10
  }
])
```

#### Calculate Vendor Revenue
```javascript
db.orders.aggregate([
  {
    $match: {
      "items.vendor": ObjectId("vendor_id"),
      status: "delivered",
      "payment.status": "completed"
    }
  },
  {
    $unwind: "$items"
  },
  {
    $match: {
      "items.vendor": ObjectId("vendor_id")
    }
  },
  {
    $group: {
      _id: null,
      totalRevenue: { $sum: "$items.total" },
      totalOrders: { $sum: 1 }
    }
  }
])
```

---

## Contact

For database design questions or suggestions, contact the development team.

**Last Updated:** November 7, 2025
**Version:** 1.0.0