import { 
  type Member, 
  type InsertMember, 
  type MembershipPlan, 
  type InsertMembershipPlan,
  type Checkin,
  type InsertCheckin,
  type MemberWithPlan,
  type CheckinWithMember
} from "@shared/schema";
import { randomUUID } from "crypto";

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

export class MemStorage implements IStorage {
  private members: Map<string, Member>;
  private membershipPlans: Map<string, MembershipPlan>;
  private checkins: Map<string, Checkin>;

  constructor() {
    this.members = new Map();
    this.membershipPlans = new Map();
    this.checkins = new Map();
    
    // Initialize with some sample data
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Create sample membership plans
    const basicPlan: MembershipPlan = {
      id: "basic-monthly",
      name: "Basic Monthly",
      description: "Perfect for beginners",
      price: "49.00",
      duration: 30,
      features: ["Access to gym equipment", "Locker room access", "1 guest pass per month"],
      isActive: true,
    };

    const premiumPlan: MembershipPlan = {
      id: "premium-monthly", 
      name: "Premium Monthly",
      description: "Enhanced experience",
      price: "79.00",
      duration: 30,
      features: ["All Basic features", "Group fitness classes", "Nutrition consultation", "3 guest passes per month"],
      isActive: true,
    };

    const vipPlan: MembershipPlan = {
      id: "vip-annual",
      name: "VIP Annual", 
      description: "Ultimate experience",
      price: "999.00",
      duration: 365,
      features: ["All Premium features", "Personal training sessions", "Priority booking", "Unlimited guest passes"],
      isActive: true,
    };

    this.membershipPlans.set(basicPlan.id, basicPlan);
    this.membershipPlans.set(premiumPlan.id, premiumPlan);
    this.membershipPlans.set(vipPlan.id, vipPlan);
  }

  // Member operations
  async getMember(id: string): Promise<Member | undefined> {
    return this.members.get(id);
  }

  async getMemberByEmail(email: string): Promise<Member | undefined> {
    return Array.from(this.members.values()).find(member => member.email === email);
  }

  async createMember(insertMember: InsertMember): Promise<Member> {
    const id = randomUUID();
    const member: Member = { 
      ...insertMember, 
      id, 
      joinDate: new Date(),
    };
    this.members.set(id, member);
    return member;
  }

  async updateMember(id: string, updates: Partial<InsertMember>): Promise<Member | undefined> {
    const member = this.members.get(id);
    if (!member) return undefined;
    
    const updatedMember = { ...member, ...updates };
    this.members.set(id, updatedMember);
    return updatedMember;
  }

  async deleteMember(id: string): Promise<boolean> {
    return this.members.delete(id);
  }

  async getMembers(): Promise<MemberWithPlan[]> {
    const members = Array.from(this.members.values());
    return members.map(member => ({
      ...member,
      membershipPlan: member.membershipPlanId ? this.membershipPlans.get(member.membershipPlanId) : undefined
    }));
  }

  async searchMembers(query: string): Promise<MemberWithPlan[]> {
    const allMembers = await this.getMembers();
    const lowerQuery = query.toLowerCase();
    return allMembers.filter(member => 
      member.firstName.toLowerCase().includes(lowerQuery) ||
      member.lastName.toLowerCase().includes(lowerQuery) ||
      member.email.toLowerCase().includes(lowerQuery)
    );
  }

  async getMembersByStatus(status: string): Promise<MemberWithPlan[]> {
    const allMembers = await this.getMembers();
    return allMembers.filter(member => member.status === status);
  }

  // Membership plan operations
  async getMembershipPlan(id: string): Promise<MembershipPlan | undefined> {
    return this.membershipPlans.get(id);
  }

  async createMembershipPlan(insertPlan: InsertMembershipPlan): Promise<MembershipPlan> {
    const id = randomUUID();
    const plan: MembershipPlan = { ...insertPlan, id };
    this.membershipPlans.set(id, plan);
    return plan;
  }

  async updateMembershipPlan(id: string, updates: Partial<InsertMembershipPlan>): Promise<MembershipPlan | undefined> {
    const plan = this.membershipPlans.get(id);
    if (!plan) return undefined;
    
    const updatedPlan = { ...plan, ...updates };
    this.membershipPlans.set(id, updatedPlan);
    return updatedPlan;
  }

  async deleteMembershipPlan(id: string): Promise<boolean> {
    return this.membershipPlans.delete(id);
  }

  async getMembershipPlans(): Promise<MembershipPlan[]> {
    return Array.from(this.membershipPlans.values()).filter(plan => plan.isActive);
  }

  // Check-in operations
  async getCheckin(id: string): Promise<Checkin | undefined> {
    return this.checkins.get(id);
  }

  async createCheckin(insertCheckin: InsertCheckin): Promise<Checkin> {
    const id = randomUUID();
    const checkin: Checkin = { 
      ...insertCheckin, 
      id, 
      checkInTime: new Date(),
    };
    this.checkins.set(id, checkin);
    return checkin;
  }

  async checkOut(memberId: string): Promise<Checkin | undefined> {
    // Find active checkin for this member
    const activeCheckin = Array.from(this.checkins.values())
      .find(checkin => checkin.memberId === memberId && !checkin.checkOutTime);
    
    if (!activeCheckin) return undefined;
    
    const updatedCheckin = { ...activeCheckin, checkOutTime: new Date() };
    this.checkins.set(activeCheckin.id, updatedCheckin);
    return updatedCheckin;
  }

  async getActiveCheckins(): Promise<CheckinWithMember[]> {
    const activeCheckins = Array.from(this.checkins.values())
      .filter(checkin => !checkin.checkOutTime);
    
    const result: CheckinWithMember[] = [];
    for (const checkin of activeCheckins) {
      const member = this.members.get(checkin.memberId);
      if (member) {
        result.push({ ...checkin, member });
      }
    }
    return result;
  }

  async getTodaysCheckins(): Promise<CheckinWithMember[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysCheckins = Array.from(this.checkins.values())
      .filter(checkin => checkin.checkInTime >= today && checkin.checkInTime < tomorrow);
    
    const result: CheckinWithMember[] = [];
    for (const checkin of todaysCheckins) {
      const member = this.members.get(checkin.memberId);
      if (member) {
        result.push({ ...checkin, member });
      }
    }
    return result.sort((a, b) => b.checkInTime.getTime() - a.checkInTime.getTime());
  }

  async getCheckinHistory(memberId: string): Promise<Checkin[]> {
    return Array.from(this.checkins.values())
      .filter(checkin => checkin.memberId === memberId)
      .sort((a, b) => b.checkInTime.getTime() - a.checkInTime.getTime());
  }

  async getDashboardStats(): Promise<{
    totalMembers: number;
    activeToday: number;
    monthlyRevenue: number;
    expiringSoon: number;
  }> {
    const totalMembers = this.members.size;
    const activeCheckins = await this.getActiveCheckins();
    const activeToday = activeCheckins.length;

    // Calculate monthly revenue (simplified)
    const activeMembers = Array.from(this.members.values()).filter(m => m.status === "active");
    const monthlyRevenue = activeMembers.reduce((sum, member) => {
      if (member.membershipPlanId) {
        const plan = this.membershipPlans.get(member.membershipPlanId);
        if (plan) {
          return sum + parseFloat(plan.price);
        }
      }
      return sum;
    }, 0);

    // Count expiring soon (within 7 days)
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    
    const expiringSoon = Array.from(this.members.values())
      .filter(member => 
        member.membershipEndDate && 
        member.membershipEndDate <= sevenDaysFromNow &&
        member.status === "active"
      ).length;

    return {
      totalMembers,
      activeToday,
      monthlyRevenue,
      expiringSoon,
    };
  }
}

export const storage = new MemStorage();
