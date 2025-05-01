const conn = require("../config/db.config");
const { v4: uuidv4 } = require('uuid');

const createOrder = async (orderData) => {
  try {
    const {
      employee_id,
      customer_id,
      vehicle_id,
      order_description,
      estimated_completion_date,
      price,
      service_ids
    } = orderData;

    const orderHash = uuidv4();

    const orderResult = await conn.query(
      `INSERT INTO orders (
        employee_id, 
        customer_id, 
        vehicle_id, 
        order_date, 
        active_order, 
        order_hash
      ) VALUES (?, ?, ?, NOW(), 1, ?)`,
      [employee_id, customer_id, vehicle_id, orderHash]
    );

    const orderId = orderResult.insertId;

    await conn.query(
      `INSERT INTO order_info (
        order_id,
        order_total_price,
        estimated_completion_date,
        completion_date,
        additional_request,
        notes_for_internal_use,
        notes_for_customer,
        additional_requests_completed
      ) VALUES (?, ?, ?, NULL, ?, ?, NULL, 0)`,
      [
        orderId,
        price,
        estimated_completion_date,
        order_description || 'No additional request',
        order_description || 'No internal notes'
      ]
    );

    const servicesArray = Array.isArray(service_ids)
      ? service_ids
      : JSON.parse(service_ids || '[]');

    for (const item of servicesArray) {
      const serviceId = item?.service_id || item;
      if (serviceId) {
        await conn.query(
          `INSERT INTO order_services (
            order_id,
            service_id,
            service_completed
          ) VALUES (?, ?, 0)`,
          [orderId, serviceId]
        );
      }
    }

    await conn.query(
      `INSERT INTO order_status (
        order_id,
        order_status
      ) VALUES (?, 0)`,
      [orderId]
    );

    return {
      success: true,
      order_id: orderId,
      order_hash: orderHash,
      employee_id,
      customer_id,
      vehicle_id,
      price,
      estimated_completion_date,
      services: servicesArray
    };

  } catch (error) {
    console.error('Error in orderService.createOrder:', error);
    throw error;
  }
};

const getAllOrders = async () => {
  try {
    const orders = await conn.query(`
      SELECT 
        o.order_id,
        o.employee_id,
        o.customer_id,
        o.vehicle_id,
        o.order_date,
        oi.estimated_completion_date,
        oi.completion_date,
        oi.additional_request AS order_description,
        os.order_status AS order_completed
      FROM orders o
      JOIN order_info oi ON o.order_id = oi.order_id
      LEFT JOIN order_status os ON o.order_id = os.order_id
    `);

    const orderServices = await conn.query(`
      SELECT 
        os.order_id, 
        cs.service_id, 
        cs.service_name, 
        cs.service_description
      FROM order_services os
      JOIN common_services cs ON os.service_id = cs.service_id
    `);

    const servicesMap = {};
    orderServices.forEach(({ order_id, service_id, service_name, service_description }) => {
      if (!servicesMap[order_id]) {
        servicesMap[order_id] = [];
      }
      servicesMap[order_id].push({ service_id, service_name, service_description });
    });

    const formattedOrders = orders.map(order => ({
      ...order,
      order_services: servicesMap[order.order_id] || []
    }));

    console.log("Formatted Orders:", formattedOrders);
    return formattedOrders;

  } catch (error) {
    console.error("Error in orderService.getAllOrders:", error);
    throw error;
  }
};

const getOrdersByCustomer = async (customerId) => {
  try {
    const orders = await conn.query(`
      SELECT 
        o.order_id,
        o.employee_id,
        o.customer_id,
        o.vehicle_id,
        o.order_date,
        oi.estimated_completion_date,
        oi.completion_date,
        oi.additional_request AS order_description,
        os.order_status AS order_completed
      FROM orders o
      JOIN order_info oi ON o.order_id = oi.order_id
      LEFT JOIN order_status os ON o.order_id = os.order_id
      WHERE o.customer_id = ?
    `, [customerId]);

    if (!orders.length) {
      return [];
    }

    const orderIds = orders.map(order => order.order_id);

    // ✨ Build placeholders dynamically: (?, ?, ?, ?)
    const placeholders = orderIds.map(() => '?').join(',');

    const orderServices = await conn.query(`
      SELECT 
        os.order_id, 
        cs.service_id, 
        cs.service_name, 
        cs.service_description
      FROM order_services os
      JOIN common_services cs ON os.service_id = cs.service_id
      WHERE os.order_id IN (${placeholders})
    `, orderIds); // ✨ Spread array here

    const servicesMap = {};
    orderServices.forEach(({ order_id, service_id, service_name, service_description }) => {
      if (!servicesMap[order_id]) {
        servicesMap[order_id] = [];
      }
      servicesMap[order_id].push({ service_id, service_name, service_description });
    });

    const formattedOrders = orders.map(order => ({
      ...order,
      order_services: servicesMap[order.order_id] || []
    }));

    return formattedOrders;

  } catch (error) {
    console.error("Error in orderService.getOrdersByCustomer:", error);
    throw error;
  }
};


module.exports = {
  createOrder,
  getAllOrders,
  getOrdersByCustomer  
};
