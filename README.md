# Multi-Vendor Marketplace

A comprehensive, full-featured multi-vendor e-commerce marketplace platform built with Node.js, React, and SQL Server/MySQL. This platform enables multiple vendors to sell products, manage inventory, process orders, and track analytics while providing customers with a seamless shopping experience.

## 🚀 Features

### For Customers
- **User Registration & Authentication** - Secure signup/login with email verification
- **Product Browsing & Search** - Advanced filtering, sorting, and search capabilities
- **Shopping Cart & Wishlist** - Add products to cart and save favorites
- **Secure Checkout** - Multiple payment options (Stripe, PayPal)
- **Order Tracking** - Real-time order status updates
- **Reviews & Ratings** - Rate and review products and vendors
- **Social Login** - Sign in with Google or Facebook

### For Vendors
- **Vendor Dashboard** - Comprehensive analytics and sales reports
- **Product Management** - Add, edit, and delete products with images
- **Inventory Management** - Track stock levels and receive low-stock alerts
- **Order Management** - Process orders and update shipping status
- **Financial Reports** - View earnings, commissions, and payout history
- **Store Customization** - Customize vendor storefront

### For Administrators
- **Admin Dashboard** - Complete platform overview and analytics
- **User Management** - Manage customers, vendors, and administrators
- **Vendor Approval** - Review and approve vendor applications
- **Commission Management** - Configure platform commission rates
- **Order Oversight** - Monitor all platform orders
- **Content Management** - Manage categories, tags, and site content
- **Payment Management** - Handle payouts and financial transactions

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **Sequelize ORM** - Database management
- **SQL Server / MySQL** - Database systems
- **JWT** - Authentication
- **Redis** - Caching and session management
- **Socket.io** - Real-time notifications

### Frontend
- **React** - UI library
- **Redux** - State management
- **React Router** - Navigation
- **Axios** - HTTP client
- **Material-UI / Bootstrap** - UI components
- **Chart.js** - Data visualization

### Third-Party Integrations
- **Stripe & PayPal** - Payment processing
- **AWS S3** - Cloud storage
- **Nodemailer** - Email notifications
- **Twilio** - SMS notifications
- **Google OAuth** - Social authentication
- **Sentry** - Error tracking

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)
- SQL Server or MySQL
- Redis (optional, for caching)
- Git

## 🔧 Installation

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/multi-vendor-marketplace.git
cd multi-vendor-marketplace
```

### 2. Install Dependencies
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
npm run client:install

# Or install all at once
npm run install:all
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory by copying `.env.example`:
```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:
```env
# Application
NODE_ENV=development
PORT=5000
APP_URL=http://localhost:5000

# Database
DB_TYPE=mssql
DB_HOST=localhost
DB_PORT=1433
DB_NAME=marketplace_db
DB_USER=your_db_user
DB_PASSWORD=your_db_password

# JWT
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=24h

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
```

### 4. Database Setup
```bash
# Run migrations
npm run db:migrate

# Seed database with sample data (optional)
npm run db:seed
```

### 5. Start the Application

**Development Mode:**
```bash
# Start backend server
npm run dev

# Start frontend (in a new terminal)
npm run client
```

**Production Mode:**
```bash
# Build frontend
npm run build

# Start application
npm start
```

The application will be available at:
- Backend API: `http://localhost:5000`
- Frontend: `http://localhost:3000`

## 📁 Project Structure

```
multi-vendor-marketplace/
├── client/                 # React frontend
│   ├── public/            # Static files
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── redux/         # Redux store
│   │   ├── services/      # API services
│   │   ├── utils/         # Utility functions
│   │   └── App.js         # Main app component
├── server/                # Backend server
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── middleware/       # Custom middleware
│   ├── models/           # Database models
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── utils/            # Utility functions
│   └── validators/       # Input validation
├── uploads/              # Uploaded files
├── tests/                # Test files
├── .env                  # Environment variables
├── server.js             # Entry point
└── package.json          # Dependencies
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run unit tests
npm run test:unit

# Run integration tests
npm run test:integration
```

## 📚 API Documentation

API documentation is available via Swagger UI when running in development mode:
```
http://localhost:5000/api-docs
```

### Main API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify-email/:token` - Verify email

#### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Vendor)
- `PUT /api/products/:id` - Update product (Vendor)
- `DELETE /api/products/:id` - Delete product (Vendor)

#### Orders
- `GET /api/orders` - Get user orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create order
- `PUT /api/orders/:id/status` - Update order status

#### Vendors
- `GET /api/vendors` - Get all vendors
- `GET /api/vendors/:id` - Get vendor by ID
- `POST /api/vendors/apply` - Apply as vendor
- `GET /api/vendors/:id/products` - Get vendor products

#### Admin
- `GET /api/admin/dashboard` - Get dashboard stats
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/vendors/:id/approve` - Approve vendor
- `PUT /api/admin/commission` - Update commission rates

## 🚀 Deployment

### Using PM2
```bash
# Start with PM2
npm run pm2:start

# View logs
npm run pm2:logs

# Restart
npm run pm2:restart
```

### Using Docker
```bash
# Build image
docker build -t marketplace .

# Run container
docker run -p 5000:5000 --env-file .env marketplace
```

### Deploy to Production Server
1. Set `NODE_ENV=production` in `.env`
2. Build the frontend: `npm run build`
3. Start the application: `npm start`
4. Configure reverse proxy (Nginx/Apache)
5. Set up SSL certificate (Let's Encrypt)

## 🔒 Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Rate limiting to prevent DDoS
- Input validation and sanitization
- SQL injection prevention
- XSS protection with Helmet.js
- CORS configuration
- Secure session management
- File upload restrictions

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/YourFeature`
3. Commit your changes: `git commit -m 'Add YourFeature'`
4. Push to the branch: `git push origin feature/YourFeature`
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Your Name** - Initial work - [YourGitHub](https://github.com/yourusername)

## 🙏 Acknowledgments

- Express.js community
- React community
- All contributors who helped with this project

## 📧 Support

For support, email support@yourdomain.com or open an issue in the repository.

## 🔗 Links

- [Documentation](https://docs.yourdomain.com)
- [Live Demo](https://demo.yourdomain.com)
- [Report Bug](https://github.com/yourusername/multi-vendor-marketplace/issues)
- [Request Feature](https://github.com/yourusername/multi-vendor-marketplace/issues)

---

Made with ❤️ by Your Team