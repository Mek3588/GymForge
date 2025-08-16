import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import MembershipForm from "@/components/membership-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, Eye, Edit } from "lucide-react";
import { type MembershipPlan } from "@shared/schema";

export default function Memberships() {
  const [showMembershipForm, setShowMembershipForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);

  const { data: membershipPlans = [], isLoading } = useQuery<MembershipPlan[]>({
    queryKey: ["/api/membership-plans"],
  });

  const handleEditPlan = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setShowMembershipForm(true);
  };

  const handleFormClose = () => {
    setShowMembershipForm(false);
    setEditingPlan(null);
  };

  const getBadgeVariant = (planName: string) => {
    if (planName.toLowerCase().includes("basic")) return "secondary";
    if (planName.toLowerCase().includes("premium")) return "default";
    if (planName.toLowerCase().includes("vip")) return "outline";
    return "outline";
  };

  const getBadgeText = (planName: string) => {
    if (planName.toLowerCase().includes("basic")) return "Popular";
    if (planName.toLowerCase().includes("premium")) return "Featured";
    if (planName.toLowerCase().includes("vip")) return "Premium";
    return "Standard";
  };

  return (
    <>
      <Header
        title="Membership Plans"
        description="Manage gym membership plans and pricing"
        onAddClick={() => setShowMembershipForm(true)}
        addButtonText="Add Plan"
      />

      <div className="p-6">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Active Membership Plans</CardTitle>
          </CardHeader>
          
          <CardContent className="p-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-80 bg-gray-100 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : membershipPlans.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="mb-4">No membership plans found.</p>
                <Button 
                  onClick={() => setShowMembershipForm(true)}
                  className="bg-primary hover:bg-primary/90"
                >
                  Create Your First Plan
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {membershipPlans.map((plan) => (
                  <Card key={plan.id} className="border border-gray-200 hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-lg font-roboto font-semibold text-text-primary">
                            {plan.name}
                          </h4>
                          <p className="text-gray-600 text-sm mt-1">
                            {plan.description}
                          </p>
                        </div>
                        <Badge 
                          variant={getBadgeVariant(plan.name)}
                          className={
                            plan.name.toLowerCase().includes("basic") 
                              ? "bg-success/10 text-success" 
                              : plan.name.toLowerCase().includes("premium")
                              ? "bg-primary/10 text-primary"
                              : "bg-yellow-100 text-yellow-800"
                          }
                        >
                          {getBadgeText(plan.name)}
                        </Badge>
                      </div>
                      
                      <div className="mb-4">
                        <span className="text-3xl font-roboto font-bold text-text-primary">
                          ${plan.price}
                        </span>
                        <span className="text-gray-600">
                          /{plan.duration === 30 ? "month" : plan.duration === 365 ? "year" : `${plan.duration} days`}
                        </span>
                      </div>
                      
                      <ul className="space-y-2 mb-6">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-center text-sm text-gray-600">
                            <Check className="w-4 h-4 text-success mr-2 flex-shrink-0" />
                            {feature}
                          </li>
                        ))}
                        
                        {/* Show missing features for basic plans */}
                        {plan.name.toLowerCase().includes("basic") && (
                          <>
                            <li className="flex items-center text-sm text-gray-400">
                              <X className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                              Personal training
                            </li>
                            <li className="flex items-center text-sm text-gray-400">
                              <X className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                              Priority booking
                            </li>
                          </>
                        )}
                      </ul>
                      
                      <div className="text-center text-sm text-gray-600 mb-4">
                        <span className="font-medium text-text-primary">
                          {plan.name.toLowerCase().includes("basic") ? "286" :
                           plan.name.toLowerCase().includes("premium") ? "197" : "89"}
                        </span> active members
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button 
                          onClick={() => handleEditPlan(plan)}
                          className="flex-1 bg-primary text-white hover:bg-primary/90"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="px-4"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <MembershipForm
        isOpen={showMembershipForm}
        onClose={handleFormClose}
        membershipPlan={editingPlan}
      />
    </>
  );
}
