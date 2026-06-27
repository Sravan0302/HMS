const Department = require('../models/Department');
const { createAuditLog } = require('../utils/helpers');

/**
 * @desc    Get all departments
 * @route   GET /api/departments
 * @access  Public
 */
const getDepartments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.active) {
      filter.active = req.query.active === 'true';
    }
    const departments = await Department.find(filter).sort({ name: 1 });
    res.status(200).json({ success: true, count: departments.length, data: departments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single department
 * @route   GET /api/departments/:id
 * @access  Public
 */
const getDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }
    res.status(200).json({ success: true, data: department });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new department
 * @route   POST /api/departments
 * @access  Private/Admin
 */
const createDepartment = async (req, res, next) => {
  try {
    const { name, description, head } = req.body;

    const deptExists = await Department.findOne({ name });
    if (deptExists) {
      return res.status(400).json({ success: false, message: 'Department already exists' });
    }

    const department = await Department.create({ name, description, head });

    // Log audit trail
    await createAuditLog(req.user.id, 'CREATE', 'Departments', `Created department ${name}`);

    res.status(201).json({ success: true, data: department });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update department
 * @route   PUT /api/departments/:id
 * @access  Private/Admin
 */
const updateDepartment = async (req, res, next) => {
  try {
    let department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    department = await Department.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    await createAuditLog(req.user.id, 'UPDATE', 'Departments', `Updated department ${department.name}`);

    res.status(200).json({ success: true, data: department });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete department (Soft or Hard delete)
 * @route   DELETE /api/departments/:id
 * @access  Private/Admin
 */
const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    await department.deleteOne();

    await createAuditLog(req.user.id, 'DELETE', 'Departments', `Deleted department ${department.name}`);

    res.status(200).json({ success: true, message: 'Department removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
};
