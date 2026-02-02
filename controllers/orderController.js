const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Address = require("../models/Address");

exports.createOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { addressId, paymentMethod } = req.body;

    if (!addressId) {
      return res.status(400).json({ success: false, message: "Address ID is required" });
    }

    if (!paymentMethod) {
      return res.status(400).json({ success: false, message: "Payment method is required" });
    }

    if (!["COD", "UPI", "CARD"].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: "Invalid payment method" });
    }

    let createdOrder = null;

    await session.withTransaction(async () => {
      // 1) Fetch cart inside transaction
      const cart = await Cart.findOne({ user: req.user._id })
        .populate("items.product")
        .session(session);

      if (!cart || cart.items.length === 0) {
        throw new Error("CART_EMPTY");
      }

      // 2) Validate address ownership inside transaction
      const address = await Address.findById(addressId).session(session);

      if (!address) {
        throw new Error("ADDRESS_NOT_FOUND");
      }

      if (address.user.toString() !== req.user._id.toString()) {
        throw new Error("ADDRESS_FORBIDDEN");
      }

      const orderItems = [];
      let subtotal = 0;

      for (const item of cart.items) {
        const product = item.product;

        if (!product) throw new Error("PRODUCT_NOT_FOUND");
        if (!product.isActive) throw new Error(`INACTIVE_PRODUCT:${product.name}`);

        if (!item.size) throw new Error(`SIZE_MISSING:${product.name}`);

        // quantity sanity check
        if (!item.quantity || item.quantity < 1) {
          throw new Error(`INVALID_QUANTITY:${product.name}`);
        }

        const sizeObj = product.sizes.find((s) => s.size === item.size);
        if (!sizeObj) throw new Error(`INVALID_SIZE:${product.name}`);

        // NOTE: this check is only for UX, real check is decrement below
        if (sizeObj.stock < item.quantity) {
          throw new Error(`INSUFFICIENT_STOCK:${product.name}:${item.size}`);
        }

        orderItems.push({
          product: product._id,
          size: item.size,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
        });

        subtotal += product.price * item.quantity;
      }

      const tax = 0;
      const shippingCost = 0;
      const total = subtotal + tax + shippingCost;

      // 3) Decrement stock FIRST (inside transaction)
      for (const item of orderItems) {
        const result = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            "sizes.size": item.size,
            "sizes.stock": { $gte: item.quantity },
          },
          { $inc: { "sizes.$.stock": -item.quantity } },
          { new: true, session }
        );

        if (!result) {
          throw new Error("INSUFFICIENT_STOCK_FINAL");
        }
      }

      // 4) Create order AFTER stock decrement (safer)
      createdOrder = await Order.create(
        [
          {
            user: req.user._id,
            items: orderItems,
            shippingAddress: {
              fullName: address.fullName,
              phone: address.phone,
              addressLine1: address.addressLine1,
              addressLine2: address.addressLine2,
              city: address.city,
              state: address.state,
              postalCode: address.postalCode,
              country: address.country,
            },
            paymentMethod,
            subtotal,
            tax,
            shippingCost,
            total,
            status: "placed",
          },
        ],
        { session }
      );

      // 5) Clear cart inside transaction
      cart.items = [];
      await cart.save({ session });
    });

    // Order.create with array returns array
    const orderDoc = Array.isArray(createdOrder) ? createdOrder[0] : createdOrder;

    return res.status(201).json({
      success: true,
      data: orderDoc,
    });
  } catch (error) {
    // map known errors to clean messages
    const msg = String(error.message || "");

    if (msg === "CART_EMPTY") {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }
    if (msg === "ADDRESS_NOT_FOUND") {
      return res.status(404).json({ success: false, message: "Address not found" });
    }
    if (msg === "ADDRESS_FORBIDDEN") {
      return res.status(403).json({ success: false, message: "You can only use your own addresses" });
    }
    if (msg.startsWith("INACTIVE_PRODUCT:")) {
      return res.status(400).json({ success: false, message: `Product is no longer available` });
    }
    if (msg === "INSUFFICIENT_STOCK_FINAL" || msg.startsWith("INSUFFICIENT_STOCK:")) {
      return res.status(400).json({ success: false, message: "Insufficient stock for selected size" });
    }
    if (msg.startsWith("SIZE_MISSING:")) {
      return res.status(400).json({ success: false, message: "Size missing for product" });
    }

    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid ID format" });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create order",
    });
  } finally {
    session.endSession();
  }
};

exports.getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    if (pageNum < 1 || limitNum < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit",
      });
    }

    const skip = (pageNum - 1) * limitNum;

    const [orders, totalOrders] = await Promise.all([
      Order.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Order.countDocuments({ user: req.user._id }),
    ]);

    const totalPages = Math.ceil(totalOrders / limitNum);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalOrders,
          limit: limitNum,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only access your own orders",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to fetch order",
    });
  }
};
