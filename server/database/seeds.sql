-- Multi-Vendor Marketplace Seed Data
-- This file contains sample data for development and testing

-- Insert Admin User
INSERT INTO `users` (`username`, `email`, `password_hash`, `first_name`, `last_name`, `role`, `is_verified`, `is_active`) VALUES
('admin', 'admin@marketplace.com', '$2b$10$YourHashedPasswordHere', 'Admin', 'User', 'admin', TRUE, TRUE);

-- Insert Sample Customers
INSERT INTO `users` (`username`, `email`, `password_hash`, `first_name`, `last_name`, `role`, `phone`, `is_verified`, `is_active`) VALUES
('johndoe', 'john.doe@example.com', '$2b$10$YourHashedPasswordHere', 'John', 'Doe', 'customer', '+1234567890', TRUE, TRUE),
('janesmith', 'jane.smith@example.com', '$2b$10$YourHashedPasswordHere', 'Jane', 'Smith', 'customer', '+1234567891', TRUE, TRUE),
('bobwilson', 'bob.wilson@example.com', '$2b$10$YourHashedPasswordHere', 'Bob', 'Wilson', 'customer', '+1234567892', TRUE, TRUE);

-- Insert Sample Vendors
INSERT INTO `users` (`username`, `email`, `password_hash`, `first_name`, `last_name`, `role`, `phone`, `is_verified`, `is_active`) VALUES
('techstore', 'contact@techstore.com', '$2b$10$YourHashedPasswordHere', 'Tech', 'Store', 'vendor', '+1234567893', TRUE, TRUE),
('fashionhub', 'info@fashionhub.com', '$2b$10$YourHashedPasswordHere', 'Fashion', 'Hub', 'vendor', '+1234567894', TRUE, TRUE),
('homegoods', 'sales@homegoods.com', '$2b$10$YourHashedPasswordHere', 'Home', 'Goods', 'vendor', '+1234567895', TRUE, TRUE);

-- Insert Customer Profiles
INSERT INTO `customer_profiles` (`user_id`, `date_of_birth`, `loyalty_points`) VALUES
(2, '1990-05-15', 150),
(3, '1985-08-22', 250),
(4, '1992-03-10', 100);

-- Insert Vendor Profiles
INSERT INTO `vendor_profiles` (`user_id`, `business_name`, `business_description`, `tax_id`, `rating`, `is_approved`, `status`, `approved_at`, `approved_by`) VALUES
(5, 'Tech Store', 'Your one-stop shop for all things technology. We offer the latest gadgets, computers, and electronics.', 'TAX123456', 4.8, TRUE, 'approved', NOW(), 1),
(6, 'Fashion Hub', 'Trendy fashion for everyone. Discover the latest styles in clothing, shoes, and accessories.', 'TAX123457', 4.6, TRUE, 'approved', NOW(), 1),
(7, 'Home Goods Store', 'Quality home furnishings and decor. Transform your living space with our curated collection.', 'TAX123458', 4.9, TRUE, 'approved', NOW(), 1);

-- Insert Addresses for Customers
INSERT INTO `addresses` (`user_id`, `address_type`, `full_name`, `phone`, `address_line1`, `city`, `state`, `postal_code`, `country`, `is_default`) VALUES
(2, 'both', 'John Doe', '+1234567890', '123 Main Street', 'New York', 'NY', '10001', 'USA', TRUE),
(3, 'both', 'Jane Smith', '+1234567891', '456 Oak Avenue', 'Los Angeles', 'CA', '90001', 'USA', TRUE),
(4, 'both', 'Bob Wilson', '+1234567892', '789 Pine Road', 'Chicago', 'IL', '60601', 'USA', TRUE);

-- Insert Categories
INSERT INTO `categories` (`name`, `slug`, `description`, `parent_id`, `is_active`, `display_order`) VALUES
('Electronics', 'electronics', 'Electronic devices and gadgets', NULL, TRUE, 1),
('Fashion', 'fashion', 'Clothing, shoes, and accessories', NULL, TRUE, 2),
('Home & Garden', 'home-garden', 'Home decor and garden supplies', NULL, TRUE, 3),
('Books', 'books', 'Books and literature', NULL, TRUE, 4),
('Sports', 'sports', 'Sports equipment and apparel', NULL, TRUE, 5);

-- Insert Subcategories
INSERT INTO `categories` (`name`, `slug`, `description`, `parent_id`, `is_active`, `display_order`) VALUES
('Smartphones', 'smartphones', 'Mobile phones and accessories', 1, TRUE, 1),
('Laptops', 'laptops', 'Laptop computers', 1, TRUE, 2),
('Headphones', 'headphones', 'Audio devices', 1, TRUE, 3),
('Men\'s Clothing', 'mens-clothing', 'Clothing for men', 2, TRUE, 1),
('Women\'s Clothing', 'womens-clothing', 'Clothing for women', 2, TRUE, 2),
('Furniture', 'furniture', 'Home furniture', 3, TRUE, 1),
('Kitchen', 'kitchen', 'Kitchen appliances and tools', 3, TRUE, 2);

-- Insert Products for Tech Store
INSERT INTO `products` (`vendor_id`, `category_id`, `name`, `slug`, `description`, `short_description`, `sku`, `price`, `compare_price`, `quantity`, `is_active`, `is_featured`) VALUES
(1, 6, 'iPhone 15 Pro', 'iphone-15-pro', 'The latest iPhone with advanced camera system, A17 Pro chip, and titanium design. Experience the future of smartphones.', 'Latest iPhone with A17 Pro chip', 'TECH-IP15P-001', 999.99, 1099.99, 50, TRUE, TRUE),
(1, 7, 'MacBook Air M3', 'macbook-air-m3', 'Incredibly thin and light laptop with M3 chip. Perfect for students and professionals on the go.', 'Thin and powerful laptop', 'TECH-MBA-M3-001', 1299.99, 1499.99, 30, TRUE, TRUE),
(1, 8, 'AirPods Pro 2', 'airpods-pro-2', 'Active noise cancellation, adaptive audio, and personalized spatial audio. The ultimate listening experience.', 'Noise cancelling earbuds', 'TECH-APP2-001', 249.99, NULL, 100, TRUE, FALSE),
(1, 6, 'Samsung Galaxy S24', 'samsung-galaxy-s24', 'Powerful Android smartphone with AI features, excellent camera, and long battery life.', 'AI-powered Android phone', 'TECH-SGS24-001', 899.99, 999.99, 40, TRUE, TRUE),
(1, 7, 'Dell XPS 13', 'dell-xps-13', 'Premium ultrabook with InfinityEdge display and powerful performance. Perfect for productivity.', 'Premium ultrabook', 'TECH-DX13-001', 1199.99, NULL, 25, TRUE, FALSE);

-- Insert Products for Fashion Hub
INSERT INTO `products` (`vendor_id`, `category_id`, `name`, `slug`, `description`, `short_description`, `sku`, `price`, `compare_price`, `quantity`, `is_active`, `is_featured`) VALUES
(2, 9, 'Classic Denim Jacket', 'classic-denim-jacket', 'Timeless denim jacket made from premium cotton. A wardrobe essential for any season.', 'Premium cotton denim jacket', 'FASH-CDJ-001', 79.99, 99.99, 75, TRUE, TRUE),
(2, 10, 'Floral Summer Dress', 'floral-summer-dress', 'Light and airy summer dress with beautiful floral print. Perfect for warm weather.', 'Beautiful floral print dress', 'FASH-FSD-001', 59.99, NULL, 60, TRUE, TRUE),
(2, 9, 'Leather Sneakers', 'leather-sneakers', 'Comfortable genuine leather sneakers. Style meets comfort in these versatile shoes.', 'Genuine leather sneakers', 'FASH-LS-001', 89.99, 109.99, 100, TRUE, FALSE),
(2, 10, 'Designer Handbag', 'designer-handbag', 'Elegant leather handbag with multiple compartments. Perfect for daily use or special occasions.', 'Elegant leather handbag', 'FASH-DHB-001', 149.99, 199.99, 40, TRUE, TRUE),
(2, 9, 'Wool Blend Coat', 'wool-blend-coat', 'Warm and stylish wool blend coat. Stay cozy while looking sophisticated.', 'Warm wool blend coat', 'FASH-WBC-001', 179.99, NULL, 30, TRUE, FALSE);

-- Insert Products for Home Goods Store
INSERT INTO `products` (`vendor_id`, `category_id`, `name`, `slug`, `description`, `short_description`, `sku`, `price`, `compare_price`, `quantity`, `is_active`, `is_featured`) VALUES
(3, 11, 'Modern Sofa Set', 'modern-sofa-set', 'Comfortable 3-seater sofa with contemporary design. Made with high-quality fabric and solid wood frame.', 'Contemporary 3-seater sofa', 'HOME-MSS-001', 899.99, 1099.99, 15, TRUE, TRUE),
(3, 11, 'Wooden Dining Table', 'wooden-dining-table', 'Solid oak dining table that seats 6. Perfect centerpiece for family meals.', 'Solid oak dining table', 'HOME-WDT-001', 649.99, 799.99, 20, TRUE, TRUE),
(3, 12, 'Stainless Steel Cookware Set', 'stainless-steel-cookware', 'Professional-grade 10-piece cookware set. Everything you need for cooking excellence.', '10-piece cookware set', 'HOME-SSC-001', 299.99, NULL, 50, TRUE, FALSE),
(3, 11, 'Queen Size Bed Frame', 'queen-size-bed-frame', 'Elegant wooden bed frame with headboard. Sturdy construction and timeless design.', 'Wooden bed with headboard', 'HOME-QBF-001', 499.99, 599.99, 25, TRUE, TRUE),
(3, 12, 'Coffee Maker Deluxe', 'coffee-maker-deluxe', 'Programmable coffee maker with thermal carafe. Wake up to fresh coffee every morning.', 'Programmable coffee maker', 'HOME-CMD-001', 129.99, 159.99, 45, TRUE, FALSE);

-- Insert Product Images
INSERT INTO `product_images` (`product_id`, `image_url`, `alt_text`, `display_order`, `is_primary`) VALUES
-- iPhone 15 Pro images
(1, 'https://example.com/images/iphone-15-pro-1.jpg', 'iPhone 15 Pro front view', 1, TRUE),
(1, 'https://example.com/images/iphone-15-pro-2.jpg', 'iPhone 15 Pro side view', 2, FALSE),
-- MacBook Air M3 images
(2, 'https://example.com/images/macbook-air-m3-1.jpg', 'MacBook Air M3', 1, TRUE),
-- AirPods Pro 2 images
(3, 'https://example.com/images/airpods-pro-2.jpg', 'AirPods Pro 2', 1, TRUE),
-- Samsung Galaxy S24 images
(4, 'https://example.com/images/galaxy-s24-1.jpg', 'Samsung Galaxy S24', 1, TRUE),
-- Denim Jacket images
(6, 'https://example.com/images/denim-jacket-1.jpg', 'Classic Denim Jacket', 1, TRUE),
-- Summer Dress images
(7, 'https://example.com/images/summer-dress-1.jpg', 'Floral Summer Dress', 1, TRUE),
-- Modern Sofa images
(11, 'https://example.com/images/modern-sofa-1.jpg', 'Modern Sofa Set', 1, TRUE);

-- Insert Sample Reviews
INSERT INTO `reviews` (`product_id`, `user_id`, `rating`, `title`, `comment`, `is_verified_purchase`, `is_approved`) VALUES
(1, 2, 5, 'Amazing phone!', 'Best iPhone yet. The camera is incredible and the battery life is impressive.', TRUE, TRUE),
(1, 3, 4, 'Great but pricey', 'Love the phone but wish it was more affordable. Still worth it for the features.', TRUE, TRUE),
(2, 4, 5, 'Perfect for work', 'This MacBook is incredibly fast and the battery lasts all day. Highly recommend!', TRUE, TRUE),
(6, 2, 5, 'Love this jacket!', 'Perfect fit and great quality. Goes with everything in my wardrobe.', TRUE, TRUE),
(7, 3, 5, 'Beautiful dress', 'The print is even prettier in person. Very comfortable and flattering.', TRUE, TRUE),
(11, 4, 4, 'Comfortable sofa', 'Great quality and very comfortable. Took a while to assemble but worth it.', TRUE, TRUE);

-- Insert Sample Cart
INSERT INTO `carts` (`user_id`) VALUES
(2),
(3);

-- Insert Cart Items
INSERT INTO `cart_items` (`cart_id`, `product_id`, `quantity`, `price`) VALUES
(1, 3, 1, 249.99),
(1, 8, 2, 89.99),
(2, 7, 1, 59.99);

-- Insert Sample Orders
INSERT INTO `orders` (`order_number`, `user_id`, `status`, `payment_status`, `subtotal`, `tax`, `shipping_cost`, `total`, `payment_method`, `shipping_address_id`, `billing_address_id`) VALUES
('ORD-2024-001', 2, 'delivered', 'paid', 999.99, 80.00, 15.00, 1094.99, 'credit_card', 1, 1),
('ORD-2024-002', 3, 'shipped', 'paid', 649.99, 52.00, 25.00, 726.99, 'paypal', 2, 2),
('ORD-2024-003', 4, 'processing', 'paid', 179.99, 14.40, 10.00, 204.39, 'credit_card', 3, 3);

-- Insert Order Items
INSERT INTO `order_items` (`order_id`, `product_id`, `vendor_id`, `product_name`, `product_sku`, `quantity`, `price`, `subtotal`, `commission_rate`, `commission_amount`, `vendor_amount`) VALUES
(1, 1, 1, 'iPhone 15 Pro', 'TECH-IP15P-001', 1, 999.99, 999.99, 10.00, 100.00, 899.99),
(2, 11, 3, 'Modern Sofa Set', 'HOME-MSS-001', 1, 649.99, 649.99, 10.00, 65.00, 584.99),
(3, 6, 2, 'Classic Denim Jacket', 'FASH-CDJ-001', 1, 79.99, 79.99, 10.00, 8.00, 71.99),
(3, 7, 2, 'Floral Summer Dress', 'FASH-FSD-001', 1, 59.99, 59.99, 10.00, 6.00, 53.99);

-- Insert Transactions
INSERT INTO `transactions` (`order_id`, `vendor_id`, `transaction_type`, `amount`, `status`, `payment_gateway`, `description`) VALUES
(1, 1, 'payment', 1094.99, 'completed', 'stripe', 'Payment for order ORD-2024-001'),
(1, 1, 'commission', 100.00, 'completed', 'stripe', 'Commission for order ORD-2024-001'),
(2, 3, 'payment', 726.99, 'completed', 'paypal', 'Payment for order ORD-2024-002'),
(2, 3, 'commission', 65.00, 'completed', 'paypal', 'Commission for order ORD-2024-002');

-- Insert Sample Notifications
INSERT INTO `notifications` (`user_id`, `type`, `title`, `message`, `link`) VALUES
(2, 'order', 'Order Delivered', 'Your order ORD-2024-001 has been delivered', '/orders/1'),
(3, 'order', 'Order Shipped', 'Your order ORD-2024-002 is on its way', '/orders/2'),
(5, 'sale', 'New Sale', 'You have a new sale! Order ORD-2024-001', '/vendor/orders/1');

-- Update product statistics
UPDATE products SET total_sales = 1, views = 250 WHERE id = 1;
UPDATE products SET views = 180 WHERE id = 2;
UPDATE products SET views = 320 WHERE id = 3;
UPDATE products SET total_sales = 1, views = 145 WHERE id = 6;
UPDATE products SET total_sales = 1, views = 190 WHERE id = 7;
UPDATE products SET total_sales = 1, views = 210 WHERE id = 11;

-- Update vendor statistics
UPDATE vendor_profiles SET total_sales = 999.99 WHERE id = 1;
UPDATE vendor_profiles SET total_sales = 649.99 WHERE id = 3;
UPDATE vendor_profiles SET total_sales = 139.98 WHERE id = 2;