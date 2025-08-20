import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertMemberSchema, 
  insertMembershipPlanSchema, 
  insertCheckinSchema, 
  insertEmployeeSchema, 
  insertPaymentSchema, 
  insertNotificationSchema,
  insertSmsTemplateSchema,
  insertSmsCampaignSchema,
  insertSmsSettingsSchema
} from "@shared/schema";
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

  // SMS Marketing routes
  // Templates
  app.get("/api/sms/templates", authenticateToken, async (req, res) => {
    try {
      const templates = await storage.getSmsTemplates();
      res.json(templates);
    } catch (error) {
      console.error('Failed to fetch SMS templates:', error);
      res.status(500).json({ message: "Failed to fetch SMS templates" });
    }
  });

  app.post("/api/sms/templates", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const employee = (req as any).employee;
      const templateData = {
        ...req.body,
        createdBy: employee.id
      };
      const validatedData = insertSmsTemplateSchema.parse(templateData);
      const template = await storage.createSmsTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error('Failed to create SMS template:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create SMS template" });
    }
  });

  app.put("/api/sms/templates/:id", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const template = await storage.updateSmsTemplate(req.params.id, req.body);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error('Failed to update SMS template:', error);
      res.status(500).json({ message: "Failed to update SMS template" });
    }
  });

  app.delete("/api/sms/templates/:id", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const success = await storage.deleteSmsTemplate(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Template not found" });
      }
      res.json({ message: "Template deleted successfully" });
    } catch (error) {
      console.error('Failed to delete SMS template:', error);
      res.status(500).json({ message: "Failed to delete SMS template" });
    }
  });

  // Campaigns
  app.get("/api/sms/campaigns", authenticateToken, async (req, res) => {
    try {
      const campaigns = await storage.getSmsCampaigns();
      res.json(campaigns);
    } catch (error) {
      console.error('Failed to fetch SMS campaigns:', error);
      res.status(500).json({ message: "Failed to fetch SMS campaigns" });
    }
  });

  app.post("/api/sms/campaigns", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const employee = (req as any).employee;
      const campaignData = {
        ...req.body,
        createdBy: employee.id
      };
      const validatedData = insertSmsCampaignSchema.parse(campaignData);
      
      // Get target members count
      const targetMembers = await storage.getMembersForTargetType(
        validatedData.targetType, 
        validatedData.targetMemberIds || undefined
      );
      
      campaignData.totalRecipients = targetMembers.length;
      
      const campaign = await storage.createSmsCampaign(campaignData);
      res.status(201).json(campaign);
    } catch (error) {
      console.error('Failed to create SMS campaign:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create SMS campaign" });
    }
  });

  app.post("/api/sms/campaigns/:id/send", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const campaignId = req.params.id;
      
      // This is a simulation - in real implementation, integrate with SMS service
      // For now, we'll mark messages as sent and update campaign stats
      
      const messages = await storage.getSmsMessages(campaignId);
      let successfulSends = 0;
      let failedSends = 0;
      
      for (const message of messages) {
        try {
          // Simulate SMS sending (90% success rate for demo)
          const success = Math.random() > 0.1;
          if (success) {
            await storage.updateSmsMessageStatus(message.id, 'sent');
            successfulSends++;
          } else {
            await storage.updateSmsMessageStatus(message.id, 'failed', 'Simulated delivery failure');
            failedSends++;
          }
        } catch (error) {
          await storage.updateSmsMessageStatus(message.id, 'failed', 'Processing error');
          failedSends++;
        }
      }
      
      await storage.updateSmsCampaignStats(campaignId, successfulSends, failedSends);
      
      // Create notification for campaign completion
      await storage.createNotification({
        title: "SMS Campaign Completed",
        message: `Campaign sent to ${successfulSends + failedSends} recipients. ${successfulSends} successful, ${failedSends} failed.`,
        type: "sms_campaign",
        priority: "medium",
        targetUserId: (req as any).employee.id,
        targetUserType: "employee",
        relatedEntityId: campaignId,
        relatedEntityType: "sms_campaign",
        createdBy: (req as any).employee.id,
      });
      
      res.json({ 
        message: "Campaign sent successfully", 
        successfulSends, 
        failedSends,
        totalSent: successfulSends + failedSends
      });
    } catch (error) {
      console.error('Failed to send SMS campaign:', error);
      res.status(500).json({ message: "Failed to send SMS campaign" });
    }
  });

  // Messages
  app.get("/api/sms/messages", authenticateToken, async (req, res) => {
    try {
      const campaignId = req.query.campaignId as string;
      const messages = await storage.getSmsMessages(campaignId);
      res.json(messages);
    } catch (error) {
      console.error('Failed to fetch SMS messages:', error);
      res.status(500).json({ message: "Failed to fetch SMS messages" });
    }
  });

  // Settings
  app.get("/api/sms/settings", authenticateToken, async (req, res) => {
    try {
      let settings = await storage.getSmsSettings();
      if (!settings) {
        settings = await storage.initializeSmsSettings();
      }
      res.json(settings);
    } catch (error) {
      console.error('Failed to fetch SMS settings:', error);
      res.status(500).json({ message: "Failed to fetch SMS settings" });
    }
  });

  app.put("/api/sms/settings", authenticateToken, requireRole('admin'), async (req, res) => {
    try {
      const employee = (req as any).employee;
      const settingsData = {
        ...req.body,
        updatedBy: employee.id
      };
      const validatedData = insertSmsSettingsSchema.parse(settingsData);
      const settings = await storage.updateSmsSettings(validatedData);
      res.json(settings);
    } catch (error) {
      console.error('Failed to update SMS settings:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update SMS settings" });
    }
  });

  // Marketing automation helpers
  app.get("/api/sms/members/overdue", authenticateToken, async (req, res) => {
    try {
      const daysBefore = parseInt(req.query.days as string) || 3;
      const members = await storage.getMembersWithOverduePayments(daysBefore);
      res.json(members);
    } catch (error) {
      console.error('Failed to fetch overdue members:', error);
      res.status(500).json({ message: "Failed to fetch overdue members" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
