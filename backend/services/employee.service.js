// Import the query function from the db.config.js file 
const conn = require("../config/db.config");
// Import the bcrypt module 
const bcrypt = require('bcrypt');
// A function to check if employee exists in the database 
async function checkIfEmployeeExists(email) {
  const query = "SELECT * FROM employee WHERE employee_email = ? ";
  const rows = await conn.query(query, [email]);
  console.log(rows);
  if (rows.length > 0) {
    return true;
  }
  return false;
}
async function getEmployeeById(employeeId) {
  try {
    const query = `
      SELECT e.employee_id, e.employee_email, ei.employee_first_name, ei.employee_last_name, ei.employee_phone, 
             er.company_role_id, cr.company_role_name
      FROM employee e
      INNER JOIN employee_info ei ON e.employee_id = ei.employee_id
      INNER JOIN employee_role er ON e.employee_id = er.employee_id
      INNER JOIN company_roles cr ON er.company_role_id = cr.company_role_id
      WHERE e.employee_id = ?
    `;
    const rows = await conn.query(query, [employeeId]);
    
    if (rows.length === 0) {
      throw new Error("Employee not found");
    }

    // Return the first matching employee record
    return rows[0];
  } catch (err) {
    console.error("Error fetching employee data:", err);
    throw err;
  }
}


// A function to create a new employee 
async function createEmployee(employee) {
  let createdEmployee = {};
  try {
    // Generate a salt and hash the password 
    const salt = await bcrypt.genSalt(10);
    // Hash the password 
    const hashedPassword = await bcrypt.hash(employee.employee_password, salt);
    // Insert the email in to the employee table  
    const query = "INSERT INTO employee (employee_email, active_employee) VALUES (?, ?)";
    const rows = await conn.query(query, [employee.employee_email, employee.active_employee]);
    console.log(rows);
    if (rows.affectedRows !== 1) {
      return false;
    }
    // Get the employee id from the insert 
    const employee_id = rows.insertId;
    // Insert the remaining data in to the employee_info, employee_pass, and employee_role tables  
    const query2 = "INSERT INTO employee_info (employee_id, employee_first_name, employee_last_name, employee_phone) VALUES (?, ?, ?, ?)";
    const rows2 = await conn.query(query2, [employee_id, employee.employee_first_name, employee.employee_last_name, employee.employee_phone]);
    const query3 = "INSERT INTO employee_pass (employee_id, employee_password_hashed) VALUES (?, ?)";
    const rows3 = await conn.query(query3, [employee_id, hashedPassword]);
    const query4 = "INSERT INTO employee_role (employee_id, company_role_id) VALUES (?, ?)";
    const rows4 = await conn.query(query4, [employee_id, employee.company_role_id]);
    // construct to the employee object to return 
    createdEmployee = {
      employee_id: employee_id
    }
  } catch (err) {
    console.log(err);
  }
  // Return the employee object 
  return createdEmployee;
}
// A function to get employee by email
async function getEmployeeByEmail(employee_email) {
  const query = "SELECT * FROM employee INNER JOIN employee_info ON employee.employee_id = employee_info.employee_id INNER JOIN employee_pass ON employee.employee_id = employee_pass.employee_id INNER JOIN employee_role ON employee.employee_id = employee_role.employee_id WHERE employee.employee_email = ?";
  const rows = await conn.query(query, [employee_email]);
  return rows;
}
// A function to get all employees
async function getAllEmployees() {
  const query = "SELECT * FROM employee INNER JOIN employee_info ON employee.employee_id = employee_info.employee_id INNER JOIN employee_role ON employee.employee_id = employee_role.employee_id INNER JOIN company_roles ON employee_role.company_role_id = company_roles.company_role_id ORDER BY employee.employee_id DESC limit 10";
  const rows = await conn.query(query);
  return rows;
}
async function updateEmployee(employeeId, updatedData) {
  try {
    console.log("updated employee data", updatedData);

    const employee_email = updatedData.email ?? null;
    const employee_phone = updatedData.phone ?? null;
    const employee_first_name = updatedData.first_name ?? null;
    const employee_last_name = updatedData.last_name ?? null;
    const active_employee_status = (typeof updatedData.active_status !== 'undefined') 
      ? (updatedData.active_status ? 1 : 0) 
      : null;

    if (
      employee_phone === undefined ||
      employee_first_name === undefined ||
      employee_last_name === undefined ||
      active_employee_status === undefined
    ) {
      throw new Error("All fields must be defined (use null if empty).");
    }

    // First, check if the employee exists
    const [currentEmployee] = await conn.query(
      "SELECT employee_email FROM employee WHERE employee_id = ?", 
      [employeeId]
    );

    if (!currentEmployee || currentEmployee.length === 0) {
      throw new Error("Employee not found.");
    }
    console.log("current employee:", currentEmployee);

    const existingEmail = currentEmployee.employee_email;
    console.log("existing employee email", existingEmail);

    // Update the employee_info table (first name, last name, phone)
    const updateInfoQuery = `
      UPDATE employee_info
      SET employee_first_name = ?, employee_last_name = ?, employee_phone = ?
      WHERE employee_id = ?
    `;
    const infoResult = await conn.query(updateInfoQuery, [
      employee_first_name,
      employee_last_name,
      employee_phone,
      employeeId
    ]);
    console.log("info result", infoResult);

    // Update the employee table (email, active status)
    const updateIdentifierQuery = `
      UPDATE employee
      SET employee_email = ?, active_employee = ?
      WHERE employee_id = ?
    `;
    const identifierResult = await conn.query(updateIdentifierQuery, [
      employee_email,
      active_employee_status,
      employeeId
    ]);
    console.log("identifier result", identifierResult);

    if (infoResult.affectedRows === 0 && identifierResult.affectedRows === 0) {
      throw new Error("No changes were made.");
    }

    return true;
  } catch (err) {
    console.error("Error updating employee:", err);
    throw err;
  }
}

async function deleteEmployee(employeeId) {
  
  try {


    // Step 1: Get all orders associated with the employee
    const response = await conn.query(
      'SELECT order_id FROM orders WHERE employee_id = ?',
      [employeeId]
    );
    const orders = response.orders
    console.log("response", response)
    console.log(orders)

    const orderIds = orders?.map(order => order.order_id) || [];

    if (orderIds > 0) {
      
      await conn.query(
        'DELETE FROM order_info WHERE order_id IN (?)',
        [orderIds]
      );
      await conn.query(
        'DELETE FROM order_services WHERE order_id IN (?)',
        [orderIds]
      );
      await conn.query(
        'DELETE FROM order_status WHERE order_id IN (?)',
        [orderIds]
      );

      // Step 3: Delete from orders
      await conn.query(
        'DELETE FROM orders WHERE order_id IN (?)',
        [orderIds]
      );
    }

  
    await conn.query(
      'DELETE FROM employee_info WHERE employee_id = ?',
      [employeeId]
    );
    await conn.query(
      'DELETE FROM employee_pass WHERE employee_id = ?',
      [employeeId]
    );
    await conn.query(
      'DELETE FROM employee_role WHERE employee_id = ?',
      [employeeId]
    );
    await conn.query(
      'DELETE FROM employee WHERE employee_id = ?',
      [employeeId]
    );

    return { success: true };
  } catch (error) {
    
    throw error;
  } 
}



module.exports = {
  checkIfEmployeeExists,
  updateEmployee,
  createEmployee,
  getEmployeeByEmail,
  getAllEmployees,
  getEmployeeById,
  deleteEmployee,
};