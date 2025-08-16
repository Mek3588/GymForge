import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Header from "@/components/header";
import MemberForm from "@/components/member-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Download, Edit, Eye, Ban, RotateCcw } from "lucide-react";
import { type MemberWithPlan } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Members() {
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberWithPlan | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: members = [], isLoading } = useQuery<MemberWithPlan[]>({
    queryKey: ["/api/members", searchQuery, statusFilter],
    queryFn: async () => {
      let url = "/api/members";
      const params = new URLSearchParams();
      
      if (searchQuery) params.append("search", searchQuery);
      if (statusFilter !== "all") params.append("status", statusFilter);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch members");
      return response.json();
    },
  });

  const updateMemberStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PUT", `/api/members/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/members"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({ title: "Member status updated successfully" });
    },
    onError: () => {
      toast({ 
        title: "Failed to update member status", 
        variant: "destructive" 
      });
    },
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "active": return "default";
      case "expired": return "secondary";
      case "suspended": return "destructive";
      default: return "outline";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "text-green-800 bg-green-100";
      case "expired": return "text-yellow-800 bg-yellow-100";
      case "suspended": return "text-red-800 bg-red-100";
      default: return "text-gray-800 bg-gray-100";
    }
  };

  const handleEditMember = (member: MemberWithPlan) => {
    setEditingMember(member);
    setShowMemberForm(true);
  };

  const handleSuspendMember = (id: string) => {
    updateMemberStatusMutation.mutate({ id, status: "suspended" });
  };

  const handleReactivateMember = (id: string) => {
    updateMemberStatusMutation.mutate({ id, status: "active" });
  };

  const handleFormClose = () => {
    setShowMemberForm(false);
    setEditingMember(null);
  };

  return (
    <>
      <Header
        title="Members"
        description="Manage gym members and their memberships"
        onAddClick={() => setShowMemberForm(true)}
        addButtonText="Add Member"
      />

      <div className="p-6">
        <Card>
          <CardHeader className="border-b">
            <div className="flex justify-between items-center">
              <CardTitle>Member Management</CardTitle>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Members</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <div className="relative">
                    <Input
                      placeholder="Search members..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 pr-4 py-2 w-64 focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                  </div>
                </div>
                
                <Button variant="outline" className="text-sm">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6">
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-16 bg-gray-100 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ) : members.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No members found matching your criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Member</TableHead>
                      <TableHead>Membership</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Join Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.id} className="hover:bg-gray-50">
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <Avatar>
                              <AvatarFallback>
                                {member.firstName[0]}{member.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-text-primary">
                                {member.firstName} {member.lastName}
                              </div>
                              <div className="text-sm text-gray-500">
                                {member.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div>
                            <div className="text-sm text-text-primary">
                              {member.membershipPlan?.name || "No Plan"}
                            </div>
                            <div className="text-sm text-gray-500">
                              ${member.membershipPlan?.price || "0"}/
                              {member.membershipPlan?.duration === 30 ? "month" : "year"}
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <Badge
                            className={`capitalize ${getStatusColor(member.status)}`}
                            variant="outline"
                          >
                            {member.status}
                          </Badge>
                        </TableCell>
                        
                        <TableCell>
                          <div className="text-sm">
                            {member.membershipEndDate 
                              ? format(new Date(member.membershipEndDate), "MMM dd, yyyy")
                              : "N/A"
                            }
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="text-sm text-gray-500">
                            {member.joinDate 
                              ? format(new Date(member.joinDate), "MMM dd, yyyy")
                              : "N/A"
                            }
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditMember(member)}
                              className="text-primary hover:text-primary/80"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-secondary hover:text-secondary/80"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            
                            {member.status === "suspended" ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleReactivateMember(member.id)}
                                className="text-success hover:text-success/80"
                                disabled={updateMemberStatusMutation.isPending}
                              >
                                <RotateCcw className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSuspendMember(member.id)}
                                className="text-destructive hover:text-destructive/80"
                                disabled={updateMemberStatusMutation.isPending}
                              >
                                <Ban className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {!isLoading && members.length > 0 && (
              <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">1</span> to{" "}
                    <span className="font-medium">{Math.min(members.length, 10)}</span> of{" "}
                    <span className="font-medium">{members.length}</span> results
                  </p>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm" disabled>
                      Previous
                    </Button>
                    <Button size="sm" className="bg-primary text-white">
                      1
                    </Button>
                    <Button variant="outline" size="sm" disabled>
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <MemberForm
        isOpen={showMemberForm}
        onClose={handleFormClose}
        member={editingMember}
      />
    </>
  );
}
