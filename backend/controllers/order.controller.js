const orderService = require('../services/order.service');

const createOrder = async (req, res) => {
  try {
    const {
      employee_id,
      customer_id,
      vehicle_id,
      order_description,
      estimated_completion_date,
      price,
      service_ids,
      completion_date = null,
      order_completed = false
    } = req.body;

    const requiredFields = {
      employee_id: 'Employee ID',
      customer_id: 'Customer ID',
      vehicle_id: 'Vehicle ID',
      service_ids: 'Service IDs',
      estimated_completion_date: 'Estimated completion date',
      price: 'Price'
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([field]) => !req.body[field])
      .map(([_, name]) => name);

    if (missingFields.length > 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Missing required fields',
        missingFields: missingFields.join(', ')
      });
    }

    if (!Array.isArray(service_ids)) {
      return res.status(400).json({
        success: false,
        message: 'Service IDs must be provided as an array'
      });
    }

    if (service_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one service must be selected'
      });
    }

    if (isNaN(price) || price <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a positive number'
      });
    }

    const orderData = {
      employee_id,
      customer_id,
      vehicle_id,
      order_description: order_description || null,
      estimated_completion_date,
      completion_date,
      order_completed,
      service_ids,
      price: parseFloat(price).toFixed(2)
    };

    const newOrder = await orderService.createOrder(orderData);

    res.status(201).json({ 
      success: true,
      message: 'Order created successfully', 
      data: {
        order_id: newOrder.order_id,
        order_hash: newOrder.order_hash,
        customer_id: newOrder.customer_id,
        vehicle_id: newOrder.vehicle_id,
        services: service_ids,
        price: newOrder.price,
        status: order_completed ? 'Completed' : 'Pending',
        estimated_completion: estimated_completion_date
      }
    });

  } catch (error) {
    const statusCode = error.message.includes('validation') || 
                       error.message.includes('required') ? 400 : 500;

    res.status(statusCode).json({ 
      success: false,
      message: 'Order creation failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

const getAllOrders = async (req, res) => {
  console.log("getAllOrders controller called");
  try {
    const orders = await orderService.getAllOrders();
    res.status(200).json(orders);
  } catch (error) {
    console.error("Error in getAllOrders controller:", error);
    res.status(500).json({ message: "Failed to retrieve orders" });
  }
};


const getOrdersByCustomer = async (req, res) => {
  console.log("Fetching orders for customer:", req.params.customerId);
  try {
    const { customerId } = req.params;
    const orders = await orderService.getOrdersByCustomer(customerId);
    
    if (!orders || orders.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: "No orders found for this customer"
      });
    }

    res.status(200).json({ 
      success: true,
      data: orders 
    });
  } catch (error) {
    console.error("Error in getOrdersByCustomer controller:", error);
    res.status(500).json({ 
      success: false,
      message: "Failed to retrieve orders for customer" 
    });
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrdersByCustomer 
};
