const Cart = require("../models/Cart");
const Product = require("../models/Product");

const CART_PRODUCT_FIELDS = "name price images sizes isActive category";

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return cart;
};

exports.getCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);

    const populated = await Cart.findById(cart._id).populate(
      "items.product",
      CART_PRODUCT_FIELDS
    );

    res.json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
    });
  }
};

exports.addItem = async (req, res) => {
  try {
    const { productId, size, quantity } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    if (!size || typeof size !== "string") {
      return res.status(400).json({
        success: false,
        message: "Size is required",
      });
    }

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1",
      });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const sizeObj = product.sizes.find((s) => s.size === size);

    if (!sizeObj) {
      return res.status(400).json({
        success: false,
        message: "Invalid size for this product",
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId && item.size === size
    );

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;

      if (sizeObj.stock < newQty) {
        return res.status(400).json({
          success: false,
          message: "Insufficient stock for selected size",
        });
      }

      existingItem.quantity = newQty;
    } else {
      if (sizeObj.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: "Insufficient stock for selected size",
        });
      }

      cart.items.push({ product: productId, size, quantity });
    }

    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
      "items.product",
      CART_PRODUCT_FIELDS
    );

    res.json({ success: true, data: updatedCart });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to add item to cart",
    });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const { productId, size } = req.params;
    const { quantity } = req.body;

    if (quantity === undefined || quantity === null) {
      return res.status(400).json({
        success: false,
        message: "Quantity is required",
      });
    }

    if (quantity < 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be 0 or greater",
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId && item.size === size
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    if (quantity === 0) {
      cart.items.splice(itemIndex, 1);
      await cart.save();

      const updatedCart = await Cart.findById(cart._id).populate(
        "items.product",
        CART_PRODUCT_FIELDS
      );

      return res.json({ success: true, data: updatedCart });
    }

    // validate product + size stock
    const product = await Product.findOne({ _id: productId, isActive: true });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const sizeObj = product.sizes.find((s) => s.size === size);

    if (!sizeObj) {
      return res.status(400).json({
        success: false,
        message: "Invalid size for this product",
      });
    }

    if (sizeObj.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient stock for selected size",
      });
    }

    cart.items[itemIndex].quantity = quantity;
    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
      "items.product",
      CART_PRODUCT_FIELDS
    );

    res.json({ success: true, data: updatedCart });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update cart item",
    });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const { productId, size } = req.params;

    const cart = await getOrCreateCart(req.user._id);

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId && item.size === size
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    cart.items.splice(itemIndex, 1);
    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
      "items.product",
      CART_PRODUCT_FIELDS
    );

    res.json({ success: true, data: updatedCart });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to remove item from cart",
    });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();

    res.json({ success: true, data: cart });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to clear cart",
    });
  }
};
