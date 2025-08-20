import { 
  type Member, 
  type InsertMember, 
  type MembershipPlan, 
  type InsertMembershipPlan,
  type Checkin,
  type InsertCheckin,
  type MemberWithPlan,
  type CheckinWithMember,
  type Employee,
  type InsertEmployee,
  type EmployeeSession,
  type Payment,
  type InsertPayment,
  type PaymentWithDetails,
  type Notification,
  type InsertNotification,
  type NotificationWithEmployee,
  members,
  membershipPlans,
  checkins,
  employees,
  employeeSessions,
  payments,
  notifications
} from "@shared/schema";
import { db } from "./db";
import { eq, and, isNull, isNotNull, gte, lte, or, ilike, desc, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // Member operations
  getMember(id: string): Promise<Member | undefined>;
  getMemberByEmail(email: string): Promise<Member | undefined>;
  createMember(member: InsertMember): Promise<Member>;
  updateMember(id: string, member: Partial<InsertMember>): Promise<Member | undefined>;
  deleteMember(id: string): Promise<boolean>;
  getMembers(): Promise<MemberWithPlan[]>;
  searchMembers(query: string): Promise<MemberWithPlan[]>;
  getMembersByStatus(status: string): Promise<MemberWithPlan[]>;

  // Membership plan operations
  getMembershipPlan(id: string): Promise<MembershipPlan | undefined>;
  createMembershipPlan(plan: InsertMembershipPlan): Promise<MembershipPlan>;
  updateMembershipPlan(id: string, plan: Partial<InsertMembershipPlan>): Promise<MembershipPlan | undefined>;
  deleteMembershipPlan(id: string): Promise<boolean>;
  getMembershipPlans(): Promise<MembershipPlan[]>;

  // Check-in operations
  getCheckin(id: string): Promise<Checkin | undefined>;
  createCheckin(checkin: InsertCheckin): Promise<Checkin>;
  checkOut(memberId: string): Promise<Checkin | undefined>;
  getActiveCheckins(): Promise<CheckinWithMember[]>;
  getTodaysCheckins(): Promise<CheckinWithMember[]>;
  getCheckinHistory(memberId: string): Promise<Checkin[]>;

  // Dashboard stats
  getDashboardStats(): Promise<{
    totalMembers: number;
    activeToday: number;
    monthlyRevenue: number;
    expiringSoon: number;
  }>;

  // Authentication methods
  authenticateEmployee(username: string, password: string): Promise<Employee | null>;
  createEmployeeSession(employeeId: string): Promise<EmployeeSession>;
  validateEmployeeSession(token: string): Promise<Employee | null>;
  revokeEmployeeSession(token: string): Promise<boolean>;
  createEmployee(insertEmployee: InsertEmployee): Promise<Employee>;
  getEmployees(): Promise<Employee[]>;

  // Reports
  getMembershipReport(startDate?: Date, endDate?: Date): Promise<{
    totalMembers: number;
    newMembersThisPeriod: number;
    membersByPlan: { planName: string; count: number; revenue: number }[];
    revenueByMonth: { month: string; revenue: number }[];
  }>;
  getAttendanceReport(startDate?: Date, endDate?: Date): Promise<{
    totalVisits: number;
    averageVisitsPerDay: number;
    peakHours: { hour: number; visits: number }[];
    topMembers: { member: Member; visits: number }[];
  }>;

  // Payment operations
  getPayment(id: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPayments(): Promise<PaymentWithDetails[]>;
  getMemberPayments(memberId: string): Promise<PaymentWithDetails[]>;
  getPaymentsByDateRange(startDate: Date, endDate: Date): Promise<PaymentWithDetails[]>;
  updatePaymentStatus(id: string, status: string): Promise<Payment | undefined>;

  // Notification operations
  getNotification(id: string): Promise<Notification | undefined>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(targetUserId?: string, unreadOnly?: boolean): Promise<NotificationWithEmployee[]>;
  markNotificationAsRead(id: string): Promise<Notification | undefined>;
  markAllNotificationsAsRead(targetUserId: string): Promise<boolean>;
  deleteExpiredNotifications(): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async initializeSampleData() {
    // Check if data already exists
    const existingPlans = await db.select().from(membershipPlans).limit(1);
    if (existingPlans.length > 0) return;

    // Create sample membership plans
    const samplePlans: InsertMembershipPlan[] = [
      {
        name: "Basic Monthly",
        description: "Perfect for beginners",
        price: "49.00",
        duration: 30,
        features: ["Access to gym equipment", "Locker room access", "1 guest pass per month"],
        isActive: true,
      },
      {
        name: "Premium Monthly",
        description: "Enhanced experience",
        price: "79.00",
        duration: 30,
        features: ["All Basic features", "Group fitness classes", "Nutrition consultation", "3 guest passes per month"],
        isActive: true,
      },
      {
        name: "VIP Annual",
        description: "Ultimate experience",
        price: "999.00",
        duration: 365,
        features: ["All Premium features", "Personal training sessions", "Priority booking", "Unlimited guest passes"],
        isActive: true,
      }
    ];

    await db.insert(membershipPlans).values(samplePlans);

    // Create sample members
    const plans = await db.select().from(membershipPlans);
    const basicPlan = plans.find(p => p.name === "Basic Monthly");
    const premiumPlan = plans.find(p => p.name === "Premium Monthly");

    if (basicPlan && premiumPlan) {
      const sampleMembers: InsertMember[] = [
        {
          firstName: "John",
          lastName: "Doe",
          email: "john.doe@email.com",
          phone: "+1-555-0101",
          membershipPlanId: basicPlan.id,
          membershipStartDate: new Date(),
          membershipEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: "active",
          emergencyContact: "Jane Doe",
          emergencyPhone: "+1-555-0102"
        },
        {
          firstName: "Alice",
          lastName: "Smith",
          email: "alice.smith@email.com",
          phone: "+1-555-0201",
          membershipPlanId: premiumPlan.id,
          membershipStartDate: new Date(),
          membershipEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: "active",
          emergencyContact: "Bob Smith",
          emergencyPhone: "+1-555-0202"
        },
        {
          firstName: "Mike",
          lastName: "Johnson",
          email: "mike.johnson@email.com",
          phone: "+1-555-0301",
          membershipPlanId: basicPlan.id,
          membershipStartDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
          membershipEndDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
          status: "active",
          emergencyContact: "Sarah Johnson",
          emergencyPhone: "+1-555-0302"
        }
      ];

      await db.insert(members).values(sampleMembers);
    }

    // Create default admin user if none exists
    const existingEmployees = await db.select().from(employees).limit(1);
    if (existingEmployees.length === 0) {
      const adminPasswordHash = await bcrypt.hash("admin123", 10);
      const receptionPasswordHash = await bcrypt.hash("reception123", 10);

      const sampleEmployees = [
        {
          username: "admin",
          email: "admin@fitgym.com",
          passwordHash: adminPasswordHash,
          firstName: "System",
          lastName: "Administrator",
          role: "admin",
          isActive: true,
        },
        {
          username: "reception",
          email: "reception@fitgym.com", 
          passwordHash: receptionPasswordHash,
          firstName: "Front",
          lastName: "Desk",
          role: "reception",
          isActive: true,
        }
      ];

      await db.insert(employees).values(sampleEmployees);
    }
  }

  // Member operations
  async getMember(id: string): Promise<Member | undefined> {
    const [member] = await db.select().from(members).where(eq(members.id, id));
    return member || undefined;
  }

  async getMemberByEmail(email: string): Promise<Member | undefined> {
    const [member] = await db.select().from(members).where(eq(members.email, email));
    return member || undefined;
  }

  async createMember(insertMember: InsertMember): Promise<Member> {
    const [member] = await db
      .insert(members)
      .values(insertMember)
      .returning();
    return member;
  }

  async updateMember(id: string, updates: Partial<InsertMember>): Promise<Member | undefined> {
    const [member] = await db
      .update(members)
      .set(updates)
      .where(eq(members.id, id))
      .returning();
    return member || undefined;
  }

  async deleteMember(id: string): Promise<boolean> {
    const result = await db.delete(members).where(eq(members.id, id));
    return result.rowCount > 0;
  }

  async getMembers(): Promise<MemberWithPlan[]> {
    const result = await db
      .select({
        id: members.id,
        firstName: members.firstName,
        lastName: members.lastName,
        email: members.email,
        phone: members.phone,
        membershipPlanId: members.membershipPlanId,
        membershipStartDate: members.membershipStartDate,
        membershipEndDate: members.membershipEndDate,
        status: members.status,
        joinDate: members.joinDate,
        emergencyContact: members.emergencyContact,
        emergencyPhone: members.emergencyPhone,
        membershipPlan: membershipPlans,
      })
      .from(members)
      .leftJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .orderBy(desc(members.joinDate));

    return result.map(row => ({
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      membershipPlanId: row.membershipPlanId,
      membershipStartDate: row.membershipStartDate,
      membershipEndDate: row.membershipEndDate,
      status: row.status,
      joinDate: row.joinDate,
      emergencyContact: row.emergencyContact,
      emergencyPhone: row.emergencyPhone,
      membershipPlan: row.membershipPlan || undefined,
    }));
  }

  async searchMembers(query: string): Promise<MemberWithPlan[]> {
    const result = await db
      .select({
        id: members.id,
        firstName: members.firstName,
        lastName: members.lastName,
        email: members.email,
        phone: members.phone,
        membershipPlanId: members.membershipPlanId,
        membershipStartDate: members.membershipStartDate,
        membershipEndDate: members.membershipEndDate,
        status: members.status,
        joinDate: members.joinDate,
        emergencyContact: members.emergencyContact,
        emergencyPhone: members.emergencyPhone,
        membershipPlan: membershipPlans,
      })
      .from(members)
      .leftJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .where(
        or(
          ilike(members.firstName, `%${query}%`),
          ilike(members.lastName, `%${query}%`),
          ilike(members.email, `%${query}%`)
        )
      );

    return result.map(row => ({
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      membershipPlanId: row.membershipPlanId,
      membershipStartDate: row.membershipStartDate,
      membershipEndDate: row.membershipEndDate,
      status: row.status,
      joinDate: row.joinDate,
      emergencyContact: row.emergencyContact,
      emergencyPhone: row.emergencyPhone,
      membershipPlan: row.membershipPlan || undefined,
    }));
  }

  async getMembersByStatus(status: string): Promise<MemberWithPlan[]> {
    const result = await db
      .select({
        id: members.id,
        firstName: members.firstName,
        lastName: members.lastName,
        email: members.email,
        phone: members.phone,
        membershipPlanId: members.membershipPlanId,
        membershipStartDate: members.membershipStartDate,
        membershipEndDate: members.membershipEndDate,
        status: members.status,
        joinDate: members.joinDate,
        emergencyContact: members.emergencyContact,
        emergencyPhone: members.emergencyPhone,
        membershipPlan: membershipPlans,
      })
      .from(members)
      .leftJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .where(eq(members.status, status));

    return result.map(row => ({
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      membershipPlanId: row.membershipPlanId,
      membershipStartDate: row.membershipStartDate,
      membershipEndDate: row.membershipEndDate,
      status: row.status,
      joinDate: row.joinDate,
      emergencyContact: row.emergencyContact,
      emergencyPhone: row.emergencyPhone,
      membershipPlan: row.membershipPlan || undefined,
    }));
  }

  // Membership plan operations
  async getMembershipPlan(id: string): Promise<MembershipPlan | undefined> {
    const [plan] = await db.select().from(membershipPlans).where(eq(membershipPlans.id, id));
    return plan || undefined;
  }

  async createMembershipPlan(insertPlan: InsertMembershipPlan): Promise<MembershipPlan> {
    const [plan] = await db
      .insert(membershipPlans)
      .values(insertPlan)
      .returning();
    return plan;
  }

  async updateMembershipPlan(id: string, updates: Partial<InsertMembershipPlan>): Promise<MembershipPlan | undefined> {
    const [plan] = await db
      .update(membershipPlans)
      .set(updates)
      .where(eq(membershipPlans.id, id))
      .returning();
    return plan || undefined;
  }

  async deleteMembershipPlan(id: string): Promise<boolean> {
    const result = await db.delete(membershipPlans).where(eq(membershipPlans.id, id));
    return result.rowCount > 0;
  }

  async getMembershipPlans(): Promise<MembershipPlan[]> {
    return await db.select().from(membershipPlans).where(eq(membershipPlans.isActive, true));
  }

  // Check-in operations
  async getCheckin(id: string): Promise<Checkin | undefined> {
    const [checkin] = await db.select().from(checkins).where(eq(checkins.id, id));
    return checkin || undefined;
  }

  async createCheckin(insertCheckin: InsertCheckin): Promise<Checkin> {
    const [checkin] = await db
      .insert(checkins)
      .values(insertCheckin)
      .returning();
    return checkin;
  }

  async checkOut(memberId: string): Promise<Checkin | undefined> {
    const [activeCheckin] = await db
      .select()
      .from(checkins)
      .where(
        and(
          eq(checkins.memberId, memberId),
          isNull(checkins.checkOutTime)
        )
      );

    if (!activeCheckin) return undefined;

    const [updatedCheckin] = await db
      .update(checkins)
      .set({ checkOutTime: new Date() })
      .where(eq(checkins.id, activeCheckin.id))
      .returning();

    return updatedCheckin;
  }

  async getActiveCheckins(): Promise<CheckinWithMember[]> {
    const result = await db
      .select({
        id: checkins.id,
        memberId: checkins.memberId,
        checkInTime: checkins.checkInTime,
        checkOutTime: checkins.checkOutTime,
        member: members,
      })
      .from(checkins)
      .innerJoin(members, eq(checkins.memberId, members.id))
      .where(isNull(checkins.checkOutTime))
      .orderBy(desc(checkins.checkInTime));

    return result.map(row => ({
      id: row.id,
      memberId: row.memberId,
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      member: row.member,
    }));
  }

  async getTodaysCheckins(): Promise<CheckinWithMember[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const result = await db
      .select({
        id: checkins.id,
        memberId: checkins.memberId,
        checkInTime: checkins.checkInTime,
        checkOutTime: checkins.checkOutTime,
        member: members,
      })
      .from(checkins)
      .innerJoin(members, eq(checkins.memberId, members.id))
      .where(
        and(
          gte(checkins.checkInTime, today),
          lte(checkins.checkInTime, tomorrow)
        )
      )
      .orderBy(desc(checkins.checkInTime));

    return result.map(row => ({
      id: row.id,
      memberId: row.memberId,
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      member: row.member,
    }));
  }

  async getCheckinHistory(memberId: string): Promise<Checkin[]> {
    return await db
      .select()
      .from(checkins)
      .where(eq(checkins.memberId, memberId))
      .orderBy(desc(checkins.checkInTime));
  }

  async getDashboardStats(): Promise<{
    totalMembers: number;
    activeToday: number;
    monthlyRevenue: number;
    expiringSoon: number;
  }> {
    // Get total members
    const [totalMembersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(members);
    const totalMembers = totalMembersResult.count;

    // Get active check-ins today
    const activeCheckins = await this.getActiveCheckins();
    const activeToday = activeCheckins.length;

    // Calculate monthly revenue
    const revenueResult = await db
      .select({
        price: membershipPlans.price,
      })
      .from(members)
      .innerJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .where(eq(members.status, "active"));

    const monthlyRevenue = revenueResult.reduce((sum, row) => {
      return sum + parseFloat(row.price);
    }, 0);

    // Count expiring soon (within 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    
    const [expiringSoonResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .where(
        and(
          lte(members.membershipEndDate, sevenDaysFromNow),
          eq(members.status, "active")
        )
      );
    const expiringSoon = expiringSoonResult.count;

    return {
      totalMembers,
      activeToday,
      monthlyRevenue,
      expiringSoon,
    };
  }

  // Authentication methods
  async authenticateEmployee(username: string, password: string): Promise<Employee | null> {
    const [employee] = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.username, username),
          eq(employees.isActive, true)
        )
      );

    if (!employee) return null;

    const isValidPassword = await bcrypt.compare(password, employee.passwordHash);
    if (!isValidPassword) return null;

    return employee;
  }

  async createEmployeeSession(employeeId: string): Promise<EmployeeSession> {
    // Generate a random session token
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const [session] = await db
      .insert(employeeSessions)
      .values({
        employeeId,
        token,
        expiresAt,
      })
      .returning();

    return session;
  }

  async validateEmployeeSession(token: string): Promise<Employee | null> {
    const [session] = await db
      .select({
        session: employeeSessions,
        employee: employees,
      })
      .from(employeeSessions)
      .innerJoin(employees, eq(employeeSessions.employeeId, employees.id))
      .where(
        and(
          eq(employeeSessions.token, token),
          gte(employeeSessions.expiresAt, new Date()),
          eq(employees.isActive, true)
        )
      );

    if (!session) return null;

    return session.employee;
  }

  async revokeEmployeeSession(token: string): Promise<boolean> {
    const result = await db
      .delete(employeeSessions)
      .where(eq(employeeSessions.token, token));

    return result.rowCount > 0;
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const passwordHash = await bcrypt.hash(insertEmployee.password, 10);
    
    const [employee] = await db
      .insert(employees)
      .values({
        ...insertEmployee,
        passwordHash,
      })
      .returning();

    return employee;
  }

  async getEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).where(eq(employees.isActive, true));
  }

  // Reports
  async getMembershipReport(startDate?: Date, endDate?: Date): Promise<{
    totalMembers: number;
    newMembersThisPeriod: number;
    membersByPlan: { planName: string; count: number; revenue: number }[];
    revenueByMonth: { month: string; revenue: number }[];
  }> {
    const now = new Date();
    const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth() - 6, 1);
    const defaultEndDate = endDate || new Date();

    // Total members
    const [totalMembersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(members);
    const totalMembers = totalMembersResult.count;

    // New members in period
    const [newMembersResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .where(
        and(
          gte(members.joinDate, defaultStartDate),
          lte(members.joinDate, defaultEndDate)
        )
      );
    const newMembersThisPeriod = newMembersResult.count;

    // Members by plan
    const membersByPlanResult = await db
      .select({
        planName: membershipPlans.name,
        count: sql<number>`count(*)::int`,
        revenue: sql<number>`sum(${membershipPlans.price}::decimal)::decimal`,
      })
      .from(members)
      .innerJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .where(eq(members.status, "active"))
      .groupBy(membershipPlans.id, membershipPlans.name);

    const membersByPlan = membersByPlanResult.map(row => ({
      planName: row.planName,
      count: row.count,
      revenue: parseFloat(row.revenue.toString()),
    }));

    // Revenue by month (last 6 months)
    const revenueByMonthResult = await db
      .select({
        month: sql<string>`to_char(${members.joinDate}, 'YYYY-MM')`,
        revenue: sql<number>`sum(${membershipPlans.price}::decimal)::decimal`,
      })
      .from(members)
      .innerJoin(membershipPlans, eq(members.membershipPlanId, membershipPlans.id))
      .where(
        and(
          gte(members.joinDate, defaultStartDate),
          lte(members.joinDate, defaultEndDate),
          eq(members.status, "active")
        )
      )
      .groupBy(sql`to_char(${members.joinDate}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${members.joinDate}, 'YYYY-MM')`);

    const revenueByMonth = revenueByMonthResult.map(row => ({
      month: row.month,
      revenue: parseFloat(row.revenue.toString()),
    }));

    return {
      totalMembers,
      newMembersThisPeriod,
      membersByPlan,
      revenueByMonth,
    };
  }

  async getAttendanceReport(startDate?: Date, endDate?: Date): Promise<{
    totalVisits: number;
    averageVisitsPerDay: number;
    peakHours: { hour: number; visits: number }[];
    topMembers: { member: Member; visits: number }[];
  }> {
    const now = new Date();
    const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const defaultEndDate = endDate || new Date();

    // Total visits
    const [totalVisitsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(checkins)
      .where(
        and(
          gte(checkins.checkInTime, defaultStartDate),
          lte(checkins.checkInTime, defaultEndDate)
        )
      );
    const totalVisits = totalVisitsResult.count;

    // Average visits per day
    const daysDiff = Math.ceil((defaultEndDate.getTime() - defaultStartDate.getTime()) / (1000 * 60 * 60 * 24));
    const averageVisitsPerDay = totalVisits / daysDiff;

    // Peak hours
    const peakHoursResult = await db
      .select({
        hour: sql<number>`extract(hour from ${checkins.checkInTime})::int`,
        visits: sql<number>`count(*)::int`,
      })
      .from(checkins)
      .where(
        and(
          gte(checkins.checkInTime, defaultStartDate),
          lte(checkins.checkInTime, defaultEndDate)
        )
      )
      .groupBy(sql`extract(hour from ${checkins.checkInTime})`)
      .orderBy(sql`count(*) desc`)
      .limit(10);

    const peakHours = peakHoursResult.map(row => ({
      hour: row.hour,
      visits: row.visits,
    }));

    // Top members by visits
    const topMembersResult = await db
      .select({
        member: members,
        visits: sql<number>`count(*)::int`,
      })
      .from(checkins)
      .innerJoin(members, eq(checkins.memberId, members.id))
      .where(
        and(
          gte(checkins.checkInTime, defaultStartDate),
          lte(checkins.checkInTime, defaultEndDate)
        )
      )
      .groupBy(members.id)
      .orderBy(sql`count(*) desc`)
      .limit(10);

    const topMembers = topMembersResult.map(row => ({
      member: row.member,
      visits: row.visits,
    }));

    return {
      totalVisits,
      averageVisitsPerDay: Math.round(averageVisitsPerDay * 100) / 100,
      peakHours,
      topMembers,
    };
  }

  // Payment operations
  async getPayment(id: string): Promise<Payment | undefined> {
    const [payment] = await db.select().from(payments).where(eq(payments.id, id));
    return payment;
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [result] = await db.insert(payments).values(payment).returning();
    
    // Create notification for payment
    await this.createNotification({
      title: "Payment Processed",
      message: `Payment of $${payment.amount} has been processed successfully`,
      type: "payment",
      priority: "medium",
      targetUserId: payment.processedBy,
      targetUserType: "employee",
      relatedEntityId: result.id,
      relatedEntityType: "payment",
      createdBy: payment.processedBy,
    });

    return result;
  }

  async getPayments(): Promise<PaymentWithDetails[]> {
    const results = await db
      .select({
        payment: payments,
        member: members,
        membershipPlan: membershipPlans,
        processedByEmployee: employees,
      })
      .from(payments)
      .innerJoin(members, eq(payments.memberId, members.id))
      .leftJoin(membershipPlans, eq(payments.membershipPlanId, membershipPlans.id))
      .innerJoin(employees, eq(payments.processedBy, employees.id))
      .orderBy(desc(payments.paymentDate));

    return results.map(row => ({
      ...row.payment,
      member: row.member,
      membershipPlan: row.membershipPlan || undefined,
      processedByEmployee: row.processedByEmployee,
    }));
  }

  async getMemberPayments(memberId: string): Promise<PaymentWithDetails[]> {
    const results = await db
      .select({
        payment: payments,
        member: members,
        membershipPlan: membershipPlans,
        processedByEmployee: employees,
      })
      .from(payments)
      .innerJoin(members, eq(payments.memberId, members.id))
      .leftJoin(membershipPlans, eq(payments.membershipPlanId, membershipPlans.id))
      .innerJoin(employees, eq(payments.processedBy, employees.id))
      .where(eq(payments.memberId, memberId))
      .orderBy(desc(payments.paymentDate));

    return results.map(row => ({
      ...row.payment,
      member: row.member,
      membershipPlan: row.membershipPlan || undefined,
      processedByEmployee: row.processedByEmployee,
    }));
  }

  async getPaymentsByDateRange(startDate: Date, endDate: Date): Promise<PaymentWithDetails[]> {
    const results = await db
      .select({
        payment: payments,
        member: members,
        membershipPlan: membershipPlans,
        processedByEmployee: employees,
      })
      .from(payments)
      .innerJoin(members, eq(payments.memberId, members.id))
      .leftJoin(membershipPlans, eq(payments.membershipPlanId, membershipPlans.id))
      .innerJoin(employees, eq(payments.processedBy, employees.id))
      .where(
        and(
          gte(payments.paymentDate, startDate),
          lte(payments.paymentDate, endDate)
        )
      )
      .orderBy(desc(payments.paymentDate));

    return results.map(row => ({
      ...row.payment,
      member: row.member,
      membershipPlan: row.membershipPlan || undefined,
      processedByEmployee: row.processedByEmployee,
    }));
  }

  async updatePaymentStatus(id: string, status: string): Promise<Payment | undefined> {
    const [result] = await db
      .update(payments)
      .set({ paymentStatus: status })
      .where(eq(payments.id, id))
      .returning();

    if (result) {
      // Create notification for status change
      await this.createNotification({
        title: "Payment Status Updated",
        message: `Payment status has been changed to: ${status}`,
        type: "payment",
        priority: "medium",
        targetUserId: result.processedBy,
        targetUserType: "employee",
        relatedEntityId: result.id,
        relatedEntityType: "payment",
        createdBy: result.processedBy,
      });
    }

    return result;
  }

  // Notification operations
  async getNotification(id: string): Promise<Notification | undefined> {
    const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
    return notification;
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [result] = await db.insert(notifications).values(notification).returning();
    return result;
  }

  async getNotifications(targetUserId?: string, unreadOnly?: boolean): Promise<NotificationWithEmployee[]> {
    const conditions = [];

    if (targetUserId) {
      conditions.push(
        or(
          eq(notifications.targetUserId, targetUserId),
          isNull(notifications.targetUserId) // broadcast notifications
        )
      );
    }

    if (unreadOnly) {
      conditions.push(eq(notifications.isRead, false));
    }

    const results = await db
      .select({
        notification: notifications,
        createdByEmployee: employees,
      })
      .from(notifications)
      .leftJoin(employees, eq(notifications.createdBy, employees.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(notifications.createdAt));

    return results.map(row => ({
      ...row.notification,
      createdByEmployee: row.createdByEmployee || undefined,
    }));
  }

  async markNotificationAsRead(id: string): Promise<Notification | undefined> {
    const [result] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();

    return result;
  }

  async markAllNotificationsAsRead(targetUserId: string): Promise<boolean> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        or(
          eq(notifications.targetUserId, targetUserId),
          isNull(notifications.targetUserId)
        )
      );

    return true;
  }

  async deleteExpiredNotifications(): Promise<boolean> {
    const now = new Date();
    await db
      .delete(notifications)
      .where(
        and(
          isNotNull(notifications.expiresAt),
          lte(notifications.expiresAt, now)
        )
      );

    return true;
  }
}

export const storage = new DatabaseStorage();
