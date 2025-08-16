import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertMemberSchema, insertMembershipPlanSchema, insertCheckinSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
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

  const httpServer = createServer(app);
  return httpServer;
}
