const User = require('../models/User');

exports.getCurrentUser = async (req, res) => {
  try {
    res.json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
    });
  }
};

exports.updateCurrentUser = async (req, res) => {
  try {
    const { displayName } = req.body;

    if (displayName === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Display name is required',
      });
    }

    if (typeof displayName !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Display name must be a string',
      });
    }

    if (displayName.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Display name cannot be empty',
      });
    }

    req.user.displayName = displayName;
    await req.user.save();

    res.json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
    });
  }
};
