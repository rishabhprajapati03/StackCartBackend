const mongoose = require("mongoose");

const sizeOptionSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      enum: [
        "FREE",
        "XS",
        "S",
        "M",
        "L",
        "XL",
        "XXL",
        "28",
        "30",
        "32",
        "34",
        "36",
        "38",
      ],
      required: true,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    // ✅ add maxlength here
    name: { type: String, required: true, trim: true, maxlength: 120 },

    // ✅ add maxlength here
    description: { type: String, required: true, trim: true, maxlength: 2000 },

    price: { type: Number, required: true, min: 0 },

    category: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },

    images: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one product image is required",
      },
    },

    // ✅ update this "sizes" block
    sizes: {
      type: [sizeOptionSchema],
      required: true,
      validate: [
        {
          validator: (arr) => Array.isArray(arr) && arr.length > 0,
          message: "At least one size is required",
        },
        {
          validator: (arr) => {
            const unique = new Set(arr.map((s) => s.size));
            return unique.size === arr.length;
          },
          message: "Duplicate sizes are not allowed",
        },
      ],
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ✅ Keep your existing index
productSchema.index({ isActive: 1, createdAt: -1 });

// ✅ Add this index for search (optional but recommended)
productSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);
