import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMemberSchema, insertMembershipPlanSchema, insertCheckinSchema, insertEmployeeSchema, insertPaymentSchema, insertNotificationSchema } from "@shared/schema";
import { z } from "zod";

// Authentication middleware
const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const employee = await storage.validateEmployeeSession(token);
    if (!employee) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    (req as any).employee = employee;
    next();
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Role-based authorization middleware
const requireRole = (requiredRole: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const employee = (req as any).employee;
    
    if (!employee) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Admin can access everything, others need specific roles
    if (employee.role === 'admin' || employee.role === requiredRole) {
      next();
    } else {
      res.status(403).json({ message: 'Insufficient permissions' });
    }
  };
};

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Authentication routes (public)
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: 'Username and password required' });
      }

      const employee = await storage.authenticateEmployee(username, password);
      if (!employee) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const session = await storage.createEmployeeSession(employee.id);
      
      res.json({
        employee: {
          id: employee.id,
          username: employee.username,
          email: employee.email,
          firstName: employee.firstName,
          lastName: employee.lastName,
          role: employee.role,
        },
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post("/api/auth/logout", authenticateToken, async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(' ')[1];
      
      if (token) {
        await storage.revokeEmployeeSession(token);
      }
      
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req, res) => {
    try {
      const employee = (req as any).employee;
      res.json({
        id: employee.id,
        username: employee.username,
        email: employee.email,
        firstName: employee.firstName,
        lastName: employee.lastName,
        role: employee.role,
      });
    } catch (error) {
      console.error('Me endpoint error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Reports routes (admin only)
  app.get("/api/reports/membership", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const report = await storage.getMembershipReport(
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );
      res.json(report);
    } catch (error) {
      console.error('Membership report error:', error);
      res.status(500).json({ message: 'Failed to generate membership report' });
    }
  });

  app.get("/api/reports/attendance", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const report = await storage.getAttendanceReport(
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );
      res.json(report);
    } catch (error) {
      console.error('Attendance report error:', error);
      res.status(500).json({ message: 'Failed to generate attendance report' });
    }
  });

  // All other routes require authentication
  app.use('/api', authenticateToken);
  
  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Member routes
  app.get("/api/members", async (req, res) => {
    try {
      const { search, status } = req.query;
      let members;

      if (search) {
        members = await storage.searchMembers(search as string);
      } else if (status) {
        members = await storage.getMembersByStatus(status as string);
      } else {
        members = await storage.getMembers();
      }

      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch members" });
    }
  });

  app.get("/api/members/:id", async (req, res) => {
    try {
      const member = await storage.getMember(req.params.id);
      if (!member) {
        return res.status(404).json({ message: "Member not found" });
      }
      res.json(member);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch member" });
    }
  });

  app.post("/api/members", async (req, res) => {
    try {
      const validatedData = insertMemberSchema.parse(req.body);
      const member = await storage.createMember(validatedData);
      res.status(201).json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create member" });
    }
  });

  app.put("/api/members/:id", async (req, res) => {
    try {
      const validatedData = insertMemberSchema.partial().parse(req.body);
      const member = await storage.updateMember(req.params.id, validatedData);
      if (!member) {
        return res.status(404).json({ message: "Member not found" });
      }
      res.json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update member" });
    }
  });

  app.delete("/api/members/:id", async (req, res) => {
    try {
      const success = await storage.deleteMember(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Member not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete member" });
    }
  });

  // Membership plan routes
  app.get("/api/membership-plans", async (req, res) => {
    try {
      const plans = await storage.getMembershipPlans();
      res.json(plans);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch membership plans" });
    }
  });

  app.get("/api/membership-plans/:id", async (req, res) => {
    try {
      const plan = await storage.getMembershipPlan(req.params.id);
      if (!plan) {
        return res.status(404).json({ message: "Membership plan not found" });
      }
      res.json(plan);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch membership plan" });
    }
  });

  app.post("/api/membership-plans", async (req, res) => {
    try {
      const validatedData = insertMembershipPlanSchema.parse(req.body);
      const plan = await storage.createMembershipPlan(validatedData);
      res.status(201).json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create membership plan" });
    }
  });

  app.put("/api/membership-plans/:id", async (req, res) => {
    try {
      const validatedData = insertMembershipPlanSchema.partial().parse(req.body);
      const plan = await storage.updateMembershipPlan(req.params.id, validatedData);
      if (!plan) {
        return res.status(404).json({ message: "Membership plan not found" });
      }
      res.json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update membership plan" });
    }
  });

  app.delete("/api/membership-plans/:id", async (req, res) => {
    try {
      const success = await storage.deleteMembershipPlan(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Membership plan not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete membership plan" });
    }
  });

  // Check-in routes
  app.get("/api/checkins/active", async (req, res) => {
    try {
      const activeCheckins = await storage.getActiveCheckins();
      res.json(activeCheckins);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch active check-ins" });
    }
  });

  app.get("/api/checkins/today", async (req, res) => {
    try {
      const todaysCheckins = await storage.getTodaysCheckins();
      res.json(todaysCheckins);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch today's check-ins" });
    }
  });

  app.post("/api/checkins", async (req, res) => {
    try {
      const validatedData = insertCheckinSchema.parse(req.body);
      const checkin = await storage.createCheckin(validatedData);
      res.status(201).json(checkin);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create check-in" });
    }
  });

  app.post("/api/checkins/checkout/:memberId", async (req, res) => {
    try {
      const checkin = await storage.checkOut(req.params.memberId);
      if (!checkin) {
        return res.status(404).json({ message: "No active check-in found for member" });
      }
      res.json(checkin);
    } catch (error) {
      res.status(500).json({ message: "Failed to check out member" });
    }
  });

  app.get("/api/checkins/history/:memberId", async (req, res) => {
    try {
      const history = await storage.getCheckinHistory(req.params.memberId);
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch check-in history" });
    }
  });

  // Payment routes
  app.get("/api/payments", authenticateToken, async (req, res) => {
    try {
      const payments = await storage.getPayments();
      res.json(payments);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.get("/api/payments/member/:memberId", authenticateToken, async (req, res) => {
    try {
      const payments = await storage.getMemberPayments(req.params.memberId);
      res.json(payments);
    } catch (error) {
      console.error('Failed to fetch member payments:', error);
      res.status(500).json({ message: "Failed to fetch member payments" });
    }
  });

  app.post("/api/payments", authenticateToken, async (req, res) => {
    try {
      const employee = (req as any).employee;
      const paymentData = {
        ...req.body,
        processedBy: employee.id
      };
      const validatedData = insertPaymentSchema.parse(paymentData);
      const payment = await storage.createPayment(validatedData);
      res.status(201).json(payment);
    } catch (error) {
      console.error('Failed to create payment:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create payment" });
    }
  });

  app.patch("/api/payments/:id/status", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ message: "Payment status is required" });
      }
      
      const payment = await storage.updatePaymentStatus(req.params.id, status);
      if (!payment) {
        return res.status(404).json({ message: "Payment not found" });
      }
      res.json(payment);
    } catch (error) {
      console.error('Failed to update payment status:', error);
      res.status(500).json({ message: "Failed to update payment status" });
    }
  });

  // Notification routes
  app.get("/api/notifications", authenticateToken, async (req, res) => {
    try {
      const employee = (req as any).employee;
      const unreadOnly = req.query.unread === 'true';
      const notifications = await storage.getNotifications(employee.id, unreadOnly);
      res.json(notifications);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const employee = (req as any).employee;
      const notificationData = {
        ...req.body,
        createdBy: employee.id
      };
      const validatedData = insertNotificationSchema.parse(notificationData);
      const notification = await storage.createNotification(validatedData);
      res.status(201).json(notification);
    } catch (error) {
      console.error('Failed to create notification:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  app.patch("/api/notifications/:id/read", authenticateToken, async (req, res) => {
    try {
      const notification = await storage.markNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch("/api/notifications/read-all", authenticateToken, async (req, res) => {
    try {
      const employee = (req as any).employee;
      const success = await storage.markAllNotificationsAsRead(employee.id);
      res.json({ success });
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
