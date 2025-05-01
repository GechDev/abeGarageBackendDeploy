// Import the employee service 
const employeeService = require('../services/employee.service');

// Create the add employee controller
async function createEmployee(req, res, next) {
  const employeeExists = await employeeService.checkIfEmployeeExists(req.body.employee_email);
  if (employeeExists) {
    res.status(400).json({
      error: "This email address is already associated with another employee!"
    });
  } else {
    try {
      const employeeData = req.body;
      const employee = await employeeService.createEmployee(employeeData);
      if (!employee) {
        res.status(400).json({
          error: "Failed to add the employee!"
        });
      } else {
        res.status(200).json({
          status: "true",
        });
      }
    } catch (error) {
      console.log(error);
      res.status(400).json({
        error: "Something went wrong!"
      });
    }
  }
}

// Create the getAllEmployees controller 
async function getAllEmployees(req, res, next) {
  const employees = await employeeService.getAllEmployees();
  if (!employees) {
    res.status(400).json({
      error: "Failed to get all employees!"
    });
  } else {
    res.status(200).json({
      status: "success",
      data: employees,
    });
  }
}

async function getEmployeeById(req, res, next) {
  const employeeId = req.params.id;
  try {
    const employee = await employeeService.getEmployeeById(employeeId);
    if (!employee) {
      return res.status(404).json({
        error: "Employee not found!",
      });
    }
    res.status(200).json({
      status: "success",
      data: employee,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      error: "Something went wrong while fetching employee!",
    });
  }
}

async function updateEmployee(req, res, next) {
  const employeeId = req.params.id;
  const updatedData = req.body;
  try {
    const result = await employeeService.updateEmployee(employeeId, updatedData);
    if (!result) {
      return res.status(404).json({
        error: "Employee not found or no changes made"
      });
    }
    res.status(200).json({
      status: "success",
      message: "Employee updated successfully!"
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      error: "Error updating employee!"
    });
  }
}

async function deleteEmployee(req, res, next) {
  const employeeId = req.params.id;
  try {
    const result = await employeeService.deleteEmployee(employeeId);
    if (!result) {
      return res.status(404).json({
        error: "Employee not found!"
      });
    }
    res.status(200).json({
      status: "success",
      message: "Employee deleted successfully!"
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      error: "Error deleting employee!"
    });
  }
}

module.exports = {
  updateEmployee,
  createEmployee,
  getAllEmployees,
  getEmployeeById,
  deleteEmployee,
};
