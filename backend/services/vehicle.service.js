const conn = require("../config/db.config");

async function getVehiclesByCustomerId(customerId) {
  try {
    const query = `
      SELECT 
        vehicle_id,
        customer_id,
        vehicle_year,
        vehicle_make,
        vehicle_model,
        vehicle_type,
        vehicle_mileage,
        vehicle_tag,
        vehicle_serial,
        vehicle_color
      FROM customer_vehicle_info 
      WHERE customer_id = ?
    `;
    const rows = await conn.query(query, [customerId]);
    return rows;
  } catch (err) {
    console.error("Error fetching vehicles for customer:", err);
    throw err;
  }
}

async function createVehicle(vehicleData) {
  const {
    customerId,
    vehicle_year,
    vehicle_make,
    vehicle_model,
    vehicle_type,
    vehicle_mileage,
    vehicle_tag,
    vehicle_serial,
    vehicle_color,
  } = vehicleData;

  const query = `
    INSERT INTO customer_vehicle_info (
      customer_id,
      vehicle_year,
      vehicle_make,
      vehicle_model,
      vehicle_type,
      vehicle_mileage,
      vehicle_tag,
      vehicle_serial,
      vehicle_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const values = [
    customerId,
    vehicle_year,
    vehicle_make,
    vehicle_model,
    vehicle_type,
    vehicle_mileage,
    vehicle_tag,
    vehicle_serial,
    vehicle_color,
  ];

  try {
    const result = await conn.query(query, values);
    return { vehicle_id: result.insertId, ...vehicleData };
  } catch (err) {
    console.error("Error inserting vehicle:", err);
    throw err;
  }
}


async function getAllVehicles() {
  try {
    const query = `
      SELECT 
        v.vehicle_id,
        v.customer_id,
        v.vehicle_year,
        v.vehicle_make,
        v.vehicle_model,
        v.vehicle_type,
        v.vehicle_mileage,
        v.vehicle_tag,
        v.vehicle_serial,
        v.vehicle_color,
        ci.customer_first_name,
        ci.customer_last_name,
        c.customer_email,
        c.customer_phone_number
      FROM customer_vehicle_info v
      JOIN customer_info ci ON v.customer_id = ci.customer_id
      JOIN customer_identifier c ON v.customer_id = c.customer_id
    `;

    const rows = await conn.query(query);
    console.log(rows)
    return rows;
  } catch (err) {
    console.error("Error fetching all vehicles:", err);
    throw err;
  }
}

module.exports = {
  getVehiclesByCustomerId,
  createVehicle,
  getAllVehicles, 
};
