import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { 
  Dumbbell, 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  LogIn, 
  BarChart3, 
  Settings,
  LogOut,
  DollarSign,
  Bell,
  MessageCircle
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Members", href: "/members", icon: Users },
  { name: "Memberships", href: "/memberships", icon: CreditCard },
  { name: "Check-in/Out", href: "/checkin", icon: LogIn },
  { name: "Payments", href: "/payments", icon: DollarSign },
  { name: "SMS Marketing", href: "/sms-marketing", icon: MessageCircle },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { employee, logout } = useAuth();

  // Fetch unread notification count
  const { data: unreadNotifications = [] } = useQuery({
    queryKey: ["/api/notifications", { unread: true }],
    queryFn: () => apiRequest("/api/notifications?unread=true"),
    retry: false,
    enabled: !!employee,
  });

  const handleLogout = async () => {
    await logout();
  };

  return (
    <aside className="w-64 bg-secondary shadow-lg fixed h-full z-10">
      <div className="flex flex-col h-full">
        <div className="p-6">
          <div className="flex items-center mb-8">
            <Dumbbell className="text-primary text-2xl mr-3" />
            <h1 className="text-white font-roboto font-bold text-xl">FitGym Pro</h1>
          </div>
          
          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              const isNotifications = item.href === "/notifications";
              const unreadCount = unreadNotifications.length;
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-lg transition-colors font-medium",
                    isActive
                      ? "bg-primary text-white"
                      : "text-gray-300 hover:text-white hover:bg-blue-700"
                  )}
                >
                  <div className="flex items-center">
                    <Icon className="w-5 h-5 mr-3" />
                    <span>{item.name}</span>
                  </div>
                  {isNotifications && unreadCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="ml-2 px-2 py-1 text-xs min-w-[20px] h-5 flex items-center justify-center"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        
        {/* User Info and Logout at bottom */}
        <div className="mt-auto p-6 border-t border-gray-700">
          <div className="text-gray-300 text-sm mb-3">
            <div className="font-medium">{employee?.firstName} {employee?.lastName}</div>
            <div className="text-gray-400">{employee?.role}</div>
          </div>
          <Button
            onClick={handleLogout}
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-300 hover:text-white hover:bg-red-600"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
    </aside>
  );
}
