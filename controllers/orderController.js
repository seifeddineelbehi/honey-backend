const orderService = require("../services/orderService");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

class OrderController {
  // ========== ORDER CREATION ==========

  async createOrder(req, res) {
    try {
      const userId = req.user?.id || null;
      const result = await orderService.createOrder(req.validatedData, userId);

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Create order error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while creating order", 500)
        );
    }
  }

  // ========== ORDER RETRIEVAL ==========

  async getOrderById(req, res) {
    try {
      const { orderId } = req.params;
      const userId = req.user?.id || null;
      const isAdmin = req.user?.role === "admin";

      const result = await orderService.getOrderById(orderId, userId, isAdmin);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get order error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching order", 500)
        );
    }
  }

  async getOrderByNumber(req, res) {
    try {
      const { orderNumber } = req.params;
      const userId = req.user?.id || null;
      const isAdmin = req.user?.role === "admin";

      const result = await orderService.getOrderByNumber(
        orderNumber,
        userId,
        isAdmin
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get order by number error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching order", 500)
        );
    }
  }

  async getUserOrders(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const status = req.query.status || null;

      const result = await orderService.getUserOrders(
        userId,
        page,
        limit,
        status
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get user orders error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while fetching orders", 500)
        );
    }
  }

  async getUserOrderStats(req, res) {
    try {
      const userId = req.user.id;
      const result = await orderService.getUserOrderStats(userId);

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Get order stats error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO(
            "An error occurred while fetching order statistics",
            500
          )
        );
    }
  }

  // ========== ORDER MANAGEMENT ==========

  async cancelOrder(req, res) {
    try {
      const { orderId } = req.params;
      const userId = req.user.id;
      const { reason } = req.body;
      const isAdmin = req.user?.role === "admin";

      const result = await orderService.cancelOrder(
        orderId,
        userId,
        reason,
        isAdmin
      );

      return res.status(200).json(result);
    } catch (error) {
      if (error instanceof ErrorResponseDTO) {
        return res.status(error.statusCode).json(error);
      }
      console.error("Cancel order error:", error);
      return res
        .status(500)
        .json(
          new ErrorResponseDTO("An error occurred while cancelling order", 500)
        );
    }
  }

  // ========== ADMIN FUNCTIONS ==========
}

module.exports = new OrderController();
