import { 
  type Member, 
  type InsertMember, 
  type MembershipPlan, 
  type InsertMembershipPlan,
  type Checkin,
  type InsertCheckin,
  type MemberWithPlan,
  type CheckinWithMember,
  members,
  membershipPlans,
  checkins
} from "@shared/schema";
import { db } from "./db";
import { eq, and, isNull, gte, lte, or, ilike, desc, sql } from "drizzle-orm";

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
}

export const storage = new DatabaseStorage();
