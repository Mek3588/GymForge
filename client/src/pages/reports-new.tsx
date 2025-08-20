import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Users, Calendar, DollarSign, Clock, Trophy } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { format } from 'date-fns';

interface MembershipReport {
  totalMembers: number;
  newMembersThisPeriod: number;
  membersByPlan: { planName: string; count: number; revenue: number }[];
  revenueByMonth: { month: string; revenue: number }[];
}

interface AttendanceReport {
  totalVisits: number;
  averageVisitsPerDay: number;
  peakHours: { hour: number; visits: number }[];
  topMembers: { member: any; visits: number }[];
}

export default function Reports() {
  const [membershipDateRange, setMembershipDateRange] = useState({
    startDate: format(new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const [attendanceDateRange, setAttendanceDateRange] = useState({
    startDate: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
  });

  const { data: membershipReport, isLoading: membershipLoading, refetch: refetchMembership } = useQuery<MembershipReport>({
    queryKey: ['/api/reports/membership', membershipDateRange],
    queryFn: () => apiRequest(`/api/reports/membership?startDate=${membershipDateRange.startDate}&endDate=${membershipDateRange.endDate}`),
  });

  const { data: attendanceReport, isLoading: attendanceLoading, refetch: refetchAttendance } = useQuery<AttendanceReport>({
    queryKey: ['/api/reports/attendance', attendanceDateRange],
    queryFn: () => apiRequest(`/api/reports/attendance?startDate=${attendanceDateRange.startDate}&endDate=${attendanceDateRange.endDate}`),
  });

  const formatHour = (hour: number) => {
    if (hour === 0) return '12:00 AM';
    if (hour < 12) return `${hour}:00 AM`;
    if (hour === 12) return '12:00 PM';
    return `${hour - 12}:00 PM`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-600">Business analytics and reporting</p>
      </div>

      <Tabs defaultValue="membership" className="space-y-6">
        <TabsList>
          <TabsTrigger value="membership">Membership Report</TabsTrigger>
          <TabsTrigger value="attendance">Attendance Report</TabsTrigger>
        </TabsList>

        <TabsContent value="membership" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5 text-orange-500" />
                  <CardTitle>Membership Analytics</CardTitle>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="membership-start">From:</Label>
                  <Input
                    id="membership-start"
                    type="date"
                    value={membershipDateRange.startDate}
                    onChange={(e) => setMembershipDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-auto"
                  />
                  <Label htmlFor="membership-end">To:</Label>
                  <Input
                    id="membership-end"
                    type="date"
                    value={membershipDateRange.endDate}
                    onChange={(e) => setMembershipDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-auto"
                  />
                  <Button onClick={() => refetchMembership()} size="sm">
                    Update
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {membershipLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-gray-500">Loading membership data...</div>
                </div>
              ) : membershipReport ? (
                <div className="space-y-6">
                  {/* Summary Cards */}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-medium text-gray-600">Total Members</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{membershipReport.totalMembers}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <TrendingUp className="h-4 w-4 text-green-500" />
                          <span className="text-sm font-medium text-gray-600">New Members</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{membershipReport.newMembersThisPeriod}</p>
                        <p className="text-xs text-gray-500">This period</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <DollarSign className="h-4 w-4 text-orange-500" />
                          <span className="text-sm font-medium text-gray-600">Total Revenue</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">
                          ${membershipReport.membersByPlan.reduce((sum, plan) => sum + plan.revenue, 0).toFixed(2)}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-purple-500" />
                          <span className="text-sm font-medium text-gray-600">Active Plans</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{membershipReport.membersByPlan.length}</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Members by Plan */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Members by Plan</h3>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Plan Name</TableHead>
                          <TableHead className="text-right">Members</TableHead>
                          <TableHead className="text-right">Revenue</TableHead>
                          <TableHead className="text-right">Avg per Member</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {membershipReport.membersByPlan.map((plan) => (
                          <TableRow key={plan.planName}>
                            <TableCell className="font-medium">{plan.planName}</TableCell>
                            <TableCell className="text-right">{plan.count}</TableCell>
                            <TableCell className="text-right">${plan.revenue.toFixed(2)}</TableCell>
                            <TableCell className="text-right">
                              ${plan.count > 0 ? (plan.revenue / plan.count).toFixed(2) : '0.00'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Revenue by Month */}
                  {membershipReport.revenueByMonth.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue by Month</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Month</TableHead>
                            <TableHead className="text-right">Revenue</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {membershipReport.revenueByMonth.map((month) => (
                            <TableRow key={month.month}>
                              <TableCell className="font-medium">{month.month}</TableCell>
                              <TableCell className="text-right">${month.revenue.toFixed(2)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-gray-500">No data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Users className="h-5 w-5 text-blue-500" />
                  <CardTitle>Attendance Analytics</CardTitle>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="attendance-start">From:</Label>
                  <Input
                    id="attendance-start"
                    type="date"
                    value={attendanceDateRange.startDate}
                    onChange={(e) => setAttendanceDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-auto"
                  />
                  <Label htmlFor="attendance-end">To:</Label>
                  <Input
                    id="attendance-end"
                    type="date"
                    value={attendanceDateRange.endDate}
                    onChange={(e) => setAttendanceDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-auto"
                  />
                  <Button onClick={() => refetchAttendance()} size="sm">
                    Update
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {attendanceLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="text-gray-500">Loading attendance data...</div>
                </div>
              ) : attendanceReport ? (
                <div className="space-y-6">
                  {/* Summary Cards */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4 text-blue-500" />
                          <span className="text-sm font-medium text-gray-600">Total Visits</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{attendanceReport.totalVisits}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-green-500" />
                          <span className="text-sm font-medium text-gray-600">Daily Average</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{attendanceReport.averageVisitsPerDay}</p>
                        <p className="text-xs text-gray-500">visits per day</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-orange-500" />
                          <span className="text-sm font-medium text-gray-600">Peak Hour</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">
                          {attendanceReport.peakHours.length > 0 
                            ? formatHour(attendanceReport.peakHours[0].hour)
                            : 'N/A'
                          }
                        </p>
                        <p className="text-xs text-gray-500">
                          {attendanceReport.peakHours.length > 0 
                            ? `${attendanceReport.peakHours[0].visits} visits`
                            : 'No data'
                          }
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Peak Hours */}
                  {attendanceReport.peakHours.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Peak Hours</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Hour</TableHead>
                            <TableHead className="text-right">Visits</TableHead>
                            <TableHead className="text-right">Activity Level</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {attendanceReport.peakHours.slice(0, 10).map((hour, index) => (
                            <TableRow key={hour.hour}>
                              <TableCell className="font-medium">{formatHour(hour.hour)}</TableCell>
                              <TableCell className="text-right">{hour.visits}</TableCell>
                              <TableCell className="text-right">
                                <Badge variant={index === 0 ? "default" : index < 3 ? "secondary" : "outline"}>
                                  {index === 0 ? "Peak" : index < 3 ? "High" : "Moderate"}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Top Members */}
                  {attendanceReport.topMembers.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Active Members</h3>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Rank</TableHead>
                            <TableHead>Member</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="text-right">Visits</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {attendanceReport.topMembers.map((member, index) => (
                            <TableRow key={member.member.id}>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {index === 0 && <Trophy className="h-4 w-4 text-yellow-500" />}
                                  <span className="font-medium">#{index + 1}</span>
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">
                                {member.member.firstName} {member.member.lastName}
                              </TableCell>
                              <TableCell className="text-gray-600">{member.member.email}</TableCell>
                              <TableCell className="text-right font-semibold">{member.visits}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-gray-500">No data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}