import { useGetMyStats, useListBookings, useCancelBooking } from "@workspace/api-client-react";
import { useAuth } from "@/components/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { Car, CreditCard, CalendarDays, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stats, isLoading: statsLoading } = useGetMyStats();
  const { data: bookings, isLoading: bookingsLoading } = useListBookings();
  const cancelBooking = useCancelBooking();

  const handleCancel = async (id: number) => {
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    try {
      await cancelBooking.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me/stats"] });
      toast({ title: "Booking cancelled", description: "Your booking has been cancelled successfully." });
    } catch (e: any) {
      toast({ title: "Failed to cancel", description: e.message, variant: "destructive" });
    }
  };

  const activeBookings = bookings?.filter(b => b.status === "confirmed") || [];
  const pastBookings = bookings?.filter(b => b.status !== "confirmed") || [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.name}</p>
      </div>

      {statsLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      ) : stats ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
              <Car className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalBookings}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Bookings</CardTitle>
              <CalendarDays className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{stats.activeBookings}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedBookings}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalSpent}</div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList>
          <TabsTrigger value="active">Active Bookings ({activeBookings.length})</TabsTrigger>
          <TabsTrigger value="past">Past Bookings ({pastBookings.length})</TabsTrigger>
          <TabsTrigger value="profile">Profile Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {bookingsLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : activeBookings.length === 0 ? (
            <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
              <p className="text-muted-foreground mb-4">No active bookings right now.</p>
              <Button asChild><Link href="/vehicles">Find a Vehicle</Link></Button>
            </div>
          ) : (
            <div className="grid gap-4">
              {activeBookings.map((booking) => (
                <Card key={booking.id} className="overflow-hidden">
                  <div className="flex flex-col sm:flex-row">
                    {booking.vehicle && (
                      <div className="sm:w-48 h-48 sm:h-auto bg-muted">
                        <img src={booking.vehicle.imageUrl} alt={booking.vehicle.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-xl font-bold">{booking.vehicle?.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(booking.startDate), "MMM dd, yyyy")} - {format(new Date(booking.endDate), "MMM dd, yyyy")}
                          </p>
                        </div>
                        <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-0">Confirmed</Badge>
                      </div>
                      <div className="flex justify-between items-end mt-4 pt-4 border-t">
                        <div>
                          <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wider mb-1">Total Cost</p>
                          <p className="text-2xl font-black">${booking.totalCost}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" asChild>
                            <Link href={`/vehicles/${booking.vehicleId}`}>View Vehicle</Link>
                          </Button>
                          <Button variant="destructive" onClick={() => handleCancel(booking.id)} disabled={cancelBooking.isPending}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {bookingsLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : pastBookings.length === 0 ? (
            <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed">
              <p className="text-muted-foreground">No past bookings found.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {pastBookings.map((booking) => (
                <Card key={booking.id} className="opacity-80">
                  <div className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {booking.vehicle && (
                        <div className="w-16 h-16 rounded-md overflow-hidden bg-muted shrink-0">
                          <img src={booking.vehicle.imageUrl} alt={booking.vehicle.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold">{booking.vehicle?.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(booking.startDate), "MMM d")} - {format(new Date(booking.endDate), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-right">
                        <p className="font-bold">${booking.totalCost}</p>
                      </div>
                      <Badge variant={booking.status === "completed" ? "secondary" : "destructive"}>
                        {booking.status}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 max-w-md">
                <div>
                  <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wider mb-1">Name</p>
                  <p className="font-medium text-lg">{user?.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wider mb-1">Email</p>
                  <p className="font-medium text-lg">{user?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wider mb-1">Role</p>
                  <Badge variant="outline" className="capitalize">{user?.role}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-semibold uppercase tracking-wider mb-1">Member Since</p>
                  <p className="font-medium text-lg">{user?.createdAt ? format(new Date(user.createdAt), "MMM yyyy") : ""}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
