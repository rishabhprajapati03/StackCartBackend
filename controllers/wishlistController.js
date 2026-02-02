const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");

const WISHLIST_PRODUCT_FIELDS = "name price images sizes isActive category";

const getOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  return wishlist;
};

exports.getWishlist = async (req, res) => {
  try {
    const wishlist = await getOrCreateWishlist(req.user._id);

    const populated = await Wishlist.findById(wishlist._id).populate(
      "products",
      WISHLIST_PRODUCT_FIELDS
    );

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch wishlist",
    });
  }
};

exports.addProduct = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const wishlist = await getOrCreateWishlist(req.user._id);

    const alreadyExists = wishlist.products.some(
      (id) => id.toString() === productId
    );

    if (alreadyExists) {
      return res.status(400).json({
        success: false,
        message: "Product already in wishlist",
      });
    }

    wishlist.products.push(productId);
    await wishlist.save();

    const populated = await Wishlist.findById(wishlist._id).populate(
      "products",
      WISHLIST_PRODUCT_FIELDS
    );

    res.json({ success: true, data: populated });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to add product to wishlist",
    });
  }
};

exports.removeProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await getOrCreateWishlist(req.user._id);

    const before = wishlist.products.length;

    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );

    if (wishlist.products.length === before) {
      return res.status(404).json({
        success: false,
        message: "Product not found in wishlist",
      });
    }

    await wishlist.save();

    const populated = await Wishlist.findById(wishlist._id).populate(
      "products",
      WISHLIST_PRODUCT_FIELDS
    );

    res.json({ success: true, data: populated });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to remove product from wishlist",
    });
  }
};
