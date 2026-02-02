# Ecommerce Backend API

Base URL: `http://localhost:5000/api`

## Authentication

All endpoints marked with 🔒 require Firebase ID token in header:

```
Authorization: Bearer <firebase-token>
```

---

## Health Check

### `GET /health`

Server health check

**Response:**

```json
{ "success": true }
```

---

## Auth & Users

### `POST /auth/bootstrap` 🔒

Create/get user from Firebase token (idempotent)

**Response:** User object

---

### `GET /users/me` 🔒

Get current authenticated user

**Response:** User object

---

### `PATCH /users/me` 🔒

Update display name

**Body:**

```json
{
  "displayName": "string (required, non-empty)"
}
```

**Limitations:**

- displayName must be a non-empty string
- Email is read-only (managed by Firebase)

---

## Products

### `GET /products`

List active products

**Query Parameters:**

- `page` (optional, default: 1) - Page number
- `limit` (optional, default: 20, max: 50) - Items per page
- `category` (optional) - Filter by category (lowercase)
- `minPrice` (optional) — Minimum price (in paise)
- `maxPrice` (optional) — Maximum price (in paise)
- `size` (optional) — Filter products that have this size available with stock > 0 (e.g. M, 32, FREE)
- `search` (optional) — Search in product name and description (text search)

GET /products?page=1&limit=20&category=clothing&minPrice=500&maxPrice=5000&size=M&search=hoodie

**Response:**

```json
{
  "success": true,
  "data": {
    "products": [
      {
        "_id": "...",
        "name": "Product Name",
        "description": "Product description",
        "price": 29999,
        "category": "electronics",
        "images": ["url1", "url2"],
        "sizes": [
          { "size": "M", "stock": 10 },
          { "size": "L", "stock": 5 }
        ],
        "isActive": true,
        "createdAt": "...",
        "updatedAt": "..."
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalProducts": 100,
      "limit": 20
    }
  }
}
```

**Limitations:**
- Only returns active products (`isActive: true`)
- Sorted by newest first
- Products now have size-based stock tracking

---

### `GET /products/:id`
Get single product by ID

**Response:** Product object with sizes array

**Notes:**
- Returns product regardless of `isActive` status
- Allows viewing inactive products (e.g., in order history)
- Each product has multiple sizes with individual stock levels

---

### `GET /categories`
List all categories

**Response:**
```json
{
  "success": true,
  "data": [
    { "name": "electronics", "count": 45 },
    { "name": "clothing", "count": 120 }
  ]
}
```

**Limitations:**

- Only includes categories from active products
- Sorted alphabetically

---

## Cart

### `GET /cart` 🔒

Get user's cart with populated product details

**Response:** Cart object with items array (each item includes product, size, quantity)

**Notes:**

- Each cart item now includes a `size` field
- Product details populated with: name, price, images, sizes, isActive, category

---

### `POST /cart/items` 🔒

Add item to cart or increase quantity

**Body:**

```json
{
  "productId": "string (required)",
  "size": "string (required)",
  "quantity": "number (required, >= 1)"
}
```

**Limitations:**

- Size must be valid for the product
- Validates stock availability for the specific size
- Only active products can be added
- **Cart uniqueness:** Same product + same size = quantity increased
- **Different sizes:** Same product + different size = separate cart items

**Valid Sizes:**

- Clothing: FREE, XS, S, M, L, XL, XXL
- Pants/Jeans: 28, 30, 32, 34, 36, 38
- **Note:** FREE size is typically used for one-size-fits-all products

---

### `PATCH /cart/items/:productId/:size` 🔒

Update item quantity for specific product and size

**URL Parameters:**

- `productId` - Product ID
- `size` - Size value (e.g., "M", "L", "32")

**Body:**

```json
{
  "quantity": "number (required, >= 0)"
}
```

**Behavior:**

- `quantity >= 1`: Updates quantity
- `quantity === 0`: Removes item
- `quantity < 0`: Returns 400 error

**Limitations:**

- Validates stock availability for the specific size
- Only active products can be updated

---

### `DELETE /cart/items/:productId/:size` 🔒

Remove specific item (product + size combination) from cart

**URL Parameters:**

- `productId` - Product ID
- `size` - Size value

---

### `DELETE /cart` 🔒

Clear all items from cart

---

## Wishlist

### `GET /wishlist` 🔒

Get user's wishlist with populated product details

**Response:** Wishlist object with products array

**Notes:**

- Product details populated with: name, price, images, sizes, isActive, category

---

### `POST /wishlist/items` 🔒

Add product to wishlist

**Body:**

```json
{
  "productId": "string (required)"
}
```

**Limitations:**

- No duplicates allowed
- Only active products can be added

---

### `DELETE /wishlist/items/:productId` 🔒

Remove product from wishlist

---

## Reviews

### `GET /products/:productId/reviews`

Get product reviews (public)

**Query Parameters:**

- `page` (optional, default: 1) - Page number
- `limit` (optional, default: 10) - Items per page

**Response:**

```json
{
  "success": true,
  "data": {
    "reviews": [...],
    "pagination": {
      "currentPage": 1,
      "totalPages": 3,
      "totalReviews": 25,
      "limit": 10
    },
    "averageRating": 4.5
  }
}
```

**Limitations:**

- Sorted by newest first
- Reviews readable even if product is deleted/inactive

---

### `GET /products/:productId/reviews/me` 🔒

Get user's review for specific product

**Response:** Review object or 404

---

### `POST /products/:productId/reviews` 🔒

Create review for product

**Body:**

```json
{
  "rating": "number (required, integer 1-5)",
  "comment": "string (optional, max 1000 chars)"
}
```

**Limitations:**

- One review per user per product (enforced by DB)
- Only active products can be reviewed
- Rating must be integer between 1-5

---

### `PATCH /reviews/:reviewId` 🔒

Update own review

**Body:**

```json
{
  "rating": "number (optional, integer 1-5)",
  "comment": "string (optional)"
}
```

**Limitations:**

- At least one field must be provided
- Can only update own reviews

---

### `DELETE /reviews/:reviewId` 🔒

Delete own review

**Limitations:**

- Can only delete own reviews

---

## Addresses

### `GET /addresses` 🔒

Get user's addresses

**Response:** Array of addresses (sorted by default first, then newest)

---

### `GET /addresses/:id` 🔒

Get single address

**Limitations:**

- Can only access own addresses

---

### `POST /addresses` 🔒

Create new address

**Body:**

```json
{
  "fullName": "string (required)",
  "phone": "string (required)",
  "addressLine1": "string (required)",
  "addressLine2": "string (optional)",
  "city": "string (required)",
  "state": "string (required)",
  "postalCode": "string (required)",
  "country": "string (required)",
  "isDefault": "boolean (optional)"
}
```

**Behavior:**

- First address automatically becomes default
- Setting `isDefault: true` unsets all other addresses

---

### `PATCH /addresses/:id` 🔒

Update address (partial updates allowed)

**Body:** Any address fields (same as POST)

**Limitations:**

- Can only update own addresses
- Cannot explicitly remove default status
- Default can only transfer to another address

---

### `DELETE /addresses/:id` 🔒

Delete address

**Behavior:**

- If deleting default address, promotes most recent address to default

**Limitations:**

- Can only delete own addresses

---

## Orders

### `GET /orders` 🔒

Get user's orders

**Query Parameters:**

- `page` (optional, default: 1) - Page number
- `limit` (optional, default: 10) - Items per page

**Response:**

```json
{
  "success": true,
  "data": {
    "orders": [...],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalOrders": 15,
      "limit": 10
    }
  }
}
```

**Limitations:**

- Sorted by newest first
- User-scoped (only own orders)

---

### `GET /orders/:id` 🔒

Get single order

**Limitations:**

- Can only access own orders

---

### `POST /orders` 🔒

Create order from cart

**Body:**

```json
{
  "addressId": "string (required)",
  "paymentMethod": "string (required, enum: COD|UPI|CARD)"
}
```

**Process (Atomic Transaction):**

All operations happen within a MongoDB transaction for data consistency:

1. Validates cart is not empty
2. Validates address ownership
3. Validates all cart items have size specified
4. Fetches current product prices (never trusts frontend)
5. Validates stock availability for each product+size combination
6. **Decrements stock atomically for each size** (happens first)
7. **Creates order with snapshots** (including size for each item)
8. Clears cart

**Transaction Safety:** All operations succeed together or fail together. If any step fails, all changes are rolled back automatically.

**Error Messages:**

- `"Cart is empty"` (400) - No items in cart
- `"Address not found"` (404) - Invalid address ID
- `"You can only use your own addresses"` (403) - Address belongs to another user
- `"Product is no longer available"` (400) - Product is inactive
- `"Size missing for product"` (400) - Cart item missing size
- `"Insufficient stock for selected size"` (400) - Not enough stock
- `"Invalid ID format"` (400) - Malformed MongoDB ObjectId
- `"Failed to create order"` (500) - Server error

**Limitations:**

- Cart must not be empty
- All cart items must have valid size and quantity ≥ 1
- Address must belong to user
- All products must be active and have sufficient stock for selected sizes
- Orders are immutable (no update/delete)
- Payment method must be: COD, UPI, or CARD
- Uses MongoDB transactions for atomicity

**Order Item Structure:**
Each order item includes:

- `product` - Product ID reference
- `size` - Size snapshot (enum: FREE, XS, S, M, L, XL, XXL, 28, 30, 32, 34, 36, 38)
- `name` - Product name snapshot (max 120 chars)
- `price` - Product price snapshot (in paise, min: 0)
- `quantity` - Quantity ordered (min: 1)

**Schema Validation:**
- Order must contain at least one item
- All monetary values must be non-negative
- Size values are validated against enum
- Trim applied to all string fields

**Price Calculation:**

- Subtotal: Sum of (price × quantity) in paise
- Tax: 0 (can be added later)
- Shipping: 0 (can be added later)
- Total: subtotal + tax + shipping (in paise)

---

## Data Models

### User Object
```json
{
  "_id": "string",
  "firebaseUid": "string",
  "email": "string",
  "displayName": "string | null",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

### Product Object
```json
{
  "_id": "string",
  "name": "string (max 120 chars)",
  "description": "string (max 2000 chars)",
  "price": "number (in paise)",
  "category": "string (lowercase)",
  "images": ["string (URLs)"],
  "sizes": [
    { "size": "string", "stock": "number" }
  ],
  "isActive": "boolean",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

### Cart Object
```json
{
  "_id": "string",
  "user": "string (User ID)",
  "items": [
    {
      "product": "Product object or ID",
      "size": "string",
      "quantity": "number"
    }
  ],
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

### Order Object
```json
{
  "_id": "string",
  "user": "string (User ID)",
  "items": [
    {
      "product": "string (Product ID)",
      "size": "string (enum: FREE|XS|S|M|L|XL|XXL|28|30|32|34|36|38)",
      "name": "string (max 120 chars, snapshot)",
      "price": "number (in paise, snapshot, min: 0)",
      "quantity": "number (min: 1)"
    }
  ],
  "shippingAddress": {
    "fullName": "string",
    "phone": "string",
    "addressLine1": "string",
    "addressLine2": "string",
    "city": "string",
    "state": "string",
    "postalCode": "string",
    "country": "string"
  },
  "paymentMethod": "string (COD|UPI|CARD)",
  "subtotal": "number (in paise, min: 0)",
  "tax": "number (in paise, min: 0)",
  "shippingCost": "number (in paise, min: 0)",
  "total": "number (in paise, min: 0)",
  "status": "string (placed|confirmed|shipped|delivered)",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

**Validation Rules:**
- Order must have at least one item
- All prices must be non-negative
- Size must be one of the valid enum values
- Item name max 120 characters
- Quantity must be at least 1

### Address Object
```json
{
  "_id": "string",
  "user": "string (User ID)",
  "fullName": "string",
  "phone": "string",
  "addressLine1": "string",
  "addressLine2": "string",
  "city": "string",
  "state": "string",
  "postalCode": "string",
  "country": "string",
  "isDefault": "boolean",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

### Review Object
```json
{
  "_id": "string",
  "user": "string (User ID) or populated User object",
  "product": "string (Product ID)",
  "rating": "number (1-5)",
  "comment": "string (max 1000 chars)",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

### Wishlist Object
```json
{
  "_id": "string",
  "user": "string (User ID)",
  "products": ["Product objects or IDs"],
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string"
}
```

---

## Response Format

### Success

```json
{
  "success": true,
  "data": { ... }
}
```

### Error

```json
{
  "success": false,
  "message": "Error message"
}
```

### Common HTTP Status Codes
- `200` - Success (GET, PATCH, DELETE)
- `201` - Created (POST)
- `400` - Bad Request (validation errors, invalid input)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (accessing other user's resources)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

---

## Global Limitations

### CORS Configuration
- Allowed origins: `http://localhost:5173`, `https://your-frontend.com`
- Credentials: enabled
- Allowed methods: GET, POST, PATCH, DELETE, OPTIONS
- Allowed headers: Content-Type, Authorization

### Rate Limiting
- Global API limit: 120 requests per minute
- Products endpoint: 60 requests per minute
- Returns 429 status when exceeded

### Request Body
- JSON body size limit: 50KB
- Content-Type must be `application/json`

### Prices

- All prices stored as integers (paise/smallest currency unit)
- Example: 2999 = ₹29.99
- Frontend should divide by 100 for display

### Images

- Products have multiple images stored as array of URLs
- At least one image is required
- Field name: `images` (array of strings)
- Returned as `images: ["url1", "url2", ...]`

### Sizes

- Products have size-based stock tracking
- Each size has individual stock count
- Valid sizes: FREE, XS, S, M, L, XL, XXL, 28, 30, 32, 34, 36, 38
- **FREE size rule:** Products with FREE size typically have only one size option
- Cart items and order items include size information
- Stock is decremented per size when orders are placed
- **Cart uniqueness:** Each product+size combination is a unique cart item
  - Same product with different sizes = separate cart items
  - Same product+size = quantity is increased

### Pagination

- Default page: 1
- Default limits vary by endpoint (10-20)
- Invalid page/limit returns 400

### ObjectId Validation

- Invalid MongoDB ObjectIds return 400 with "Invalid ID format"

### Authentication

- Missing/invalid token returns 401
- User automatically created on first authenticated request

---

## Total Endpoints: 27

- **Public**: 4 (health, products, categories, product reviews)
- **Authenticated**: 23
