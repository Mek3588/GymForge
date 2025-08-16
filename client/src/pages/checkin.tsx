import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { QrCode, Camera, Search, Activity } from "lucide-react";
import { type CheckinWithMember, type MemberWithPlan } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Checkin() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMember, setSelectedMember] = useState<MemberWithPlan | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: activeCheckins = [], isLoading: activeLoading } = useQuery<CheckinWithMember[]>({
    queryKey: ["/api/checkins/active"],
    refetchInterval: 5000,
  });

  const { data: todaysCheckins = [], isLoading: todayLoading } = useQuery<CheckinWithMember[]>({
    queryKey: ["/api/checkins/today"],
    refetchInterval: 10000,
  });

  const { data: searchResults = [], isLoading: searchLoading } = useQuery<MemberWithPlan[]>({
    queryKey: ["/api/members", searchQuery],
    enabled: searchQuery.length > 2,
    queryFn: async () => {
      const response = await fetch(`/api/members?search=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error("Failed to search members");
      return response.json();
    },
  });

  const checkinMutation = useMutation({
    mutationFn: (memberId: string) =>
      apiRequest("POST", "/api/checkins", { memberId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/checkins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Member checked in successfully" });
      setSearchQuery("");
      setSelectedMember(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Check-in failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: (memberId: string) =>
      apiRequest("POST", `/api/checkins/checkout/${memberId}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/checkins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Member checked out successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Check-out failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleMemberSelect = (member: MemberWithPlan) => {
    setSelectedMember(member);
    setSearchQuery(`${member.firstName} ${member.lastName}`);
  };

  const handleCheckin = () => {
    if (selectedMember) {
      checkinMutation.mutate(selectedMember.id);
    }
  };

  const handleCheckout = (memberId: string) => {
    checkoutMutation.mutate(memberId);
  };

  return (
    <>
      <Header
        title="Check-in/Out System"
        description="Manage gym member check-ins and track daily attendance"
      />

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Check-in */}
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Quick Check-in</CardTitle>
              <p className="text-gray-600 text-sm">Scan member ID or search by name</p>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="text-center py-8">
                <div className="w-32 h-32 bg-gray-100 rounded-lg mx-auto flex items-center justify-center mb-4">
                  <QrCode className="h-16 w-16 text-gray-400" />
                </div>
                <p className="text-gray-600 text-sm mb-4">Point camera at member QR code</p>
                <Button className="bg-primary text-white hover:bg-primary/90">
                  <Camera className="w-4 h-4 mr-2" />
                  Start Scanner
                </Button>
              </div>
              
              <div className="border-t pt-6 space-y-4">
                <div className="relative">
                  <Input
                    placeholder="Enter member ID or search by name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-3 focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                  <Search className="absolute left-3 top-4 h-4 w-4 text-gray-400" />
                </div>

                {/* Search Results */}
                {searchQuery.length > 2 && (
                  <div className="bg-white border rounded-lg max-h-60 overflow-y-auto">
                    {searchLoading ? (
                      <div className="p-4 text-center text-gray-500">Searching...</div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">No members found</div>
                    ) : (
                      <div className="space-y-1">
                        {searchResults.map((member) => (
                          <button
                            key={member.id}
                            onClick={() => handleMemberSelect(member)}
                            className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 text-left"
                          >
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">
                                {member.firstName[0]}{member.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="font-medium text-sm text-text-primary">
                                {member.firstName} {member.lastName}
                              </div>
                              <div className="text-xs text-gray-500">{member.email}</div>
                            </div>
                            <Badge variant={member.status === "active" ? "default" : "secondary"}>
                              {member.status}
                            </Badge>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <Button
                  onClick={handleCheckin}
                  disabled={!selectedMember || checkinMutation.isPending}
                  className="w-full bg-secondary text-white hover:bg-secondary/90 py-3"
                >
                  {checkinMutation.isPending ? "Checking in..." : "Manual Check-in"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Today's Activity */}
          <Card>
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
                    {todaysCheckins.length}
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

        {/* Currently Checked In */}
        <Card className="mt-6">
          <CardHeader className="border-b">
            <div className="flex justify-between items-center">
              <CardTitle>Currently Checked In</CardTitle>
              <Badge variant="outline" className="text-primary border-primary">
                {activeCheckins.length} members
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {activeLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                      <div className="w-12 h-12 bg-gray-200 rounded-full" />
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                        <div className="h-3 bg-gray-200 rounded w-1/3" />
                      </div>
                      <div className="w-20 h-8 bg-gray-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activeCheckins.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No members currently checked in</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeCheckins.map((checkin) => (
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
                          Checked in {formatDistanceToNow(new Date(checkin.checkInTime), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleCheckout(checkin.member.id)}
                      disabled={checkoutMutation.isPending}
                      variant="outline"
                      className="text-destructive hover:text-destructive/80 border-destructive hover:bg-destructive/10"
                    >
                      Check Out
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
