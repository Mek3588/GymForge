import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  Dumbbell, 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  LogIn, 
  BarChart3, 
  Settings,
  LogOut 
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Members", href: "/members", icon: Users },
  { name: "Memberships", href: "/memberships", icon: CreditCard },
  { name: "Check-in/Out", href: "/checkin", icon: LogIn },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { employee, logout } = useAuth();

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
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center p-3 rounded-lg transition-colors font-medium",
                    isActive
                      ? "bg-primary text-white"
                      : "text-gray-300 hover:text-white hover:bg-blue-700"
                  )}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  <span>{item.name}</span>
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
