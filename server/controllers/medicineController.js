const Medicine = require('../models/Medicine');
const { createAuditLog, createNotification } = require('../utils/helpers');

/**
 * @desc    Get all medicines with search & alert filters
 * @route   GET /api/medicines
 * @access  Private
 */
const getMedicines = async (req, res, next) => {
  try {
    const { search, alert } = req.query;
    const filter = {};

    // Global Search (Name, manufacturer, batch number)
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { manufacturer: new RegExp(search, 'i') },
        { batchNumber: new RegExp(search, 'i') },
      ];
    }

    // Filter Alerts: 'low' or 'expired' or 'expiring'
    if (alert === 'low') {
      // Find where stockQuantity is less than or equal to minStockThreshold
      filter.$expr = { $lte: ['$stockQuantity', '$minStockThreshold'] };
    } else if (alert === 'expired') {
      filter.expiryDate = { $lt: new Date() };
    } else if (alert === 'expiring') {
      // Expiring in the next 30 days
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 30);
      filter.expiryDate = { $gte: new Date(), $lte: targetDate };
    }

    const medicines = await Medicine.find(filter).sort({ name: 1 });
    res.status(200).json({ success: true, count: medicines.length, data: medicines });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single medicine details
 * @route   GET /api/medicines/:id
 * @access  Private
 */
const getMedicine = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }
    res.status(200).json({ success: true, data: medicine });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add new medicine to inventory
 * @route   POST /api/medicines
 * @access  Private (Pharmacists, Admins)
 */
const createMedicine = async (req, res, next) => {
  try {
    const { name, manufacturer, batchNumber, stockQuantity, purchasePrice, sellingPrice, expiryDate, minStockThreshold } = req.body;

    const medExists = await Medicine.findOne({ name });
    if (medExists) {
      return res.status(400).json({ success: false, message: 'Medicine with this name already in inventory' });
    }

    const medicine = await Medicine.create({
      name,
      manufacturer,
      batchNumber,
      stockQuantity,
      purchasePrice,
      sellingPrice,
      expiryDate,
      minStockThreshold,
    });

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Inventory',
      `Added medicine "${name}" to stock (Qty: ${stockQuantity})`
    );

    // If initial stock is already low, issue notification
    if (stockQuantity <= (minStockThreshold || 10)) {
      await createNotification({
        title: 'Low Stock Alert',
        message: `Medicine "${name}" is low on stock (${stockQuantity} remaining).`,
        type: 'Inventory',
        recipientRole: 'Pharmacist',
      });
    }

    res.status(201).json({ success: true, data: medicine });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update medicine stock or details
 * @route   PUT /api/medicines/:id
 * @access  Private (Pharmacists, Admins)
 */
const updateMedicine = async (req, res, next) => {
  try {
    let medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // Run inventory status check for low stock notification
    if (medicine.stockQuantity <= medicine.minStockThreshold) {
      await createNotification({
        title: 'Low Stock Warning',
        message: `Medicine "${medicine.name}" has hit low stock threshold (${medicine.stockQuantity} remaining).`,
        type: 'Inventory',
        recipientRole: 'Pharmacist',
      });
    }

    await createAuditLog(
      req.user.id,
      'UPDATE',
      'Inventory',
      `Updated medicine details: ${medicine.name}`
    );

    res.status(200).json({ success: true, data: medicine });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete medicine from catalog
 * @route   DELETE /api/medicines/:id
 * @access  Private (Admins only)
 */
const deleteMedicine = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found' });
    }

    await medicine.deleteOne();

    await createAuditLog(
      req.user.id,
      'DELETE',
      'Inventory',
      `Removed medicine "${medicine.name}" from catalog`
    );

    res.status(200).json({ success: true, message: 'Medicine removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMedicines,
  getMedicine,
  createMedicine,
  updateMedicine,
  deleteMedicine,
};
