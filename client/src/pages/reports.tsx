import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar,
  Download,
  Eye
} from "lucide-react";

export default function Reports() {
  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const reportCards = [
    {
      title: "Monthly Revenue Report",
      description: "Detailed breakdown of membership fees and payments",
      icon: DollarSign,
      value: stats ? `$${stats.monthlyRevenue.toLocaleString()}` : "$0",
      change: "+8.5% vs last month",
      changeType: "positive" as const,
    },
    {
      title: "Member Growth Analysis",
      description: "Track new registrations and membership trends",
      icon: Users,
      value: stats?.totalMembers.toString() || "0",
      change: "+12 new members",
      changeType: "positive" as const,
    },
    {
      title: "Attendance Analytics",
      description: "Daily, weekly, and monthly attendance patterns",
      icon: BarChart3,
      value: stats?.activeToday.toString() || "0",
      change: "Peak at 6-7 PM",
      changeType: "neutral" as const,
    },
    {
      title: "Retention Rate",
      description: "Member retention and churn analysis",
      icon: TrendingUp,
      value: "87.3%",
      change: "+2.1% this quarter",
      changeType: "positive" as const,
    },
  ];

  const quickReports = [
    {
      name: "Daily Check-in Report",
      description: "Today's member activity and gym usage",
      period: "Today",
      status: "ready",
    },
    {
      name: "Weekly Revenue Summary",
      description: "Payment collections and outstanding dues",
      period: "This Week",
      status: "ready",
    },
    {
      name: "Monthly Membership Report",
      description: "New signups, renewals, and cancellations",
      period: "This Month",
      status: "ready",
    },
    {
      name: "Expiring Memberships",
      description: "Members whose memberships expire soon",
      period: "Next 30 Days",
      status: "attention",
    },
    {
      name: "Equipment Usage Analytics",
      description: "Most popular equipment and peak usage times",
      period: "Last 30 Days",
      status: "ready",
    },
    {
      name: "Financial Performance",
      description: "Revenue trends and financial health metrics",
      period: "YTD",
      status: "ready",
    },
  ];

  return (
    <>
      <Header
        title="Reports & Analytics"
        description="Track gym performance with detailed insights and analytics"
      />

      <div className="p-6 space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {reportCards.map((report) => {
            const Icon = report.icon;
            return (
              <Card key={report.title}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Icon className="h-8 w-8 text-primary" />
                    <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="font-roboto font-semibold text-text-primary">{report.title}</h3>
                    <p className="text-2xl font-roboto font-bold text-text-primary">{report.value}</p>
                    <p className={`text-sm flex items-center ${
                      report.changeType === "positive" 
                        ? "text-success" 
                        : report.changeType === "negative" 
                        ? "text-destructive" 
                        : "text-gray-600"
                    }`}>
                      {report.changeType === "positive" && <TrendingUp className="h-3 w-3 mr-1" />}
                      {report.change}
                    </p>
                    <p className="text-xs text-gray-600 mt-2">{report.description}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Reports */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex justify-between items-center">
              <CardTitle>Quick Reports</CardTitle>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickReports.map((report) => (
                <Card key={report.name} className="border border-gray-200 hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium text-text-primary mb-1">{report.name}</h4>
                        <p className="text-sm text-gray-600 mb-2">{report.description}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            {report.period}
                          </span>
                          <Badge 
                            variant={report.status === "attention" ? "destructive" : "default"}
                            className="text-xs"
                          >
                            {report.status === "attention" ? "Needs Attention" : "Ready"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Eye className="h-3 w-3 mr-1" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Download className="h-3 w-3 mr-1" />
                        Export
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Charts Placeholder */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Member Activity Trends</CardTitle>
              <p className="text-sm text-gray-600">Daily check-ins over the last 30 days</p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Chart visualization would go here</p>
                  <p className="text-xs">Shows daily check-in patterns and trends</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Revenue Growth</CardTitle>
              <p className="text-sm text-gray-600">Monthly revenue comparison</p>
            </CardHeader>
            <CardContent className="p-6">
              <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Revenue chart would go here</p>
                  <p className="text-xs">Tracks monthly revenue growth trends</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics */}
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Detailed Analytics</CardTitle>
            <p className="text-sm text-gray-600">Comprehensive gym performance metrics</p>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-2xl font-roboto font-bold text-text-primary mb-1">
                  73.2%
                </div>
                <p className="text-sm text-gray-600 mb-1">Average Utilization</p>
                <p className="text-xs text-success">+5.3% from last month</p>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-roboto font-bold text-text-primary mb-1">
                  4.2
                </div>
                <p className="text-sm text-gray-600 mb-1">Avg. Sessions/Member</p>
                <p className="text-xs text-success">+0.8 from last month</p>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-roboto font-bold text-text-primary mb-1">
                  1h 37m
                </div>
                <p className="text-sm text-gray-600 mb-1">Avg. Session Duration</p>
                <p className="text-xs text-gray-600">+14min from last month</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
