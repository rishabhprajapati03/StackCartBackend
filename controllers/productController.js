const Product = require("../models/Product");

const ALLOWED_SIZES = [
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
];

exports.getAllProducts = async (req, res) => {
  try {
    const {
      category,
      page = 1,
      limit = 20,
      minPrice,
      maxPrice,
      size,
      search,
    } = req.query;

    const query = { isActive: true };

    // ✅ category
    if (category) {
      query.category = category.toLowerCase();
    }

    // ✅ pagination
    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit) || 20, 50);

    if (
      !Number.isInteger(pageNum) ||
      !Number.isInteger(limitNum) ||
      pageNum < 1 ||
      limitNum < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    // ✅ price validation
    const min = minPrice !== undefined ? Number(minPrice) : null;
    const max = maxPrice !== undefined ? Number(maxPrice) : null;

    if (
      (minPrice !== undefined && Number.isNaN(min)) ||
      (maxPrice !== undefined && Number.isNaN(max))
    ) {
      return res.status(400).json({
        success: false,
        message: "minPrice/maxPrice must be valid numbers",
      });
    }

    if (min !== null && min < 0) {
      return res
        .status(400)
        .json({ success: false, message: "minPrice cannot be negative" });
    }

    if (max !== null && max < 0) {
      return res
        .status(400)
        .json({ success: false, message: "maxPrice cannot be negative" });
    }

    if (min !== null && max !== null && min > max) {
      return res.status(400).json({
        success: false,
        message: "minPrice cannot be greater than maxPrice",
      });
    }

    if (min !== null || max !== null) {
      query.price = {};
      if (min !== null) query.price.$gte = min;
      if (max !== null) query.price.$lte = max;
    }

    // ✅ size validation + filtering
    if (size) {
      const normalizedSize = size.toUpperCase();

      if (!ALLOWED_SIZES.includes(normalizedSize)) {
        return res.status(400).json({
          success: false,
          message: "Invalid size filter",
        });
      }

      query.sizes = {
        $elemMatch: { size: normalizedSize, stock: { $gt: 0 } },
      };
    }

    // ✅ search validation + TEXT search (faster than regex)
    if (search && search.trim()) {
      const term = search.trim();

      if (term.length > 50) {
        return res.status(400).json({
          success: false,
          message: "Search term too long (max 50 characters)",
        });
      }

      query.$text = { $search: term };
    }

    const skip = (pageNum - 1) * limitNum;

    let findQuery = Product.find(query).skip(skip).limit(limitNum);

    // better sorting when searching
    if (query.$text) {
      findQuery = findQuery
        .select({ score: { $meta: "textScore" } })
        .sort({ score: { $meta: "textScore" }, createdAt: -1 });
    } else {
      findQuery = findQuery.sort({ createdAt: -1 });
    }

    const [products, totalProducts] = await Promise.all([
      findQuery,
      Product.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalProducts / limitNum);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalProducts,
          limit: limitNum,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id); // ✅ no isActive filter

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to fetch product",
    });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          count: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};
