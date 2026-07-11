import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetVehicle, useCreateBooking } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays } from "date-fns";
import { CalendarIcon, Fuel, Users, Settings, ArrowLeft, AlertCircle } from "lucide-react";
import { DateRange } from "react-day-picker";

export default function VehicleDetail() {
  const [, params] = useRoute("/vehicles/:id");
  const id = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [date, setDate] = useState<DateRange | undefined>();

  const { data: vehicle, isLoading, isError } = useGetVehicle(id, {
    query: {
      enabled: !!id,
    }
  });

  const createBooking = useCreateBooking();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-32 mb-6" />
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="h-[400px] w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-32 w-full mt-8" />
            <Skeleton className="h-40 w-full mt-8" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !vehicle) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h2 className="text-2xl font-bold mb-4">Vehicle not found</h2>
        <Button onClick={() => setLocation("/vehicles")}>Back to Vehicles</Button>
      </div>
    );
  }

  const days = date?.from && date?.to ? Math.max(1, differenceInDays(date.to, date.from)) : 0;
  const totalCost = days * vehicle.pricePerDay;

  const handleBooking = async () => {
    if (!isAuthenticated) {
      toast({ title: "Login required", description: "Please login to book a vehicle" });
      setLocation("/login");
      return;
    }
    
    if (!date?.from || !date?.to) {
      toast({ title: "Dates required", description: "Please select start and end dates", variant: "destructive" });
      return;
    }

    try {
      await createBooking.mutateAsync({
        data: {
          vehicleId: vehicle.id,
          startDate: date.from.toISOString(),
          endDate: date.to.toISOString(),
        }
      });
      toast({ title: "Booking successful!", description: "Your vehicle has been booked." });
      setLocation("/dashboard");
    } catch (err: any) {
      toast({ title: "Booking failed", description: err.message || "Could not complete booking", variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 animate-in fade-in duration-500">
      <Button variant="ghost" onClick={() => window.history.back()} className="mb-6 -ml-4">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back
      </Button>

      <div className="grid lg:grid-cols-2 gap-12">
        <div className="space-y-6">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-muted relative">
            <img 
              src={vehicle.imageUrl} 
              alt={vehicle.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4">
              <Badge className="bg-background/90 backdrop-blur-sm text-foreground uppercase tracking-wider font-bold shadow-sm text-sm py-1 px-3">
                {vehicle.type}
              </Badge>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold mb-4">Specifications</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {vehicle.brand && (
                <div className="bg-muted/30 p-4 rounded-xl border">
                  <div className="text-muted-foreground text-xs font-bold uppercase tracking-wider mb-1">Brand</div>
                  <div className="font-semibold">{vehicle.brand}</div>
                </div>
              )}
              {vehicle.year && (
                <div className="bg-muted/30 p-4 rounded-xl border">
                  <div className="text-muted-foreground text-xs font-bold uppercase tracking-wider mb-1">Year</div>
                  <div className="font-semibold">{vehicle.year}</div>
                </div>
              )}
              {vehicle.seats && (
                <div className="bg-muted/30 p-4 rounded-xl border">
                  <Users className="w-4 h-4 text-muted-foreground mb-1" />
                  <div className="font-semibold">{vehicle.seats} Seats</div>
                </div>
              )}
              {vehicle.transmission && (
                <div className="bg-muted/30 p-4 rounded-xl border">
                  <Settings className="w-4 h-4 text-muted-foreground mb-1" />
                  <div className="font-semibold capitalize">{vehicle.transmission}</div>
                </div>
              )}
              {vehicle.fuel && (
                <div className="bg-muted/30 p-4 rounded-xl border">
                  <Fuel className="w-4 h-4 text-muted-foreground mb-1" />
                  <div className="font-semibold capitalize">{vehicle.fuel}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-2">{vehicle.name}</h1>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-3xl font-black text-primary">${vehicle.pricePerDay}</span>
              <span className="text-muted-foreground font-semibold uppercase tracking-wider">/ day</span>
            </div>
            
            <p className="text-lg text-muted-foreground leading-relaxed">
              {vehicle.description}
            </p>
          </div>

          <Card className="border-2 border-primary/20 shadow-lg shadow-primary/5">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-4">Book this vehicle</h3>
              
              {!vehicle.available ? (
                <div className="flex items-center gap-3 p-4 bg-destructive/10 text-destructive rounded-xl">
                  <AlertCircle className="w-5 h-5" />
                  <p className="font-medium">This vehicle is currently unavailable.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Select Dates</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={`w-full justify-start text-left font-normal h-14 border-primary/20 hover:bg-primary/5 hover:text-primary transition-colors ${
                            !date ? "text-muted-foreground" : ""
                          }`}
                        >
                          <CalendarIcon className="mr-2 h-5 w-5" />
                          {date?.from ? (
                            date.to ? (
                              <>
                                {format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(date.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick your travel dates</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={date?.from}
                          selected={date}
                          onSelect={setDate}
                          numberOfMonths={2}
                          disabled={(date) => date < new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {days > 0 && (
                    <div className="bg-muted/50 p-4 rounded-xl space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">${vehicle.pricePerDay} x {days} days</span>
                        <span className="font-semibold">${totalCost}</span>
                      </div>
                      <div className="h-px bg-border w-full"></div>
                      <div className="flex justify-between items-center">
                        <span className="font-bold">Total</span>
                        <span className="text-2xl font-black text-primary">${totalCost}</span>
                      </div>
                    </div>
                  )}

                  <Button 
                    className="w-full h-14 text-lg font-bold" 
                    size="lg"
                    onClick={handleBooking}
                    disabled={!date?.from || !date?.to || createBooking.isPending}
                  >
                    {createBooking.isPending ? "Booking..." : "Book Now"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
