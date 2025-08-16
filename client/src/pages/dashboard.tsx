import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import StatsCards from "@/components/stats-cards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  UserPlus, 
  QrCode, 
  CreditCard, 
  AlertCircle,
  ChevronRight,
  Activity
} from "lucide-react";
import { type CheckinWithMember } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    refetchInterval: 30000, // Update every 30 seconds
  });

  const { data: recentCheckins = [], isLoading: checkinsLoading } = useQuery<CheckinWithMember[]>({
    queryKey: ["/api/checkins/today"],
    refetchInterval: 10000, // Update every 10 seconds
  });

  const { data: activeCheckins = [] } = useQuery<CheckinWithMember[]>({
    queryKey: ["/api/checkins/active"],
    refetchInterval: 10000,
  });

  if (statsLoading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <>
      <Header
        title="Dashboard"
        description="Welcome back! Here's what's happening at your gym today."
        onSearch={(query) => console.log("Search:", query)}
        onAddClick={() => console.log("Add member clicked")}
        addButtonText="Add Member"
      />

      <div className="p-6 space-y-6">
        {stats && <StatsCards stats={stats} />}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="border-b">
                <div className="flex justify-between items-center">
                  <CardTitle>Recent Check-ins</CardTitle>
                  <Button variant="ghost" className="text-primary hover:text-primary/80">
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {checkinsLoading ? (
                  <div className="space-y-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                          <div className="w-12 h-12 bg-gray-200 rounded-full" />
                          <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                            <div className="h-3 bg-gray-200 rounded w-1/3" />
                          </div>
                          <div className="w-20 h-3 bg-gray-200 rounded" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : recentCheckins.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No check-ins today yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentCheckins.slice(0, 5).map((checkin) => (
                      <div key={checkin.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <Avatar>
                            <AvatarFallback>
                              {checkin.member.firstName[0]}{checkin.member.lastName[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-text-primary">
                              {checkin.member.firstName} {checkin.member.lastName}
                            </p>
                            <p className="text-sm text-gray-600">
                              {checkin.member.email}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={checkin.checkOutTime ? "secondary" : "default"}>
                            {checkin.checkOutTime ? "Checked Out" : "Checked In"}
                          </Badge>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDistanceToNow(new Date(checkin.checkInTime), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div>
            <Card>
              <CardHeader className="border-b">
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <Button className="w-full flex items-center justify-between p-4 h-auto bg-primary/10 hover:bg-primary/20 text-left border-0 group">
                  <div className="flex items-center space-x-3">
                    <UserPlus className="text-primary" />
                    <span className="font-medium text-text-primary">Add New Member</span>
                  </div>
                  <ChevronRight className="text-primary group-hover:translate-x-1 transition-transform" />
                </Button>

                <Button className="w-full flex items-center justify-between p-4 h-auto bg-secondary/10 hover:bg-secondary/20 text-left border-0 group">
                  <div className="flex items-center space-x-3">
                    <QrCode className="text-secondary" />
                    <span className="font-medium text-text-primary">Quick Check-in</span>
                  </div>
                  <ChevronRight className="text-secondary group-hover:translate-x-1 transition-transform" />
                </Button>

                <Button className="w-full flex items-center justify-between p-4 h-auto bg-success/10 hover:bg-success/20 text-left border-0 group">
                  <div className="flex items-center space-x-3">
                    <CreditCard className="text-success" />
                    <span className="font-medium text-text-primary">Process Payment</span>
                  </div>
                  <ChevronRight className="text-success group-hover:translate-x-1 transition-transform" />
                </Button>

                <Button className="w-full flex items-center justify-between p-4 h-auto bg-destructive/10 hover:bg-destructive/20 text-left border-0 group">
                  <div className="flex items-center space-x-3">
                    <AlertCircle className="text-destructive" />
                    <span className="font-medium text-text-primary">Expiring Members</span>
                  </div>
                  <ChevronRight className="text-destructive group-hover:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>

            {/* Today's Activity Summary */}
            <Card className="mt-6">
              <CardHeader className="border-b">
                <CardTitle>Today's Activity</CardTitle>
                <p className="text-gray-600 text-sm">Real-time gym occupancy</p>
              </CardHeader>
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <div className="text-4xl font-roboto font-bold text-text-primary mb-2">
                    {activeCheckins.length}
                  </div>
                  <p className="text-gray-600 text-sm">Currently in gym</p>
                  <div className="mt-4 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((activeCheckins.length / 200) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {Math.round((activeCheckins.length / 200) * 100)}% capacity (200 max)
                  </p>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-medium text-text-primary">Total Check-ins Today</span>
                    <span className="text-lg font-roboto font-bold text-success">
                      {recentCheckins.length}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-text-primary">Peak Hour</span>
                    <span className="text-sm font-medium text-secondary">6:00 - 7:00 PM</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                    <span className="text-sm font-medium text-text-primary">Average Visit Duration</span>
                    <span className="text-sm font-medium text-primary">1h 23m</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
