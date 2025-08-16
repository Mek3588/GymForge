import { Card, CardContent } from "@/components/ui/card";
import { Users, LogIn, DollarSign, AlertTriangle, TrendingUp, Clock } from "lucide-react";

interface StatsCardsProps {
  stats: {
    totalMembers: number;
    activeToday: number;
    monthlyRevenue: number;
    expiringSoon: number;
  };
}

export default function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card className="bg-white border border-gray-100">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Members</p>
              <p className="text-3xl font-roboto font-bold text-text-primary mt-2">
                {stats.totalMembers}
              </p>
              <p className="text-sm text-success mt-1">
                <TrendingUp className="w-3 h-3 inline mr-1" />
                +12 this month
              </p>
            </div>
            <div className="bg-primary/10 p-3 rounded-lg">
              <Users className="text-primary text-xl" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border border-gray-100">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Today</p>
              <p className="text-3xl font-roboto font-bold text-text-primary mt-2">
                {stats.activeToday}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                <Clock className="w-3 h-3 inline mr-1" />
                Currently checked in
              </p>
            </div>
            <div className="bg-success/10 p-3 rounded-lg">
              <LogIn className="text-success text-xl" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border border-gray-100">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
              <p className="text-3xl font-roboto font-bold text-text-primary mt-2">
                ${stats.monthlyRevenue.toLocaleString()}
              </p>
              <p className="text-sm text-success mt-1">
                <TrendingUp className="w-3 h-3 inline mr-1" />
                +8.5% vs last month
              </p>
            </div>
            <div className="bg-secondary/10 p-3 rounded-lg">
              <DollarSign className="text-secondary text-xl" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white border border-gray-100">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
              <p className="text-3xl font-roboto font-bold text-destructive mt-2">
                {stats.expiringSoon}
              </p>
              <p className="text-sm text-destructive mt-1">
                <AlertTriangle className="w-3 h-3 inline mr-1" />
                Need renewal
              </p>
            </div>
            <div className="bg-destructive/10 p-3 rounded-lg">
              <AlertTriangle className="text-destructive text-xl" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
