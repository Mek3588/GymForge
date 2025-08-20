import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Header from "@/components/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings as SettingsIcon,
  Building2,
  Bell,
  Users,
  Database,
  Shield,
  Download,
  Upload,
  Clock,
  Mail,
  Smartphone,
  Save,
  AlertTriangle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const gymSettingsSchema = z.object({
  gymName: z.string().min(1, "Gym name is required"),
  address: z.string().min(1, "Address is required"),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email address"),
  openTime: z.string().min(1, "Opening time is required"),
  closeTime: z.string().min(1, "Closing time is required"),
  maxCapacity: z.number().min(1, "Maximum capacity must be at least 1"),
  timezone: z.string().min(1, "Timezone is required"),
});

const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  membershipExpiry: z.boolean(),
  paymentReminders: z.boolean(),
  dailyReports: z.boolean(),
  systemAlerts: z.boolean(),
});

type GymSettings = z.infer<typeof gymSettingsSchema>;
type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

export default function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const { toast } = useToast();
  const { employee } = useAuth();

  const isAdmin = employee?.role === 'admin';

  // Default settings values
  const defaultGymSettings: GymSettings = {
    gymName: "FitGym Pro",
    address: "123 Fitness Street, Health City, HC 12345",
    phone: "+1 (555) 123-4567",
    email: "admin@fitgympro.com",
    openTime: "05:00",
    closeTime: "23:00",
    maxCapacity: 200,
    timezone: "America/New_York",
  };

  const defaultNotificationSettings: NotificationSettings = {
    emailNotifications: true,
    smsNotifications: false,
    membershipExpiry: true,
    paymentReminders: true,
    dailyReports: false,
    systemAlerts: true,
  };

  const gymForm = useForm<GymSettings>({
    resolver: zodResolver(gymSettingsSchema),
    defaultValues: defaultGymSettings,
  });

  const notificationForm = useForm<NotificationSettings>({
    resolver: zodResolver(notificationSettingsSchema),
    defaultValues: defaultNotificationSettings,
  });

  const onSaveGymSettings = (data: GymSettings) => {
    // In a real app, this would save to backend
    console.log("Saving gym settings:", data);
    toast({ title: "Gym settings saved successfully" });
  };

  const onSaveNotificationSettings = (data: NotificationSettings) => {
    // In a real app, this would save to backend
    console.log("Saving notification settings:", data);
    toast({ title: "Notification settings saved successfully" });
  };

  const handleExportData = () => {
    toast({ title: "Data export started", description: "You will receive an email when the export is complete." });
  };

  const handleImportData = () => {
    toast({ title: "Data import feature", description: "This feature would open a file upload dialog." });
  };

  const handleBackupDatabase = () => {
    toast({ title: "Database backup started", description: "Backup will be saved to your configured storage." });
  };

  return (
    <>
      <Header
        title="Settings"
        description="Configure gym settings, notifications, and system preferences"
      />

      <div className="p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-5' : 'grid-cols-3'}`}>
            <TabsTrigger value="general">
              <Building2 className="w-4 h-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="users">
                <Users className="w-4 h-4 mr-2" />
                Users
                <Badge variant="secondary" className="ml-2">Admin</Badge>
              </TabsTrigger>
            )}
            {isAdmin && (
              <TabsTrigger value="data">
                <Database className="w-4 h-4 mr-2" />
                Data
                <Badge variant="secondary" className="ml-2">Admin</Badge>
              </TabsTrigger>
            )}
            {isAdmin && (
              <TabsTrigger value="security">
                <Shield className="w-4 h-4 mr-2" />
                Security
                <Badge variant="secondary" className="ml-2">Admin</Badge>
              </TabsTrigger>
            )}
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
                <p className="text-sm text-gray-600">Configure basic gym information and operating hours</p>
              </CardHeader>
              <CardContent>
                <Form {...gymForm}>
                  <form onSubmit={gymForm.handleSubmit(onSaveGymSettings)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={gymForm.control}
                        name="gymName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Gym Name</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={gymForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={gymForm.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={gymForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={gymForm.control}
                        name="timezone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Timezone</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="America/New_York">Eastern Time</SelectItem>
                                <SelectItem value="America/Chicago">Central Time</SelectItem>
                                <SelectItem value="America/Denver">Mountain Time</SelectItem>
                                <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Operating Hours</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FormField
                          control={gymForm.control}
                          name="openTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Opening Time</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={gymForm.control}
                          name="closeTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Closing Time</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={gymForm.control}
                          name="maxCapacity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Maximum Capacity</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="bg-primary hover:bg-primary/90">
                      <Save className="w-4 h-4 mr-2" />
                      Save General Settings
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Settings</CardTitle>
                <p className="text-sm text-gray-600">Configure how and when you receive notifications</p>
              </CardHeader>
              <CardContent>
                <Form {...notificationForm}>
                  <form onSubmit={notificationForm.handleSubmit(onSaveNotificationSettings)} className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Communication Channels</h3>
                      
                      <FormField
                        control={notificationForm.control}
                        name="emailNotifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="flex items-center text-base">
                                <Mail className="w-4 h-4 mr-2 text-primary" />
                                Email Notifications
                              </FormLabel>
                              <FormDescription>
                                Receive notifications via email
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={notificationForm.control}
                        name="smsNotifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="flex items-center text-base">
                                <Smartphone className="w-4 h-4 mr-2 text-primary" />
                                SMS Notifications
                              </FormLabel>
                              <FormDescription>
                                Receive notifications via text message
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <Separator />

                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Notification Types</h3>
                      
                      <FormField
                        control={notificationForm.control}
                        name="membershipExpiry"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Membership Expiry Alerts</FormLabel>
                              <FormDescription>
                                Get notified when memberships are about to expire
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={notificationForm.control}
                        name="paymentReminders"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Payment Reminders</FormLabel>
                              <FormDescription>
                                Send payment reminders to members
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={notificationForm.control}
                        name="dailyReports"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Daily Reports</FormLabel>
                              <FormDescription>
                                Receive daily activity and revenue reports
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={notificationForm.control}
                        name="systemAlerts"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">System Alerts</FormLabel>
                              <FormDescription>
                                Important system notifications and updates
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" className="bg-primary hover:bg-primary/90">
                      <Save className="w-4 h-4 mr-2" />
                      Save Notification Settings
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* User Management */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <p className="text-sm text-gray-600">Manage admin users and their permissions</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Admin Users</h3>
                  <Button className="bg-primary hover:bg-primary/90">
                    <Users className="w-4 h-4 mr-2" />
                    Add Admin User
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Admin User</p>
                        <p className="text-sm text-gray-600">admin@fitgympro.com</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="default">Super Admin</Badge>
                      <Button variant="outline" size="sm">Edit</Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-secondary" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Front Desk Manager</p>
                        <p className="text-sm text-gray-600">frontdesk@fitgympro.com</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">Manager</Badge>
                      <Button variant="outline" size="sm">Edit</Button>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="text-lg font-medium mb-4">Role Permissions</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <Card className="p-4">
                        <h4 className="font-medium mb-2">Super Admin</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• Full system access</li>
                          <li>• User management</li>
                          <li>• Settings configuration</li>
                          <li>• Financial reports</li>
                        </ul>
                      </Card>

                      <Card className="p-4">
                        <h4 className="font-medium mb-2">Manager</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• Member management</li>
                          <li>• Membership plans</li>
                          <li>• Check-in/out system</li>
                          <li>• Basic reports</li>
                        </ul>
                      </Card>

                      <Card className="p-4">
                        <h4 className="font-medium mb-2">Staff</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          <li>• Check-in/out members</li>
                          <li>• View member info</li>
                          <li>• Process payments</li>
                          <li>• Limited reports</li>
                        </ul>
                      </Card>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Data Management */}
          <TabsContent value="data">
            <Card>
              <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <p className="text-sm text-gray-600">Export, import, and backup your gym data</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4">
                    <div className="flex items-center mb-4">
                      <Download className="w-5 h-5 text-primary mr-2" />
                      <h3 className="font-medium">Export Data</h3>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                      Export member data, transactions, and reports to CSV or PDF formats.
                    </p>
                    <Button onClick={handleExportData} variant="outline" className="w-full">
                      <Download className="w-4 h-4 mr-2" />
                      Export All Data
                    </Button>
                  </Card>

                  <Card className="p-4">
                    <div className="flex items-center mb-4">
                      <Upload className="w-5 h-5 text-secondary mr-2" />
                      <h3 className="font-medium">Import Data</h3>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">
                      Import member data from CSV files or migrate from other systems.
                    </p>
                    <Button onClick={handleImportData} variant="outline" className="w-full">
                      <Upload className="w-4 h-4 mr-2" />
                      Import Data
                    </Button>
                  </Card>
                </div>

                <Separator />

                <div>
                  <div className="flex items-center mb-4">
                    <Database className="w-5 h-5 text-success mr-2" />
                    <h3 className="font-medium">Database Backup</h3>
                  </div>
                  
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2" />
                      <p className="text-sm text-yellow-800">
                        Regular backups are recommended to prevent data loss. Last backup: 2 days ago
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button onClick={handleBackupDatabase} className="bg-success hover:bg-success/90">
                      <Database className="w-4 h-4 mr-2" />
                      Create Backup Now
                    </Button>
                    <Button variant="outline">
                      <Clock className="w-4 h-4 mr-2" />
                      Schedule Automatic Backups
                    </Button>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="font-medium mb-4">Data Retention Policy</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <p className="font-medium">Member Data</p>
                        <p className="text-sm text-gray-600">Keep indefinitely while active</p>
                      </div>
                      <Badge variant="outline">Active</Badge>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <p className="font-medium">Check-in Records</p>
                        <p className="text-sm text-gray-600">Retain for 2 years</p>
                      </div>
                      <Badge variant="outline">2 Years</Badge>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <p className="font-medium">Payment History</p>
                        <p className="text-sm text-gray-600">Retain for 7 years (tax purposes)</p>
                      </div>
                      <Badge variant="outline">7 Years</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Settings */}
          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <p className="text-sm text-gray-600">Configure security policies and access controls</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium mb-4">Password Policy</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Minimum Password Length</p>
                        <p className="text-sm text-gray-600">Require at least 8 characters</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Require Special Characters</p>
                        <p className="text-sm text-gray-600">Include symbols and numbers</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Password Expiration</p>
                        <p className="text-sm text-gray-600">Force password change every 90 days</p>
                      </div>
                      <Switch />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="text-lg font-medium mb-4">Session Management</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Auto Logout</p>
                        <p className="text-sm text-gray-600">Logout after 30 minutes of inactivity</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <p className="font-medium">Multiple Sessions</p>
                        <p className="text-sm text-gray-600">Allow concurrent logins from different devices</p>
                      </div>
                      <Switch defaultChecked />
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h3 className="text-lg font-medium mb-4">Access Logs</h3>
                  <div className="space-y-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Recent Login Activity</span>
                        <Button variant="outline" size="sm">View All Logs</Button>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Admin User - Dashboard Access</span>
                          <span className="text-gray-500">2 minutes ago</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Front Desk Manager - Member Check-in</span>
                          <span className="text-gray-500">15 minutes ago</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Admin User - Settings Access</span>
                          <span className="text-gray-500">1 hour ago</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <Button className="bg-primary hover:bg-primary/90">
                  <Save className="w-4 h-4 mr-2" />
                  Save Security Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
