require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");

const app = express();

connectDB();

app.use(helmet());

// ✅ only ONCE + with limit + before routes
app.use(express.json({ limit: "50kb" }));

const allowedOrigins = [
  "http://localhost:5173",
  "https://clothshop.vercel.app/",
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// ✅ global limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, try again later" },
});
app.use("/api", apiLimiter);

// ✅ products limiter (stricter)
const productsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many product requests, slow down" },
});

/* ======================
   ROUTES
   ====================== */
app.get("/api/health", (req, res) => {
  res.json({ success: true });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));

// ✅ limiter + actual routes mounted together
app.use("/api/products", productsLimiter, require("./routes/products"));

app.use("/api/categories", require("./routes/categories"));
app.use("/api/cart", require("./routes/cart"));
app.use("/api/wishlist", require("./routes/wishlist"));
app.use("/api/addresses", require("./routes/addresses"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api", require("./routes/reviews"));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
